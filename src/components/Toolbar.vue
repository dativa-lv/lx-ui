<script setup>
import {
  ref,
  computed,
  watch,
  onMounted,
  onUpdated,
  inject,
  provide,
  useSlots,
  Comment,
  Fragment,
  Text,
} from 'vue';
import { lxDefineAsyncComponent } from '@/utils/dynamicImportUtils';
import { useDebounceFn, useElementSize, useElementBounding, useScroll } from '@vueuse/core';
import LxToolbarGroup from '@/components/ToolbarGroup.vue';
import LxButton from '@/components/Button.vue';
import LxActionButton from '@/components/ActionButton.vue';
import LxDropDownMenu from '@/components/DropDownMenu.vue';
import LxToggle from '@/components/Toggle.vue';
import { generateUUID, foldToAscii } from '@/utils/stringUtils';
import { getDisplayTexts } from '@/utils/generalUtils';
import useLx from '@/hooks/useLx';
import { logWarn } from '@/utils/devUtils';
import {
  getDefinedGroupIds,
  getNestedGroupId,
  resolveActionGroups,
} from '@/utils/actionDefinitionsUtils';
import { useToolbarResponsiveness } from '@/hooks/useToolbarResponsiveness';
import { shadowOpacity } from '@/utils/shadowUtils';
import useHotkeys, { isHotkeyTarget } from '@/hooks/useHotkeys';
import { isHotkeyDisplayOnly, toDisplayOnlyHotkey } from '@/utils/hotkeyUtils';

const LxAutoComplete = lxDefineAsyncComponent(() => import('@/components/AutoComplete.vue'));

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  actionDefinitions: { type: Array, default: () => [] },
  actionGroupDefinitions: { type: Array, default: null },
  noBorders: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  busy: { type: Boolean, default: false },
  hasSearch: { type: Boolean, default: false },
  searchString: { type: String, default: '' },
  searchSide: { type: String, default: 'client' }, // client, server
  searchMode: { type: String, default: 'default' }, // default, compact, defaultForce
  useSearchDebounce: { type: Boolean, default: false },
  searchItems: { type: Array, default: () => [] }, // server side only. Suggestions for the typed searchString
  hasSelectAll: { type: Boolean, default: false },
  sticky: { type: Boolean, default: false },
  selectionState: { type: String, default: 'checkbox' }, // checkbox, checkbox-filled, checkbox-indeterminate, radiobutton-filled
  selectAllSide: { type: String, default: 'right' }, // right, left
  selectAllVariant: { type: String, default: 'icon-only' }, // icon-only, default
  defaultArea: { type: String, default: 'auto' }, // auto, right, left
  wrapperRef: { type: Object, default: null },
  customClass: { type: String, default: '' },
  texts: {
    type: Object,
    default: () => ({}),
  },
});

const actionDefinitionsResolved = computed(() =>
  resolveActionGroups(props.actionDefinitions, props.actionGroupDefinitions)
);

const emits = defineEmits([
  'actionClick',
  'search',
  'selectAll',
  'deselectAll',
  'update:searchString',
  'searchExpandedChange',
  'hotkeyToggle',
]);

provide('rowRequired', ref(null));

const GROUP_ID_DEFAULT_RIGHT = 'lx_group_default_right';
const GROUP_ID_DEFAULT_LEFT = 'lx_group_default_left';
const GROUP_ID_EXTRA = 'lx_group_extra';
const ACTION_KINDS_SPECIAL = new Set(['toggle', 'slot']);

const textsDefault = {
  overflowMenu: 'Atvērt papildu iespējas',
  openSearch: 'Atvērt meklētāju',
  closeSearch: 'Aizvērt meklētāju',
  placeholder: 'Ievadiet nosaukuma vai apraksta daļu, lai sameklētu ierakstus',
  search: 'Meklēt',
  searchFor: 'Meklēt "{0}"',
  clear: 'Notīrīt',
  selectAllRows: 'Izvēlēties visu',
  clearSelected: 'Attīrīt izvēles',
};
const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxToolbar'));

const globalEnvironment = useLx().getGlobals()?.environment;
const slots = useSlots();

const hasSlotContent = (nodes = []) => {
  if (!Array.isArray(nodes)) {
    return false;
  }

  return nodes.some((node) => {
    if (!node || node.type === Comment) {
      return false;
    }
    if (node.type === Text) {
      return String(node.children ?? '').trim().length > 0;
    }
    if (node.type === Fragment) {
      return hasSlotContent(node.children);
    }
    return true;
  });
};

