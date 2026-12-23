import { describe, test, expect } from 'vitest';
import {
  flattenNestedActions,
  getNestedGroupId,
  limitPrimaryActions,
  resolveActionGroups,
} from '@/utils/actionDefinitionsUtils';

describe('flattenNestedActions', () => {
  test('returns arrays without nested triggers unchanged', () => {
    const actions = [{ id: 'save' }, { id: 'print', groupId: 'more' }];
    expect(flattenNestedActions(actions)).toBe(actions);
  });

  test('ignores nestedGroupId of the actions', () => {
    const actions = [
      { id: 'share', nestedGroupId: 'share' },
      { id: 'shareEmail', groupId: 'share' },
    ];
    expect(flattenNestedActions(actions)).toBe(actions);
  });

  test('removes triggers and keeps order', () => {
    const result = flattenNestedActions(
      resolveActionGroups(
        [
          { id: 'save', groupId: 'main' },
          { id: 'shareEmail', groupId: 'share' },
          { id: 'shareLink', groupId: 'share' },
          { id: 'edit', groupId: 'main' },
        ],
        [{ id: 'main' }, { id: 'share', groupId: 'main', nested: true }]
      )
    );
    expect(result.map((a) => a.id)).toEqual(['save', 'shareEmail', 'shareLink', 'edit']);
  });

  test('children inherit trigger state unless they define their own', () => {
    const result = flattenNestedActions(
      resolveActionGroups(
        [
          { id: 'shareEmail', groupId: 'share' },
          { id: 'shareLink', groupId: 'share', visibleByAttribute: 'hasLink' },
        ],
        [
          {
            id: 'share',
            nested: true,
            visibleByAttribute: 'canShare',
            enableByAttribute: 'shareEnabled',
            disabled: true,
          },
        ]
      )
    );
    expect(result[0]).toMatchObject({
      visibleByAttribute: 'canShare',
      enableByAttribute: 'shareEnabled',
      disabled: true,
    });
    expect(result[1].visibleByAttribute).toBe('hasLink');
  });

  test('resolves multiple nesting levels', () => {
    const result = flattenNestedActions(
      resolveActionGroups(
        [{ id: 'exportPdf', groupId: 'export' }],
        [
          { id: 'more', nested: true, visibleByAttribute: 'canMore' },
          { id: 'export', groupId: 'more', nested: true },
        ]
      )
    );
    expect(result.map((a) => a.id)).toEqual(['exportPdf']);
    expect(result[0].visibleByAttribute).toBe('canMore');
  });

  test('children inherit the trigger kind only when asked', () => {
    const actions = resolveActionGroups(
      [
        { id: 'saveDraft', groupId: 'save' },
        { id: 'saveFinal', groupId: 'save', kind: 'secondary' },
      ],
      [{ id: 'save', kind: 'primary', nested: true }]
    );
    expect(flattenNestedActions(actions)[0].kind).toBeUndefined();
    expect(flattenNestedActions(actions, { inheritKind: true }).map((a) => a.kind)).toEqual([
      'primary',
      'secondary',
    ]);
  });
});

describe('limitPrimaryActions', () => {
  test('returns arrays within the limit unchanged', () => {
    const actions = [
      { id: 'save', kind: 'primary' },
      { id: 'cancel', kind: 'secondary' },
    ];
    expect(limitPrimaryActions(actions)).toBe(actions);
  });

  test('shows primary actions over the limit as secondary', () => {
    const result = limitPrimaryActions([
      { id: 'save', kind: 'primary' },
      { id: 'send', kind: 'primary' },
      { id: 'cancel', kind: 'secondary' },
      { id: 'next', kind: 'primary' },
    ]);
    expect(result.map((a) => a.kind)).toEqual(['primary', 'secondary', 'secondary', 'secondary']);
  });

  test('supports a custom limit', () => {
    const result = limitPrimaryActions(
      [{ kind: 'primary' }, { kind: 'primary' }, { kind: 'primary' }],
      2
    );
    expect(result.map((a) => a.kind)).toEqual(['primary', 'primary', 'secondary']);
  });
});

