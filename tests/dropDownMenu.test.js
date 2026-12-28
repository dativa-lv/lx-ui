/* eslint-disable no-restricted-imports */
import { h, nextTick } from 'vue';
import { describe, test, expect, afterEach, beforeEach, vi } from 'vitest';
import { mount, RouterLinkStub } from '@vue/test-utils';
import LxDropDownMenu from '@/components/DropDownMenu.vue';
import LxButton from '@/components/Button.vue';
import useHotkeys from '@/hooks/useHotkeys';
import {
  actionDefinitionsCommon,
  checkActionDefinitionsButtonsMultiple,
} from './helpers/actionDefinitionsHelpers';

let wrapper;

function mountComponent({ props = {}, slots = {} } = {}) {
  expect(LxDropDownMenu).toBeTruthy();

  return mount(LxDropDownMenu, {
    props,
    slots,
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });
}

function createActionDefinitions() {
  const mainButton = {
    id: 'mainButton',
    name: 'Open menu',
    icon: 'overflow-menu',
    title: 'This is main button',
    kind: 'main',
  };

  const actions = {
    buttons: actionDefinitionsCommon,
    toggles: [
      {
        id: 'actionToggle',
        name: 'Toggle action',
        title: 'This is a toggle action',
        kind: 'toggle',
      },
      {
        id: 'actionToggleDisabled',
        name: 'Disabled toggle action',
        kind: 'toggle',
        disabled: true,
      },
    ],
  };

  return {
    mainButton,
    actions,
    actionDefinitions: [mainButton, ...actions.buttons, ...actions.toggles],
  };
}

async function openMenu() {
  const togglerElement = wrapper.find('.lx-dropdown-toggler');
  await togglerElement.trigger('click');
  return document.body.querySelector('.lx-dropdown-panel-wrapper');
}

beforeEach(() => {
  const el = document.createElement('div');
  el.id = 'poppers';
  document.body.appendChild(el);
});

afterEach(() => {
  document.body.innerHTML = '';
  if (wrapper) {
    wrapper.unmount();
  }
});

test('LxDropDownMenu component mounts successfully', () => {
  wrapper = mountComponent();

  expect(wrapper.exists()).toBe(true);
});

describe('Test locator contract', () => {
  test('should expose data-component and data-id on the root', () => {
    wrapper = mountComponent({ props: { id: 'test-id' } });

    const root = wrapper.find('[data-component="lx-drop-down-menu"]');

    expect(root.exists()).toBe(true);
    expect(root.element).toBe(wrapper.element);
    expect(root.attributes('data-id')).toBe('test-id');
    expect(wrapper.find('.lx-dropdown-toggler').attributes('id')).toBe('test-id');
  });
});