const hasDefaultSlotContent = ref(false);
const hasLeftAreaSlotContent = ref(false);
const hasRightAreaSlotContent = ref(false);
const hasSecondRowSlotContent = ref(false);

const isSearchExpanded = ref(false);
const searchInputCompact = ref();
const shouldFocusCompactSearch = ref(false);

watch(isSearchExpanded, (value) => {
  emits('searchExpandedChange', value);
});

// LxAutoComplete loads on demand, so on the first expand the ref appears only once that module
// resolves — focusing on the next tick would miss it. Focus when the input actually mounts.
watch(searchInputCompact, (input) => {
  if (input && shouldFocusCompactSearch.value) {
    shouldFocusCompactSearch.value = false;
    document.getElementById(`${props.id}-search-input`)?.focus();
  }
});

function updateSlotContentFlags() {
  hasDefaultSlotContent.value = hasSlotContent(slots.default?.() ?? []);
  hasLeftAreaSlotContent.value = hasSlotContent(slots.leftArea?.() ?? []);
  hasRightAreaSlotContent.value = hasSlotContent(slots.rightArea?.() ?? []);
  hasSecondRowSlotContent.value = hasSlotContent(slots.secondRow?.() ?? []);
}

const isToolbarEmpty = computed(
  () =>
    !actionDefinitionsResolved.value.length &&
    !props.hasSearch &&
    !props.hasSelectAll &&
    !hasDefaultSlotContent.value &&
    !hasLeftAreaSlotContent.value &&
    !hasRightAreaSlotContent.value &&
    !hasSecondRowSlotContent.value
);

const insideForm = inject('insideForm', ref(false));

const defaultAreaComputed = computed(() => {
  if (props.defaultArea === 'right' || props.defaultArea === 'left') {
    return props.defaultArea;
  }

  return insideForm.value ? 'left' : 'right';
});

function getArea(action) {
  const parentAction = actionDefinitionsResolved.value.find(
    (a) => action.groupId && getNestedGroupId(a) === action.groupId
  );

  return parentAction
    ? (parentAction.area ?? defaultAreaComputed.value)
    : (action.area ?? defaultAreaComputed.value);
}

const definedGroupIds = computed(() => getDefinedGroupIds(props.actionGroupDefinitions));

function applyDefaults(action, overrides = {}) {
  const definedGroupId = definedGroupIds.value.has(action.groupId) ? action.groupId : null;
  const area = getArea(action);
  const defaultGroupId = area === 'right' ? GROUP_ID_DEFAULT_RIGHT : GROUP_ID_DEFAULT_LEFT;

  if (action.kind === 'toggle' && action.value === undefined) {
    /* eslint-disable no-param-reassign */
    action.value = false;
  }

  if (action.extra) {
    return {
      ...action,
      icon: action.icon,
      area,
      kind: action.kind === 'toggle' ? 'toggle' : 'ghost',
      variant: 'icon-only',
      groupId: definedGroupId ?? GROUP_ID_EXTRA,
      disabled: action.disabled || props.disabled || props.loading || props.busy,
      ...overrides,
    };
  }

  if (action.kind === 'slot') {
    return {
      ...action,
      area,
      groupId: definedGroupId ?? defaultGroupId,
      nonResponsive: true,
      ...overrides,
    };
  }

  return {
    ...action,
    icon: action.icon,
    area,
    kind: action.kind || 'ghost',
    variant: action.variant || 'icon-only',
    groupId: definedGroupId ?? defaultGroupId,
    disabled: action.disabled || props.disabled || props.loading || props.busy,
    ...overrides,
  };
}

function applyKindAndVariant(action, overrides = {}) {
  if (ACTION_KINDS_SPECIAL.has(action.kind)) {
    return {
      ...action,
      ...overrides,
    };
  }

  return {
    ...action,
    kind: 'ghost',
    variant: 'icon-only',
    ...overrides,
  };
}

