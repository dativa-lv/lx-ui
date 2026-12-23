// A symbol, so only groups from `actionGroupDefinitions` can become triggers, not actions of the app
const NESTED_GROUP = Symbol('lxNestedGroup');

/**
 * Returns the id of the nested group that a trigger created by `resolveActionGroups` opens.
 *
 * @param {Object} action - Action definition.
 * @returns {string|undefined} Group id, or `undefined` for regular actions.
 */
export function getNestedGroupId(action) {
  return action?.[NESTED_GROUP];
}

/**
 * Returns the ids of the defined groups. A `groupId` that is not among them does not group actions.
 *
 * @param {Array<Object>} [groupDefinitions] - Action group definitions.
 * @returns {Set<string>} Group ids.
 */
export function getDefinedGroupIds(groupDefinitions) {
  return new Set((groupDefinitions || []).map((g) => g?.id).filter((id) => id != null));
}

/**
 * Creates definitions of groups that components use for their own actions.
 *
 * @param {Array<string>} ids - Group ids.
 * @returns {Array<Object>} Group definitions.
 */
export function createBuiltInGroups(ids) {
  return ids.map((id) => ({ id, builtIn: true }));
}

/**
 * Flattens nested groups for components that cannot render submenus.
 * A trigger whose group has children is removed; its children inherit the trigger's
 * `visibleByAttribute`, `enableByAttribute` and `disabled` unless they define their own.
 * Arrays without nested triggers are returned unchanged.
 *
 * @param {Array<Object>} actions - Action definitions.
 * @param {Object} [options]
 * @param {boolean} [options.inheritKind=false] - Children also inherit the trigger's `kind`, for components that place actions by kind.
 * @returns {Array<Object>} Flattened action definitions.
 */
export function flattenNestedActions(actions, { inheritKind = false } = {}) {
  if (!Array.isArray(actions) || !actions.some((a) => getNestedGroupId(a))) return actions;

  const groupIds = new Set(actions.map((a) => a?.groupId).filter(Boolean));
  const triggers = new Map(
    actions.filter((a) => groupIds.has(getNestedGroupId(a))).map((a) => [getNestedGroupId(a), a])
  );
  if (!triggers.size) return actions;

  const inherit = (action, seen = new Set()) => {
    const parent = triggers.get(action?.groupId);
    if (!parent || seen.has(parent)) return action;
    seen.add(parent);
    const resolvedParent = inherit(parent, seen);
    return {
      ...action,
      visibleByAttribute: action.visibleByAttribute ?? resolvedParent.visibleByAttribute,
      enableByAttribute: action.enableByAttribute ?? resolvedParent.enableByAttribute,
      disabled: action.disabled || resolvedParent.disabled,
      ...(inheritKind && { kind: action.kind ?? resolvedParent.kind }),
    };
  };

  return actions.filter((a) => !triggers.has(getNestedGroupId(a))).map((a) => inherit(a));
}

/**
 * Keeps only the first `max` actions with `kind: 'primary'` as primary; later ones are shown as secondary.
 * Arrays within the limit are returned unchanged.
 *
 * @param {Array<Object>} actions - Action definitions.
 * @param {number} [max=1] - Maximum number of primary actions.
 * @returns {Array<Object>} Action definitions with at most `max` primary actions.
 */
export function limitPrimaryActions(actions, max = 1) {
  if (!Array.isArray(actions)) return actions;
  if (actions.filter((a) => a?.kind === 'primary').length <= max) return actions;

  let primaryCount = 0;
  return actions.map((action) => {
    if (action?.kind !== 'primary') return action;
    primaryCount += 1;
    return primaryCount > max ? { ...action, kind: 'secondary' } : action;
  });
}

const GROUP_TRIGGER_FIELDS = [
  'name',
  'label',
  'title',
  'tooltip',
  'icon',
  'iconSet',
  'kind',
  'variant',
  'customClass',
  'badge',
  'badgeType',
  'badgeIcon',
  'badgeTitle',
  'active',
  'disabled',
  'loading',
  'busy',
  'destructive',
  'visibleByAttribute',
  'enableByAttribute',
  'area',
  'priority',
  'nonResponsive',
];