describe('Action definitions', () => {
  test('renders with no actions correctly', async () => {
    wrapper = mountComponent();

    expect(wrapper.find('.lx-dropdown-toggler').exists()).toBe(true);

    const panelElement = await openMenu();

    expect(panelElement).toBeTruthy();
  });

  test('renders with no focusable elements correctly', async () => {
    const actionDefinitions = [
      {
        id: 'actionTest',
        name: 'Test action',
        disabled: true,
      },
    ];

    wrapper = mountComponent({ props: { actionDefinitions } });

    expect(wrapper.find('.lx-dropdown-toggler').exists()).toBe(true);

    const panelElement = await openMenu();

    expect(panelElement).toBeTruthy();
  });

  test('renders main button correctly', async () => {
    const { mainButton, actionDefinitions } = createActionDefinitions();

    wrapper = mountComponent({ props: { actionDefinitions } });

    const togglerElement = wrapper.find('.lx-dropdown-toggler');
    const togglerButtonElement = togglerElement.find('.lx-button');

    expect(togglerButtonElement.attributes('id')).toMatch(/-main-button$/);
    expect(togglerButtonElement.attributes('data-lx-tooltip')).toBe(mainButton.title);
    expect(togglerButtonElement.attributes('aria-label')).toContain(mainButton.name);

    const panelElement = await openMenu();

    expect(panelElement.querySelector(`#${mainButton.id}`)).toBeNull();
  });

  test('renders action buttons correctly', async () => {
    const { actionDefinitions } = createActionDefinitions();

    wrapper = mountComponent({ props: { actionDefinitions } });

    const panelElement = await openMenu();
    const buttonElements = panelElement.querySelectorAll('.lx-button');

    checkActionDefinitionsButtonsMultiple(buttonElements, { wrapper });
  });

  test('renders the hotkey of an action as a key tip in the menu item', async () => {
    const actionDefinitions = [
      { id: 'help', name: 'Palīdzība', hotkey: 'help' },
      { id: 'plain', name: 'Bez taustiņa' },
    ];

    wrapper = mountComponent({ props: { actionDefinitions } });

    const panelElement = await openMenu();
    const help = panelElement.querySelector('[id$="-action-help"]');
    const keyTip = help.querySelector('.lx-button-content > .lx-button-key-tip');

    expect(keyTip.textContent).toBe('F1');
    expect(help.getAttribute('aria-keyshortcuts')).toBe('F1 Alt+H');
    expect(panelElement.querySelector('#plain .lx-key-tip')).toBeNull();
  });

  test('runs an action hotkey while the menu is closed', async () => {
    const actionDefinitions = [
      { id: 'help', name: 'Palīdzība', hotkey: 'help' },
      { id: 'off', name: 'Atslēgts', hotkey: 'edit', disabled: true },
    ];
    wrapper = mount(LxDropDownMenu, {
      props: { actionDefinitions },
      attachTo: document.body,
      global: { stubs: { RouterLink: RouterLinkStub } },
    });

    const press = (key) =>
      window.dispatchEvent(new KeyboardEvent('keydown', { key, code: key, cancelable: true }));
    press('F1');
    press('F2');

    expect(wrapper.emitted('actionClick')).toEqual([['help', { value: undefined }]]);
  });

  test('a display-only action hotkey shows the key tip but is not run', async () => {
    const actionDefinitions = [
      { id: 'help', name: 'Palīdzība', hotkey: { id: 'help', displayOnly: true } },
    ];
    wrapper = mountComponent({ props: { actionDefinitions } });

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'F1', code: 'F1', cancelable: true }));
    expect(wrapper.emitted('actionClick')).toBeUndefined();
    expect(useHotkeys().isRegistered('help')).toBe(false);

    const panelElement = await openMenu();
    expect(panelElement.querySelector('[id$="-action-help"] .lx-button-key-tip').textContent).toBe(
      'F1'
    );
  });

  test('clicking a toggle text switches it without clicking another element with the same id', async () => {
    const outside = document.createElement('button');
    outside.id = 'favorite';
    const outsideClick = vi.fn();
    outside.addEventListener('click', outsideClick);
    document.body.prepend(outside);

    try {
      wrapper = mountComponent({
        props: { actionDefinitions: [{ id: 'favorite', name: 'Favorite', kind: 'toggle' }] },
      });
      const panelElement = await openMenu();
      const text = panelElement.querySelector('.lx-dropdown-toggle-label-text');
      const input = panelElement.querySelector('input');

      text.click();
      await nextTick();
      expect(input.checked).toBe(true);
      text.click();
      await nextTick();
      expect(input.checked).toBe(false);

      expect(wrapper.emitted('actionClick')).toEqual([
        ['favorite', { value: true }],
        ['favorite', { value: false }],
      ]);
      expect(outsideClick).not.toHaveBeenCalled();
    } finally {
      outside.remove();
    }
  });

  test('shows the key tip of a toggle and switches it by hotkey', async () => {
    const actionDefinitions = [
      {
        id: 'dark',
        name: 'Tumšais režīms',
        kind: 'toggle',
        hotkey: { id: 'dark', keys: ['alt', 'd'] },
      },
    ];
    wrapper = mount(LxDropDownMenu, {
      props: { actionDefinitions },
      attachTo: document.body,
      global: { stubs: { RouterLink: RouterLinkStub } },
    });

    const press = () =>
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'd', code: 'KeyD', altKey: true, cancelable: true })
      );
    press();
    press();

    expect(wrapper.emitted('actionClick')).toEqual([
      ['dark', { value: true }],
      ['dark', { value: false }],
    ]);
    expect(wrapper.emitted('hotkeyToggle')).toEqual([
      [{ hotkeyId: 'dark', id: 'dark', label: 'Tumšais režīms', value: true }],
      [{ hotkeyId: 'dark', id: 'dark', label: 'Tumšais režīms', value: false }],
    ]);

    const panelElement = await openMenu();
    const keyTip = panelElement.querySelector(
      '.lx-dropdown-toggle-label .lx-dropdown-toggle-key-tip'
    );
    expect(keyTip.textContent).toMatch(/^(Alt|⌥)D$/);
  });

  test('renders action toggles correctly', async () => {
    const {
      actions: { toggles },
      actionDefinitions,
    } = createActionDefinitions();

    wrapper = mountComponent({ props: { actionDefinitions } });

    const panelElement = await openMenu();
    const toggleElements = panelElement.querySelectorAll('.lx-dropdown-menu-toggle-wrapper');

    expect(toggleElements.length).toBe(toggles.length);

    toggleElements.forEach((toggle, i) => {
      const labelElement = toggle.querySelector('.lx-dropdown-toggle-label');
      const wrapperElement = toggle.querySelector('.lx-toggle-wrapper');
      const inputElement = wrapperElement.querySelector('.lx-toggle');

      expect(inputElement.getAttribute('id')).toMatch(new RegExp(`-action-${toggles[i].id}$`));
      expect(labelElement.textContent).toBe(toggles[i].name);
      expect(inputElement.getAttribute('aria-label')).toContain(toggles[i].name);

      if (toggles[i].title) {
        expect(wrapperElement.getAttribute('data-lx-tooltip')).toContain(toggles[i].title);
      }

      if (toggles[i].disabled) {
        expect(inputElement.hasAttribute('disabled')).toBe(true);
      }
    });
  });

  test('renders groups correctly', async () => {
    const groupIds = ['group1', 'group2'];

    const actionsWithGroups = [
      {
        id: 'actionGrouped1',
        name: 'Grouped action 1',
        icon: 'ai',
        groupId: groupIds[0],
      },
      {
        id: 'actionGrouped2',
        name: 'Grouped action 2',
        icon: 'ai',
        groupId: groupIds[0],
      },
      {
        id: 'actionGrouped3',
        name: 'Grouped action 3',
        icon: 'ai',
        groupId: groupIds[1],
      },
    ];

    const { actionDefinitions } = createActionDefinitions();

    wrapper = mountComponent({
      props: {
        actionDefinitions: [...actionDefinitions, ...actionsWithGroups],
        actionGroupDefinitions: groupIds.map((id) => ({ id })),
      },
    });

    const panelElement = await openMenu();
    const groupElements = panelElement.querySelectorAll('.lx-dropdown-menu-group');

    // +1 for ungrouped items
    expect(groupElements.length).toBe(groupIds.length + 1);
  });

  test('skips nested group triggers and renders their children as a group', async () => {
    wrapper = mountComponent({
      props: {
        actionDefinitions: [
          { id: 'save', name: 'Save', icon: 'save' },
          { id: 'shareEmail', name: 'Send by email', icon: 'email', groupId: 'share' },
          { id: 'shareLink', name: 'Copy link', icon: 'link', groupId: 'share' },
        ],
        actionGroupDefinitions: [{ id: 'share', name: 'Share', icon: 'share', nested: true }],
      },
    });

    const panelElement = await openMenu();
    const groupElements = panelElement.querySelectorAll('.lx-dropdown-menu-group');
    const buttonIds = [...panelElement.querySelectorAll('button')].map((b) =>
      b.id.replace(/^.*-action-/, '')
    );

    expect(groupElements.length).toBe(2);
    expect(buttonIds).not.toContain('share');
    expect(buttonIds).toEqual(expect.arrayContaining(['save', 'shareEmail', 'shareLink']));
  });

  test('does not turn an action with nestedGroupId into a group trigger', async () => {
    wrapper = mountComponent({
      props: {
        actionDefinitions: [
          { id: 'save', name: 'Save', icon: 'save' },
          { id: 'share', name: 'Share', icon: 'share', nestedGroupId: 'share' },
          { id: 'shareLink', name: 'Copy link', icon: 'link', groupId: 'share' },
        ],
      },
    });

    const panelElement = await openMenu();
    const buttonIds = [...panelElement.querySelectorAll('button')].map((b) =>
      b.id.replace(/^.*-action-/, '')
    );

    expect(buttonIds).toEqual(expect.arrayContaining(['save', 'share', 'shareLink']));
  });
});