function processGroup(group) {
  if (!group.length) {
    return { promotedAction: null, demotedActions: [] };
  }

  const firstAction =
    group.find((a) => a.kind === 'primary') ??
    group.find((a) => a.kind === 'secondary') ??
    group.find((a) => a.kind === 'tertiary');

  if (!firstAction) {
    return {
      promotedAction: null,
      demotedActions: group.map((action) => applyKindAndVariant(action)),
    };
  }

  const rest = group.filter((a) => a.id !== firstAction.id);

  const promotedAction = applyDefaults(firstAction, {
    kind: firstAction.kind,
    variant: firstAction.variant ?? 'default',
    promoted: true,
  });

  if (!promotedAction?.name) {
    logWarn(`LxToolbar [${props.id}]: promoted action must have name`, globalEnvironment);
  }

  return {
    promotedAction,
    demotedActions: rest.map((action) => applyKindAndVariant(action)),
  };
}

const actionsProcessed = computed(() => {
  if (!actionDefinitionsResolved.value.length) {
    return [];
  }

  const normalizedActions = actionDefinitionsResolved.value.map((a) => applyDefaults(a));
  const regularActions = normalizedActions.filter((a) => !a.extra);
  const extraActions = normalizedActions.filter((a) => a.extra);
  const sortedExtraActions = defaultAreaComputed.value ? extraActions : [...extraActions].reverse();
  const { promotedAction, demotedActions } = processGroup(regularActions);
  const result = [...demotedActions, ...sortedExtraActions];

  if (promotedAction) {
    result.push(promotedAction);
  }

  return result;
});

const isActionButton = (action) =>
  !getNestedGroupId(action) && !ACTION_KINDS_SPECIAL.has(action?.kind);
const isActionDropDown = (action) =>
  !!getNestedGroupId(action) && !ACTION_KINDS_SPECIAL.has(action?.kind);
const isActionToggle = (action) => !getNestedGroupId(action) && action?.kind === 'toggle';
const isActionSlot = (action) => !getNestedGroupId(action) && action?.kind === 'slot';

const sortActionsByExtra = (actions, extraFirst) => {
  const extraWeight = extraFirst ? -1 : 1;
  return actions?.sort((a, b) => (a?.extra ? extraWeight : 0) - (b?.extra ? extraWeight : 0));
};

const createAreaActions = (area, extraFirst) =>
  computed(() =>
    sortActionsByExtra(
      actionsProcessed.value?.filter((x) => x?.area === area && !x?.promoted),
      extraFirst
    )
  );

const leftActionsAll = createAreaActions('left', false);
const rightActionsAll = createAreaActions('right', true);

const actionsByGroupId = computed(() => {
  const groupMap = new Map();

  [...leftActionsAll.value, ...rightActionsAll.value].forEach((action) => {
    if (!groupMap.has(action.groupId)) {
      groupMap.set(action.groupId, []);
    }

    groupMap.get(action.groupId).push(action);
  });

  return groupMap;
});

function getActionId(actionId) {
  return `${props.id}-action-${actionId}`;
}

function handleActionClick(id, { value = undefined } = {}) {
  emits('actionClick', id, value);
}

const hotkeys = useHotkeys();

function getToggleElement(actionId) {
  if (typeof document === 'undefined') return null;
  return document.getElementById(getActionId(actionId))?.closest('.lx-toggle-wrapper') ?? null;
}

// Run here rather than by LxToggle, so hotkeyToggle gets the action id; the overflow menu runs hidden ones
const hotkeyToggleActions = computed(() =>
  (actionsProcessed.value ?? []).filter(
    (action) =>
      isActionToggle(action) &&
      (typeof action.hotkey === 'string' || action.hotkey?.id) &&
      !isHotkeyDisplayOnly(action.hotkey)
  )
);

function runToggleHotkey(id, detail) {
  const action = actionsProcessed.value?.find((a) => a?.id === id);
  const toggleElement = getToggleElement(id);
  const input = toggleElement?.querySelector('input');
  const blocked =
    detail.handled || !action || !input || action.disabled || props.disabled || props.loading;
  if (blocked || !isHotkeyTarget(toggleElement)) return;
  // eslint-disable-next-line no-param-reassign
  detail.handled = true;
  // Clicked like by the user, as the switch shows the input's state and emits the action click
  input.click();
  emits('hotkeyToggle', {
    hotkeyId: detail.id,
    id,
    label: action.name || action.label || null,
    value: input.checked,
  });
}

watch(
  hotkeyToggleActions,
  (actions, _, onCleanup) => {
    const cleanups = actions.map((action) => {
      const definition = typeof action.hotkey === 'string' ? { id: action.hotkey } : action.hotkey;
      const release = hotkeys.register({
        label: action.name || action.label,
        ...definition,
        target: () => getToggleElement(action.id),
      });
      const off = hotkeys.on(definition.id, (detail) => runToggleHotkey(action.id, detail));
      return () => {
        off();
        release();
      };
    });
    onCleanup(() => cleanups.forEach((cleanup) => cleanup()));
  },
  { immediate: true }
);