// Set by components on their own or on the app's toolbar actions; a trigger gets them from its actions
const INHERITED_TRIGGER_FLAGS = ['builtIn', 'extra'];

/**
 * Applies action group definitions to action definitions. Without group definitions the actions are returned unchanged.
 * - Actions are ordered by the position of their group in `groupDefinitions`; actions without a known group go last.
 * - A group `area` is used for its actions that do not define their own.
 * - A group `kind` is the kind of the group in dropdown menus, for example `tags`.
 *   Button kinds (`primary`, `secondary`, ...) are also used by the nested group trigger.
 * - A group with `nested: true` and at least one action becomes a nested group trigger,
 *   shown as a dropdown in LxToolbar and flattened in components without submenus.
 *   In its parent group the trigger takes the place of the first action of the nested group.
 *   A group can be placed inside another group with `groupId`.
 *
 * @param {Array<Object>} actions - Action definitions.
 * @param {Array<Object>} [groupDefinitions] - Action group definitions: `{ id, name, groupId, nested, area, icon, kind, ... }`.
 * @returns {Array<Object>} Action definitions to render.
 */
export function resolveActionGroups(actions, groupDefinitions) {
  if (!Array.isArray(actions) || !Array.isArray(groupDefinitions) || !groupDefinitions.length) {
    return actions;
  }

  const groups = new Map(groupDefinitions.filter((g) => g?.id != null).map((g) => [g.id, g]));

  // Indexes of the actions in the group and in the groups nested inside it
  const actionIndexes = (groupId, seen = new Set()) => {
    if (seen.has(groupId)) return [];
    seen.add(groupId);
    return [
      ...actions.flatMap((a, index) => (a?.groupId === groupId ? [index] : [])),
      ...groupDefinitions
        .filter((g) => g?.nested && g.groupId === groupId)
        .flatMap((g) => actionIndexes(g.id, seen)),
    ];
  };

  const triggers = groupDefinitions
    .filter((g) => g?.nested && g.id != null)
    .filter((g) => !actions.some((a) => getNestedGroupId(a) === g.id))
    .map((g) => ({ group: g, indexes: actionIndexes(g.id) }))
    .filter(({ indexes }) => indexes.length)
    .map(({ group: g, indexes }) => {
      const trigger = { id: g.id, [NESTED_GROUP]: g.id };
      if (g.groupId != null) trigger.groupId = g.groupId;
      GROUP_TRIGGER_FIELDS.forEach((key) => {
        if (g[key] !== undefined) trigger[key] = g[key];
      });
      // 'tags' is the kind of the group, not of its trigger button
      if (trigger.kind === 'tags') delete trigger.kind;
      INHERITED_TRIGGER_FLAGS.forEach((key) => {
        if (indexes.every((i) => actions[i][key])) trigger[key] = true;
      });
      return { action: trigger, index: Math.min(...indexes) - 0.5 };
    });

  const areaOf = (groupId, seen = new Set()) => {
    const group = groups.get(groupId);
    if (!group || seen.has(groupId)) return undefined;
    seen.add(groupId);
    return group.area ?? areaOf(group.groupId, seen);
  };

  const order = new Map(groupDefinitions.map((g, i) => [g?.id, i]));
  // A nested group inside another group is ordered together with that group
  const rank = (groupId, seen = new Set()) => {
    const group = groups.get(groupId);
    if (!group?.nested || group.groupId == null || seen.has(groupId)) {
      return order.get(groupId) ?? Infinity;
    }
    seen.add(groupId);
    return rank(group.groupId, seen);
  };

  const compareRanks = (a, b) => {
    const [rankA, rankB] = [rank(a.action?.groupId), rank(b.action?.groupId)];
    return rankA === rankB ? 0 : rankA - rankB;
  };

  return [...actions.map((action, index) => ({ action, index })), ...triggers]
    .map(({ action, index }) => {
      const area = action?.area === undefined ? areaOf(action?.groupId) : undefined;
      return { action: area === undefined ? action : { ...action, area }, index };
    })
    .sort((a, b) => compareRanks(a, b) || a.index - b.index)
    .map(({ action }) => action);
}