test('groupId without a definition does not make a group', async () => {
  wrapper = mountComponent({
    props: {
      actionDefinitions: [
        { id: 'one', name: 'One', groupId: 'unknown' },
        { id: 'two', name: 'Two' },
        { id: 'three', name: 'Three', groupId: 'known' },
        { id: 'four', name: 'Four', groupId: 'other' },
      ],
      actionGroupDefinitions: [{ id: 'known', name: 'Known' }],
    },
  });

  const panelElement = await openMenu();
  const groups = [...panelElement.querySelectorAll('.lx-dropdown-menu-group')].map((group) =>
    [...group.querySelectorAll('.lx-button-label')].map((label) => label.textContent.trim())
  );
  expect(groups).toEqual([['Three'], ['One', 'Two', 'Four']]);
});

describe('Group definitions', () => {
  const groupIds = ['group1', 'group2'];

  const actionDefinitions = [
    {
      id: 'action1',
      name: 'Action 1',
      groupId: groupIds[0],
    },
    {
      id: 'action2',
      name: 'Action 2',
      groupId: groupIds[0],
    },
    {
      id: 'action3',
      name: 'Action 3',
      groupId: groupIds[1],
    },
  ];

  test('renders tags in groups', async () => {
    const actionGroupDefinitions = [
      {
        id: groupIds[0],
        kind: 'tags',
      },
      {
        id: groupIds[1],
        kind: 'tags',
      },
    ];

    wrapper = mountComponent({ props: { actionDefinitions, actionGroupDefinitions } });

    const panelElement = await openMenu();
    const groups = panelElement.querySelectorAll('.lx-dropdown-menu-tag-wrapper');

    expect(groups.length).toBe(actionGroupDefinitions.length);

    const action1 = groups[0].querySelector(`[id*="${actionDefinitions[0].id}"]`);
    const action2 = groups[0].querySelector(`[id*="${actionDefinitions[1].id}"]`);
    const action3 = groups[1].querySelector(`[id*="${actionDefinitions[2].id}"]`);

    expect(action1.querySelector('.lx-dropdown-menu-tag-label').textContent).toBe(
      actionDefinitions[0].name
    );
    expect(action2.querySelector('.lx-dropdown-menu-tag-label').textContent).toBe(
      actionDefinitions[1].name
    );
    expect(action3.querySelector('.lx-dropdown-menu-tag-label').textContent).toBe(
      actionDefinitions[2].name
    );

    // standalone=false is wired through: every tag is its own tab stop, not just the selected one
    expect(action1.getAttribute('tabindex')).toBe('0');
    expect(action2.getAttribute('tabindex')).toBe('0');
    expect(action3.getAttribute('tabindex')).toBe('0');
  });

  test('renders groups with labels', async () => {
    const actionGroupDefinitions = [
      {
        id: groupIds[0],
        label: 'Label 1',
      },
      {
        id: groupIds[1],
        label: 'Label 2',
      },
    ];

    wrapper = mountComponent({ props: { actionDefinitions, actionGroupDefinitions } });

    const panelElement = await openMenu();
    const groups = panelElement.querySelectorAll('.lx-dropdown-menu-group');

    expect(groups.length).toBe(actionGroupDefinitions.length);
    expect(groups[0].querySelector(`[id*="${actionGroupDefinitions[0].id}"]`).textContent).toBe(
      actionGroupDefinitions[0].label
    );
    expect(groups[1].querySelector(`[id*="${actionGroupDefinitions[1].id}"]`).textContent).toBe(
      actionGroupDefinitions[1].label
    );

    const action1 = groups[0].querySelector(`[id*="${actionDefinitions[0].id}"]`);
    const action2 = groups[0].querySelector(`[id*="${actionDefinitions[1].id}"]`);
    const action3 = groups[1].querySelector(`[id*="${actionDefinitions[2].id}"]`);

    expect(action1.querySelector('.lx-button-label').textContent).toBe(actionDefinitions[0].name);
    expect(action2.querySelector('.lx-button-label').textContent).toBe(actionDefinitions[1].name);
    expect(action3.querySelector('.lx-button-label').textContent).toBe(actionDefinitions[2].name);
  });
});