const toolbarRef = ref(null);
const leftAreaRef = ref(null);
const defaultAreaRef = ref(null);
const rightAreaRef = ref(null);
const leftAreaSlotRef = ref(null);
const defaultAreaSlotRef = ref(null);
const rightAreaSlotRef = ref(null);

const {
  rightActionsVisibleGrouped,
  leftActionsVisibleGrouped,
  actionsOverflow,
  promotedAction,
  autoSearchMode,
  hasDefaultArea,
  isCombined,
  freeGap,
  isHiddenUnderHeader,
  isHiddenUnderFooter,
} = useToolbarResponsiveness({
  toolbarRef,
  leftAreaRef,
  defaultAreaRef,
  rightAreaRef,
  leftAreaSlotRef,
  defaultAreaSlotRef,
  rightAreaSlotRef,
  defaultAreaComputed,
  actionsProcessed,
  leftActionsAll,
  rightActionsAll,
  actionsByGroupId,
  hasDefaultSlotContent,
  hasLeftAreaSlotContent,
  hasRightAreaSlotContent,
  hasSearch: computed(() => props.hasSearch),
  searchMode: computed(() => props.searchMode),
  hasSelectAll: computed(() => props.hasSelectAll),
  isSearchExpanded,
  getActionId,
  isActionDropDown,
});

// Groups of the component go after the groups of the app and keep the order of the hidden actions
const overflowGroupDefinitions = computed(() => {
  const definitions = props.actionGroupDefinitions || [];
  const appDefinitions = definitions.filter((g) => !g?.builtIn);
  const appGroupIds = getDefinedGroupIds(appDefinitions);
  const builtInGroups = new Map(definitions.filter((g) => g?.builtIn).map((g) => [g.id, g]));
  const otherGroupIds = new Set(
    actionsOverflow.value.map((a) => a.groupId).filter((id) => !appGroupIds.has(id))
  );

  return [
    ...appDefinitions.map((g) => (appGroupIds.has(g?.groupId) ? g : { ...g, groupId: undefined })),
    ...[...otherGroupIds].map((id) => ({ ...builtInGroups.get(id), id, groupId: undefined })),
  ];
});

const leftAreaHasSelectAll = computed(
  () =>
    props.hasSelectAll && props.selectAllSide === 'left' && defaultAreaComputed.value === 'right'
);

const hasVisibleToolbarContent = computed(
  () =>
    leftActionsVisibleGrouped.value.length > 0 ||
    rightActionsVisibleGrouped.value.length > 0 ||
    actionsOverflow.value.length > 0 ||
    hasDefaultSlotContent.value ||
    hasLeftAreaSlotContent.value ||
    hasRightAreaSlotContent.value ||
    leftAreaHasSelectAll.value ||
    (props.hasSearch && autoSearchMode.value === 'default')
);

const isLeftAreaEmpty = computed(
  () =>
    !(
      (props.hasSearch && autoSearchMode.value === 'default') ||
      hasLeftAreaSlotContent.value ||
      leftActionsVisibleGrouped.value.length > 0 ||
      leftAreaHasSelectAll.value ||
      (defaultAreaComputed.value === 'right' && actionsOverflow.value.length > 0)
    )
);

const isRightAreaEmpty = computed(
  () =>
    !(
      hasRightAreaSlotContent.value ||
      rightActionsVisibleGrouped.value.length > 0 ||
      (defaultAreaComputed.value === 'left' && actionsOverflow.value.length > 0)
    )
);

const searchStringRaw = ref(props.searchString);

const updateSearchString = useDebounceFn(() => {
  emits('search', foldToAscii(searchStringRaw.value));
}, 200);

const isSearchActive = ref(false);

function clientSideSearch() {
  isSearchActive.value = !!searchStringRaw.value;

  if (props.useSearchDebounce) {
    updateSearchString();
  } else {
    emits('search', foldToAscii(searchStringRaw.value));
  }
}

function serverSideSearch() {
  isSearchActive.value = !!searchStringRaw.value;

  emits('search', foldToAscii(searchStringRaw.value));
}

const searchInputRefresh = ref(0);
const searchValue = ref(null);