describe('resolveActionGroups', () => {
  const actions = [
    { id: 'print', groupId: 'more' },
    { id: 'save', groupId: 'main' },
    { id: 'help' },
    { id: 'archive', groupId: 'more' },
  ];

  test('returns actions unchanged without group definitions', () => {
    expect(resolveActionGroups(actions)).toBe(actions);
    expect(resolveActionGroups(actions, [])).toBe(actions);
  });

  test('orders actions by group definitions, unknown groups last', () => {
    const result = resolveActionGroups(actions, [{ id: 'main' }, { id: 'more' }]);
    expect(result.map((a) => a.id)).toEqual(['save', 'print', 'archive', 'help']);
  });

  test('applies group area to actions without their own area', () => {
    const result = resolveActionGroups(
      [
        { id: 'a', groupId: 'left' },
        { id: 'b', groupId: 'left', area: 'right' },
      ],
      [{ id: 'left', area: 'left' }]
    );
    expect(result.map((a) => a.area)).toEqual(['left', 'right']);
  });

  test('turns a nested group into a trigger placed in its parent group', () => {
    const result = resolveActionGroups(
      [
        { id: 'save', groupId: 'main' },
        { id: 'email', groupId: 'share' },
      ],
      [
        { id: 'main' },
        {
          id: 'share',
          groupId: 'main',
          nested: true,
          name: 'Share',
          icon: 'share',
          disabled: true,
        },
      ]
    );
    expect(getNestedGroupId(result[1])).toBe('share');
    expect(result.map((a) => ({ ...a }))).toMatchObject([
      { id: 'save', groupId: 'main' },
      {
        id: 'share',
        groupId: 'main',
        name: 'Share',
        icon: 'share',
        disabled: true,
      },
      { id: 'email', groupId: 'share' },
    ]);
  });

  test('does not pass the tags kind to a nested group trigger', () => {
    const resolved = resolveActionGroups(
      [{ id: 'a', groupId: 'g' }],
      [{ id: 'g', nested: true, kind: 'tags', icon: 'filter' }]
    );
    const trigger = resolved.find((a) => a.id === 'g');
    expect(getNestedGroupId(trigger)).toBe('g');
    expect(trigger.icon).toBe('filter');
    expect(trigger.kind).toBeUndefined();
  });

  test('skips nested groups without actions and does not repeat triggers', () => {
    const groups = [
      { id: 'empty', nested: true, name: 'Empty' },
      { id: 'more', nested: true, name: 'More' },
    ];
    const result = resolveActionGroups([{ id: 'print', groupId: 'more' }], groups);
    expect(result.map((a) => a.id)).toEqual(['print', 'more']);
    expect(resolveActionGroups(result, groups).map((a) => a.id)).toEqual(['print', 'more']);
  });

  test('places the trigger where the first action of its group is', () => {
    const result = resolveActionGroups(
      [
        { id: 'bold', groupId: 'format' },
        { id: 'h1', groupId: 'heading' },
        { id: 'h2', groupId: 'heading' },
        { id: 'list', groupId: 'format' },
      ],
      [{ id: 'heading', groupId: 'format', nested: true }]
    );
    expect(result.map((a) => a.id)).toEqual(['bold', 'heading', 'h1', 'h2', 'list']);
  });

  test('marks the trigger as extra only when all its actions are extra', () => {
    const groups = [{ id: 'g', nested: true }];
    const trigger = (items) => resolveActionGroups(items, groups).find((a) => a.id === 'g');
    expect(trigger([{ id: 'a', groupId: 'g', extra: true }]).extra).toBe(true);
    expect(
      trigger([
        { id: 'a', groupId: 'g', extra: true },
        { id: 'b', groupId: 'g' },
      ]).extra
    ).toBeUndefined();
  });

  test('works with flattenNestedActions for components without submenus', () => {
    const resolved = resolveActionGroups(
      [{ id: 'email', groupId: 'share' }],
      [{ id: 'share', nested: true, name: 'Share', disabled: true }]
    );
    expect(flattenNestedActions(resolved)).toEqual([
      { id: 'email', groupId: 'share', disabled: true },
    ]);
  });
});