describe('Slots', () => {
  describe('Default slot', () => {
    test('renders toggler correctly', () => {
      const { actionDefinitions } = createActionDefinitions();

      const toggler = {
        id: 'togglerButton',
        name: 'Open menu',
      };

      wrapper = mountComponent({
        props: { actionDefinitions },
        slots: { default: h(LxButton, { id: toggler.id, label: toggler.name }) },
      });

      const togglerButtonElement = wrapper.find(`#${toggler.id}`);

      expect(togglerButtonElement.exists()).toBe(true);
      expect(togglerButtonElement.attributes('id')).toBe(toggler.id);
      expect(togglerButtonElement.attributes('aria-label')).toContain(toggler.name);
      expect(togglerButtonElement.find('.lx-button-label').text()).toBe(toggler.name);
    });

    test('does not render main button', async () => {
      const { mainButton, actionDefinitions } = createActionDefinitions();

      const toggler = {
        id: 'togglerButton',
        name: 'Open menu',
      };

      wrapper = mountComponent({
        props: { actionDefinitions },
        slots: { default: h(LxButton, { id: toggler.id, label: toggler.name }) },
      });

      const panelElement = await openMenu();

      expect(panelElement.querySelector(`#${mainButton.id}`)).toBeNull();
    });
  });
});