function confirmServerSearch(value) {
  searchStringRaw.value = value;
  serverSideSearch();
}

// Server side searches on Enter or a picked suggestion; client side filters while typing
const searchBindings = computed(() => {
  const isServer = props.searchSide === 'server';
  return {
    id: `${props.id}-search-input`,
    mode: 'new',
    kind: 'search',
    searchTrigger: isServer ? 'confirm' : 'input',
    items: isServer ? props.searchItems : [],
    placeholder: displayTexts.value.placeholder,
    disabled: props.disabled || props.loading || props.busy,
    texts: {
      clear: displayTexts.value.clear,
      searchFor: displayTexts.value.searchFor,
    },
    ...(isServer ? { onSearch: confirmServerSearch } : {}),
  };
});

const isSelectAllDisabled = computed(
  () => props.disabled || props.loading || props.busy || isSearchActive.value
);

watch(searchStringRaw, (value) => {
  if (props.hasSearch && props.searchSide === 'client') {
    clientSideSearch();
  }
  if (value !== props.searchString) {
    emits('update:searchString', value);
  }
});

watch(
  () => props.searchString,
  (value) => {
    if (value !== searchStringRaw.value) {
      searchStringRaw.value = value;
    }
  }
);

watch(
  () => props.searchSide,
  () => {
    searchValue.value = null;
    searchInputRefresh.value += 1;
  }
);

function toggleSearch() {
  if (!props.hasSearch || autoSearchMode.value !== 'compact') {
    return;
  }

  searchStringRaw.value = '';
  searchValue.value = null;
  isSearchExpanded.value = !isSearchExpanded.value;

  shouldFocusCompactSearch.value = isSearchExpanded.value;
}

function selectAll() {
  if (props.selectionState === 'checkbox') {
    emits('selectAll');
  } else {
    emits('deselectAll');
  }
}

function focusAction(actionId) {
  const action = actionsProcessed.value.find((a) => a.id === actionId);
  if (!action) {
    return;
  }

  const direct = document.getElementById(`${props.id}-action-${actionId}`);
  if (direct) {
    direct.focus();
    return;
  }

  const parentAction = actionsProcessed.value.find(
    (a) => action.groupId && getNestedGroupId(a) === action.groupId
  );
  if (parentAction) {
    const parentDirect = document.getElementById(`${props.id}-action-${parentAction.id}`);
    if (parentDirect) {
      parentDirect.focus();
      return;
    }
  }

  const overflowId =
    defaultAreaComputed.value === 'right'
      ? `${props.id}-overflow-left`
      : `${props.id}-overflow-right`;
  document.getElementById(overflowId)?.focus();
}

onMounted(() => {
  updateSlotContentFlags();

  if (props.hasSearch && props.searchString) {
    if (props.searchSide === 'client') {
      clientSideSearch();
    } else if (props.searchSide === 'server') {
      serverSideSearch();
    }
  }
});

const toolbarSize = useElementSize(toolbarRef);
const resolvedWrapperRef = computed(() => props.wrapperRef?.value ?? props.wrapperRef);
const { top: wrapperTop, update: updateWrapperBounding } = useElementBounding(resolvedWrapperRef);
const { y: wrapperScrollTop } = useScroll(resolvedWrapperRef, {
  behavior: 'auto',
  throttle: 16,
});
const baselineWrapperTop = ref(null);

watch(
  resolvedWrapperRef,
  (el) => {
    if (!el) {
      baselineWrapperTop.value = null;
      return;
    }

    baselineWrapperTop.value = wrapperTop.value;
    updateWrapperBounding();
  },
  { immediate: true }
);

watch(wrapperTop, (newTop) => {
  if (baselineWrapperTop.value === null) {
    baselineWrapperTop.value = newTop;
  }
});

const scrollProgress = computed(() => {
  const wrapper = props.wrapperRef;

  if (!wrapper || !toolbarRef.value) {
    return 0;
  }

  const byWrapperScroll = Math.max(0, wrapperScrollTop.value || 0);
  const baselineTop = baselineWrapperTop.value ?? wrapperTop.value;
  const byBoundingDelta = Math.max(0, baselineTop - wrapperTop.value);

  return Math.max(byWrapperScroll, byBoundingDelta);
});

const isScrolled = computed(() => props.sticky && scrollProgress.value > 0);