describe('requiresConfirmation', () => {
  beforeEach(() => {
    const el = document.createElement('div');
    el.id = 'modals';
    document.body.appendChild(el);
  });

  test('closes the menu and emits actionClick only after confirmation', async () => {
    wrapper = mountComponent({
      props: {
        id: 'menu',
        actionDefinitions: [
          { id: 'delete', name: 'Dzēst', destructive: true, requiresConfirmation: true },
        ],
      },
    });
    wrapper.vm.openMenu();
    await nextTick();

    document.querySelector('[id$="-action-delete"]').click();
    await nextTick();
    await nextTick();

    expect(wrapper.emitted('actionClick')).toBeUndefined();
    expect(document.querySelector('.lx-dropdown-panel-wrapper')).toBeNull();
    expect(document.querySelector('#menu-confirm-dialog-label').textContent).toBe(
      'Vai tiešām gribat dzēst?'
    );

    document.querySelector('#menu-confirm-dialog-action-primary').click();
    await nextTick();

    expect(wrapper.emitted('actionClick')).toEqual([['delete', { value: undefined }]]);
    expect(document.querySelector('#menu-confirm-dialog')).toBeNull();
  });

  test('does not emit actionClick when declined', async () => {
    wrapper = mountComponent({
      props: {
        id: 'menu',
        actionDefinitions: [{ id: 'delete', name: 'Dzēst', requiresConfirmation: true }],
      },
    });
    wrapper.vm.openMenu();
    await nextTick();

    document.querySelector('[id$="-action-delete"]').click();
    await nextTick();
    await nextTick();
    document.querySelector('#menu-confirm-dialog-action-secondary').click();
    await nextTick();

    expect(wrapper.emitted('actionClick')).toBeUndefined();
    expect(document.querySelector('#menu-confirm-dialog')).toBeNull();
  });
});