const topOutOfBounds = computed(() => {
  const keyOpacity = '--lx-shadow-bottom-opacity';
  const keySize = '--toolbar-header-size';

  const toolbarHeight = toolbarSize.height.value || 0;
  const opacity = props.sticky ? shadowOpacity(scrollProgress.value) : 0;
  const freeGapStyle = freeGap.value === null ? '' : ` --lx-toolbar-free-gap: ${freeGap.value}px;`;

  return `${keyOpacity}: ${opacity}; ${keySize}: ${toolbarHeight}px;${freeGapStyle}`;
});

onUpdated(() => {
  updateSlotContentFlags();
});

defineExpose({ toggleSearch, focusAction });

const dataState = computed(() =>
  JSON.stringify({
    searchMode: autoSearchMode.value,
  })
);
</script>

<template>
  <div
    ref="toolbarRef"
    :id="id"
    class="lx-component-toolbar"
    :class="[
      customClass,
      { 'lx-toolbar-no-borders': noBorders },
      { 'lx-toolbar-default-area-right': defaultAreaComputed === 'right' },
      { 'lx-toolbar-default-area-left': defaultAreaComputed === 'left' },
      { 'lx-toolbar-empty': isToolbarEmpty },
      { 'lx-disabled': disabled || loading },
      { 'lx-component-toolbar-sticky lx-shadow-bottom': sticky },
      { 'lx-scrolled': isScrolled },
      { 'lx-toolbar-has-default-area': hasDefaultArea },
      { 'lx-toolbar-combined': isCombined },
      { 'lx-toolbar-hidden-under-header': isHiddenUnderHeader },
      { 'lx-toolbar-hidden-under-footer': isHiddenUnderFooter },
    ]"
    :style="`${topOutOfBounds}`"
    role="toolbar"
    data-component="lx-toolbar"
    :data-state="dataState"
  >
    <div class="first-row">
      <LxToolbarGroup
        v-if="hasSelectAll && selectAllSide === 'left' && defaultAreaComputed === 'left'"
        class="lx-toolbar-outer-select-all"
      >
        <LxButton
          :id="`${id}-select-all`"
          :icon="selectionState"
          kind="ghost"
          :variant="selectAllVariant"
          :label="
            selectionState === 'checkbox' ? displayTexts.selectAllRows : displayTexts.clearSelected
          "
          :disabled="isSelectAllDisabled"
          :loading="loading"
          @click="selectAll"
        />
      </LxToolbarGroup>
      <LxToolbarGroup v-if="promotedAction?.area === 'left'" class="lx-toolbar-promoted-action">
        <LxActionButton
          :action="promotedAction"
          :id="getActionId(promotedAction.id)"
          :disabled="promotedAction.disabled || props.disabled || props.loading"
          @click="handleActionClick(promotedAction.id)"
        />
      </LxToolbarGroup>

      <div class="first-row-content" :class="{ 'is-empty': !hasVisibleToolbarContent }">
        <div
          ref="leftAreaRef"
          class="left-area"
          :class="{ 'lx-toolbar-area-empty': isLeftAreaEmpty }"
        >
          <LxToolbarGroup
            v-if="hasSelectAll && selectAllSide === 'left' && defaultAreaComputed === 'right'"
            class="lx-toolbar-outer-select-all"
          >
            <LxButton
              :id="`${id}-select-all`"
              :icon="selectionState"
              kind="ghost"
              :variant="selectAllVariant"
              :label="
                selectionState === 'checkbox'
                  ? displayTexts.selectAllRows
                  : displayTexts.clearSelected
              "
              :disabled="isSelectAllDisabled"
              :loading="loading"
              @click="selectAll"
            />
          </LxToolbarGroup>
          <!-- Both v-if and v-show are necessary -->
          <LxToolbarGroup
            v-if="defaultAreaComputed === 'right'"
            v-show="actionsOverflow.length > 0"
            :class="actionsOverflow.length === 0 ? 'lx-toolbar-overflow-hidden' : null"
          >
            <LxDropDownMenu
              :id="`${id}-overflow-left-menu`"
              :disabled="props.disabled || props.loading"
              :actionDefinitions="actionsOverflow"
              :actionGroupDefinitions="overflowGroupDefinitions"
              @actionClick="(id, value) => handleActionClick(id, { value })"
              @hotkeyToggle="(detail) => emits('hotkeyToggle', detail)"
            >
              <LxButton
                :id="`${id}-overflow-left`"
                kind="ghost"
                :tabindex="-1"
                icon="overflow-menu"
                :label="displayTexts.overflowMenu"
                variant="icon-only"
                :disabled="props.disabled || props.loading"
              />
            </LxDropDownMenu>
          </LxToolbarGroup>

          <LxToolbarGroup
            v-for="group in leftActionsVisibleGrouped"
            :key="group.groupId"
            class="action-definitions-group"
          >
            <template v-for="action in group.actions" :key="action?.id">
              <LxActionButton
                v-if="isActionButton(action)"
                :action="action"
                :id="getActionId(action?.id)"
                :kind="action?.kind || 'ghost'"
                :disabled="action?.disabled || props.disabled || props.loading"
                variant="icon-only"
                @click="handleActionClick(action?.id)"
              />
              <LxToggle
                v-else-if="isActionToggle(action)"
                :id="getActionId(action?.id)"
                :label="action?.name || action?.label"
                :disabled="action?.disabled || props.disabled || props.loading"
                v-model="action.value"
                :texts="action?.texts"
                :tooltip="action?.title || action?.tooltip"
                :hotkey="toDisplayOnlyHotkey(action?.hotkey)"
                :builderOptions="{
                  innerComponent: true,
                }"
                @update:modelValue="(value) => handleActionClick(action?.id, { value })"
              />
              <LxDropDownMenu
                v-else-if="isActionDropDown(action)"
                :id="`${getActionId(action?.id)}-menu`"
                :disabled="action?.disabled || props.disabled || props.loading"
                :actionDefinitions="actionsByGroupId.get(getNestedGroupId(action)) ?? []"
                @actionClick="(id, value) => handleActionClick(id, { value })"
                @hotkeyToggle="(detail) => emits('hotkeyToggle', detail)"
              >
                <LxActionButton
                  v-if="isActionDropDown(action)"
                  :action="action"
                  :omit="['href']"
                  :id="getActionId(action?.id)"
                  :icon="action?.icon || 'menu'"
                  :kind="action?.kind || 'ghost'"
                  :tabindex="-1"
                  :disabled="action?.disabled || props.disabled || props.loading"
                  variant="icon-only"
                />
              </LxDropDownMenu>
              <div
                v-else-if="isActionSlot(action)"
                :id="getActionId(action?.id)"
                class="lx-toolbar-action-slot"
              >
                <slot :name="action?.id" />
              </div>
            </template>
          </LxToolbarGroup>

          <LxToolbarGroup
            v-if="hasSearch && autoSearchMode === 'default'"
            class="lx-toolbar-search"
          >
            <LxAutoComplete
              :key="searchInputRefresh"
              v-bind="searchBindings"
              v-model="searchValue"
              v-model:searchString="searchStringRaw"
            />
          </LxToolbarGroup>

          <LxToolbarGroup v-if="hasLeftAreaSlotContent" ref="leftAreaSlotRef">
            <slot name="leftArea" />
          </LxToolbarGroup>
        </div>

        <div ref="defaultAreaRef" class="default-area">
          <LxToolbarGroup v-if="hasDefaultSlotContent" ref="defaultAreaSlotRef">
            <slot />
          </LxToolbarGroup>
        </div>

        <div
          ref="rightAreaRef"
          class="right-area"
          :class="{ 'lx-toolbar-area-empty': isRightAreaEmpty }"
        >
          <LxToolbarGroup v-if="hasRightAreaSlotContent" ref="rightAreaSlotRef">
            <slot name="rightArea" />
          </LxToolbarGroup>

          <LxToolbarGroup
            v-for="group in rightActionsVisibleGrouped"
            :key="group.groupId"
            class="action-definitions-group"
          >
            <template v-for="action in group.actions" :key="action?.id">
              <LxActionButton
                v-if="isActionButton(action)"
                :action="action"
                :id="getActionId(action?.id)"
                :kind="action?.kind || 'ghost'"
                :disabled="action?.disabled || props.disabled || props.loading"
                variant="icon-only"
                @click="handleActionClick(action?.id)"
              />
              <LxToggle
                v-else-if="isActionToggle(action)"
                :id="getActionId(action?.id)"
                :label="action?.name || action?.label"
                :disabled="action?.disabled || props.disabled || props.loading"
                v-model="action.value"
                :texts="action?.texts"
                :tooltip="action?.title || action?.tooltip"
                :hotkey="toDisplayOnlyHotkey(action?.hotkey)"
                :builderOptions="{
                  innerComponent: true,
                }"
                @update:modelValue="(value) => handleActionClick(action?.id, { value })"
              />
              <LxDropDownMenu
                v-else-if="isActionDropDown(action)"
                :id="`${getActionId(action?.id)}-menu`"
                :disabled="action?.disabled || props.disabled || props.loading"
                :actionDefinitions="actionsByGroupId.get(getNestedGroupId(action)) ?? []"
                @actionClick="(id, value) => handleActionClick(id, { value })"
                @hotkeyToggle="(detail) => emits('hotkeyToggle', detail)"
              >
                <LxActionButton
                  v-if="isActionDropDown(action)"
                  :action="action"
                  :omit="['href']"
                  :id="getActionId(action?.id)"
                  :icon="action?.icon || 'menu'"
                  :kind="action?.kind || 'ghost'"
                  :tabindex="-1"
                  :disabled="action?.disabled || props.disabled || props.loading"
                  variant="icon-only"
                />
              </LxDropDownMenu>
              <div
                v-else-if="isActionSlot(action)"
                :id="getActionId(action?.id)"
                class="lx-toolbar-action-slot"
              >
                <slot :name="action?.id" />
              </div>
            </template>
          </LxToolbarGroup>

          <!-- Both v-if and v-show are necessary -->
          <LxToolbarGroup
            v-if="defaultAreaComputed === 'left'"
            v-show="actionsOverflow.length > 0"
            :class="actionsOverflow.length === 0 ? 'lx-toolbar-overflow-hidden' : null"
          >
            <LxDropDownMenu
              :id="`${id}-overflow-right-menu`"
              :disabled="props.disabled || props.loading"
              :actionDefinitions="actionsOverflow"
              :actionGroupDefinitions="overflowGroupDefinitions"
              @actionClick="(id, value) => handleActionClick(id, { value })"
              @hotkeyToggle="(detail) => emits('hotkeyToggle', detail)"
            >
              <LxButton
                :id="`${id}-overflow-right`"
                kind="ghost"
                :tabindex="-1"
                icon="overflow-menu"
                :label="displayTexts.overflowMenu"
                variant="icon-only"
                :disabled="props.disabled || props.loading"
              />
            </LxDropDownMenu>
          </LxToolbarGroup>
        </div>
      </div>

      <LxToolbarGroup v-if="promotedAction?.area === 'right'" class="lx-toolbar-promoted-action">
        <LxActionButton
          :action="promotedAction"
          :id="getActionId(promotedAction.id)"
          :disabled="promotedAction.disabled || props.disabled || props.loading"
          @click="handleActionClick(promotedAction.id)"
        />
      </LxToolbarGroup>

      <div
        v-if="
          (hasSearch && autoSearchMode === 'compact') || (hasSelectAll && selectAllSide === 'right')
        "
        class="lx-toolbar-search-select-group lx-group"
      >
        <LxToolbarGroup v-if="hasSearch && autoSearchMode === 'compact'">
          <div
            class="lx-toolbar-search-button-wrapper"
            :class="{ 'is-expanded': isSearchExpanded }"
          >
            <LxButton
              :id="`${id}-search-toggle-button`"
              class="lx-toolbar-search-button"
              kind="ghost"
              variant="icon-only"
              :icon="isSearchExpanded ? 'close' : 'search'"
              :label="isSearchExpanded ? displayTexts.closeSearch : displayTexts.openSearch"
              :disabled="disabled || loading || busy"
              :loading="loading"
              @click="toggleSearch"
            />
          </div>
        </LxToolbarGroup>

        <LxToolbarGroup v-if="hasSelectAll && selectAllSide === 'right'">
          <LxButton
            :id="`${id}-select-all`"
            :icon="selectionState"
            kind="ghost"
            :variant="selectAllVariant"
            :label="
              selectionState === 'checkbox'
                ? displayTexts.selectAllRows
                : displayTexts.clearSelected
            "
            :disabled="isSelectAllDisabled"
            :loading="loading"
            @click="selectAll"
          />
        </LxToolbarGroup>
      </div>
    </div>

    <div class="second-row">
      <div
        v-if="hasSearch && isSearchExpanded && autoSearchMode === 'compact'"
        class="toolbar-search"
      >
        <LxAutoComplete
          ref="searchInputCompact"
          v-bind="searchBindings"
          v-model="searchValue"
          v-model:searchString="searchStringRaw"
        />
      </div>

      <slot name="secondRow" />
    </div>
  </div>
</template>
