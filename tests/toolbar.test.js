/* eslint-disable no-restricted-imports */
import { describe, test, expect, afterEach, beforeEach, vi } from 'vitest';
import { mount, RouterLinkStub, flushPromises } from '@vue/test-utils';
import LxToolbar from '@/components/Toolbar.vue';
import {
  actionDefinitionsCommon,
  checkActionDefinitionsButtonsSingle,
  checkActionDefinitionsButtonsMultiple,
} from './helpers/actionDefinitionsHelpers';

let wrapper;

async function mountComponent({ props = {}, slots = {} } = {}) {
  expect(LxToolbar).toBeTruthy();

  const mounted = mount(LxToolbar, {
    props,
    slots,
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });

  await flushPromises();

  return mounted;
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

test('LxToolbar component mounts successfully', async () => {
  wrapper = await mountComponent();

  expect(wrapper.exists()).toBe(true);
});

describe('Action definitions', () => {
  test('no actions', async () => {
    wrapper = await mountComponent();

    expect(wrapper.classes()).toContain('lx-toolbar-empty');
    expect(wrapper.findAll('.action-definitions-group')).toHaveLength(0);
  });

  describe('Single action variations in default (right) area', () => {
    checkActionDefinitionsButtonsSingle(
      mountComponent,
      (w) => {
        wrapper = w;
      },
      '.right-area .action-definitions-group .lx-button'
    );
  });

  describe('Single action variations in left area (using defaultArea prop)', () => {
    checkActionDefinitionsButtonsSingle(
      mountComponent,
      (w) => {
        wrapper = w;
      },
      '.left-area .action-definitions-group .lx-button',
      { props: { defaultArea: 'left' } }
    );
  });

  test('many actions in default (right) area', async () => {
    wrapper = await mountComponent({ props: { actionDefinitions: actionDefinitionsCommon } });

    const buttonElements = wrapper.findAll('.right-area .action-definitions-group .lx-button');

    checkActionDefinitionsButtonsMultiple(buttonElements, { wrapper, areIconOnly: true });
  });

  test('many actions in left area (using defaultArea prop)', async () => {
    wrapper = await mountComponent({
      props: { actionDefinitions: actionDefinitionsCommon, defaultArea: 'left' },
    });

    const buttonElements = wrapper.findAll('.left-area .action-definitions-group .lx-button');

    checkActionDefinitionsButtonsMultiple(buttonElements, { wrapper, areIconOnly: true });
  });

  test('many actions in left area (using area property for each action)', async () => {
    const actionDefinitions = actionDefinitionsCommon.map((action) => ({
      ...action,
      area: 'left',
    }));

    wrapper = await mountComponent({ props: { actionDefinitions } });

    const buttonElements = wrapper.findAll('.left-area .action-definitions-group .lx-button');

    checkActionDefinitionsButtonsMultiple(buttonElements, {
      wrapper,
      actionDefinitionsOverride: actionDefinitions,
      areIconOnly: true,
    });
  });

  describe('Nested actions', () => {
    test('renders one parent with two children', async () => {
      const parentGroupId = 'parentGroup';

      const parentGroup = {
        id: parentGroupId,
        name: 'Parent button',
        icon: 'menu',
        nested: true,
      };

      const childrenActions = [
        {
          id: 'child1',
          name: 'Child button 1',
          icon: 'ai',
          groupId: parentGroupId,
        },
        {
          id: 'child2',
          name: 'Child button 2',
          icon: 'ai',
          groupId: parentGroupId,
        },
      ];

      wrapper = await mountComponent({
        props: { actionDefinitions: childrenActions, actionGroupDefinitions: [parentGroup] },
      });

      const parents = wrapper.findAll('.right-area .action-definitions-group .lx-button');

      expect(parents.length).toBe(1);
      expect(parents[0].attributes('id')).toContain(parentGroup.id);
      expect(parents[0].attributes('aria-label')).toContain(parentGroup.name);

      await parents[0].trigger('click');

      const panel = document.body.querySelector('.lx-dropdown-panel-wrapper');
      const children = panel.querySelectorAll('.lx-button');

      expect(children.length).toBe(2);

      children.forEach((child, i) => {
        expect(child.getAttribute('id')).toContain(childrenActions[i].id);
        expect(child.getAttribute('aria-label')).toContain(childrenActions[i].name);
        expect(child.querySelector('.lx-button-label').textContent).toBe(childrenActions[i].name);
      });
    });

    test('renders two parents, each in separate group', async () => {
      const parentGroupIds = ['parentGroup1', 'parentGroup2'];
      const groupIds = ['group1', 'group2'];

      const parentGroups = [
        {
          id: parentGroupIds[0],
          name: 'Parent button 1',
          icon: 'menu',
          nested: true,
          groupId: groupIds[0],
        },
        {
          id: parentGroupIds[1],
          name: 'Parent button 2',
          icon: 'menu',
          nested: true,
          groupId: groupIds[1],
        },
      ];

      const childrenActions = [
        {
          id: 'child1',
          name: 'Child button 1',
          icon: 'ai',
          groupId: parentGroupIds[0],
        },
        {
          id: 'child2',
          name: 'Child button 2',
          icon: 'ai',
          groupId: parentGroupIds[1],
        },
      ];

      wrapper = await mountComponent({
        props: { actionDefinitions: childrenActions, actionGroupDefinitions: parentGroups },
      });

      const parents = wrapper.findAll('.right-area .action-definitions-group .lx-button');

      expect(parents.length).toBe(2);

      parents.forEach((parent, i) => {
        expect(parent.attributes('id')).toContain(parentGroups[i].id);
        expect(parent.attributes('aria-label')).toContain(parentGroups[i].name);
      });
    });
  });

  describe("kind: 'toggle'", () => {
    test('renders toggle as action', async () => {
      const action = {
        id: 'testToggle',
        name: 'Test toggle',
        kind: 'toggle',
      };

      wrapper = await mountComponent({ props: { actionDefinitions: [action] } });

      const toggle = wrapper.find('.right-area .action-definitions-group .lx-toggle');

      expect(toggle.exists()).toBe(true);
      expect(toggle.attributes('id')).toContain(action.id);
      expect(toggle.attributes('aria-label')).toContain(action.name);
    });

    test('renders toggle as nested action', async () => {
      const parentGroupId = 'parentGroup';

      const parentGroup = {
        id: parentGroupId,
        name: 'Parent button',
        icon: 'menu',
        nested: true,
      };

      const childAction = {
        id: 'testToggle',
        name: 'Test toggle',
        kind: 'toggle',
        groupId: parentGroupId,
      };

      wrapper = await mountComponent({
        props: { actionDefinitions: [childAction], actionGroupDefinitions: [parentGroup] },
      });

      const parent = wrapper.find('.right-area .action-definitions-group .lx-button');

      expect(parent.exists()).toBe(true);
      expect(parent.attributes('id')).toContain(parentGroup.id);
      expect(parent.attributes('aria-label')).toContain(parentGroup.name);

      await parent.trigger('click');

      const panel = document.body.querySelector('.lx-dropdown-panel-wrapper');
      const child = panel.querySelector('.lx-dropdown-menu-toggle-wrapper');
      const label = child.querySelector('.lx-dropdown-toggle-label');
      const toggle = child.querySelector('.lx-toggle');

      expect(label.getAttribute('id')).toContain(childAction.id);
      expect(label.textContent).toBe(childAction.name);
      expect(toggle.getAttribute('id')).toContain(childAction.id);
      expect(toggle.getAttribute('aria-label')).toContain(childAction.name);
    });
  });

  describe("kind: 'slot'", () => {
    const slotAction = {
      id: 'testSlot',
      kind: 'slot',
    };

    const slotInnerId = 'test-slot';
    const slotInnerText = 'Test slot';
    const slotContents = `<div id="${slotInnerId}">${slotInnerText}</div>`;

    test('renders slot as action', async () => {
      wrapper = await mountComponent({
        props: { actionDefinitions: [slotAction] },
        slots: { [slotAction.id]: slotContents },
      });

      const slotElement = wrapper.find(`.lx-toolbar-action-slot[id$="${slotAction.id}"]`);

      expect(slotElement.exists()).toBe(true);
      expect(slotElement.attributes('id').endsWith(slotAction.id)).toBe(true);
      expect(slotElement.find(`#${slotInnerId}`).text()).toBe(slotInnerText);
    });

    test('renders slot as action between other actions', async () => {
      const actions = [
        {
          id: 'action1',
          name: 'Action 1',
          icon: 'ai',
        },
        slotAction,
        {
          id: 'action2',
          name: 'Action 2',
          icon: 'ai',
        },
      ];

      wrapper = await mountComponent({
        props: { actionDefinitions: actions },
        slots: { [slotAction.id]: slotContents },
      });

      const elements = wrapper
        .get('.action-definitions-group')
        .findAll(':scope > *:not(.lx-invisible)');

      expect(elements.length).toBe(actions.length);
      expect(elements[0].attributes('id')).toContain(actions[0].id);
      expect(elements[1].attributes('id')).toContain(slotAction.id);
      expect(elements[1].find(`#${slotInnerId}`).text()).toBe(slotInnerText);
      expect(elements[2].attributes('id')).toContain(actions[2].id);
    });
  });
});

describe('Layout state classes', () => {
  let rafSpy;
  let cafSpy;

  beforeEach(() => {
    rafSpy = vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 1;
    });
    cafSpy = vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {});
  });

  afterEach(() => {
    rafSpy.mockRestore();
    cafSpy.mockRestore();
  });

  test('adds lx-toolbar-has-default-area when default slot has content', async () => {
    wrapper = await mountComponent({
      slots: { default: '<button id="default-slot-button">Default</button>' },
    });
    await flushPromises();

    expect(wrapper.classes()).toContain('lx-toolbar-has-default-area');
  });

  test('does not add lx-toolbar-has-default-area without default slot content', async () => {
    wrapper = await mountComponent({ props: { actionDefinitions: actionDefinitionsCommon } });
    await flushPromises();

    expect(wrapper.classes()).not.toContain('lx-toolbar-has-default-area');
  });

  test('keeps lx-toolbar-has-default-area when root classes re-render', async () => {
    wrapper = await mountComponent({
      slots: { default: '<button id="default-slot-button">Default</button>' },
    });
    await flushPromises();

    expect(wrapper.classes()).toContain('lx-toolbar-has-default-area');

    // Changing a class binding makes Vue rewrite the root className (as happens with
    // lx-scrolled when a sticky toolbar starts scrolling)
    await wrapper.setProps({ noBorders: true });

    expect(wrapper.classes()).toContain('lx-toolbar-no-borders');
    expect(wrapper.classes()).toContain('lx-toolbar-has-default-area');

    await wrapper.setProps({ sticky: true });

    expect(wrapper.classes()).toContain('lx-component-toolbar-sticky');
    expect(wrapper.classes()).toContain('lx-toolbar-has-default-area');
  });

  test('keeps lx-toolbar-hidden-under-header when root classes re-render', async () => {
    const form = document.createElement('div');
    form.className = 'lx-form-grid-content';
    const header = document.createElement('div');
    header.className = 'lx-form-grid-header-sticky';
    const host = document.createElement('div');
    form.append(header, host);
    document.body.appendChild(form);

    const rectSpy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function getRect() {
        const isHeader = this === header;
        const top = isHeader ? 0 : 50;
        const bottom = isHeader ? 100 : 90;
        return { top, bottom, left: 0, right: 0, x: 0, y: top, width: 0, height: 0 };
      });

    try {
      wrapper = mount(LxToolbar, {
        props: { sticky: true, actionDefinitions: actionDefinitionsCommon },
        attachTo: host,
        global: { stubs: { RouterLink: RouterLinkStub } },
      });
      await flushPromises();

      expect(wrapper.classes()).toContain('lx-toolbar-hidden-under-header');

      await wrapper.setProps({ noBorders: true });

      expect(wrapper.classes()).toContain('lx-toolbar-no-borders');
      expect(wrapper.classes()).toContain('lx-toolbar-hidden-under-header');
    } finally {
      rectSpy.mockRestore();
    }
  });
});

describe('Action click payload', () => {
  test('emits the action id and a context object', async () => {
    wrapper = await mountComponent({
      props: {
        id: 'toolbar',
        actionDefinitions: [{ id: 'save', name: 'Save', icon: 'save', nonResponsive: true }],
      },
    });

    await wrapper.find('#toolbar-action-save').trigger('click');

    expect(wrapper.emitted('actionClick')[0]).toEqual(['save', { value: undefined }]);
  });
});

test('only defined groups split the actions', async () => {
  const actionDefinitions = [
    { id: 'one', name: 'One', icon: 'ai', groupId: 'first' },
    { id: 'two', name: 'Two', icon: 'ai', groupId: 'second' },
  ];
  const getGroups = () => wrapper.findAll('.right-area .action-definitions-group');

  wrapper = await mountComponent({ props: { actionDefinitions } });
  expect(getGroups().length).toBe(1);

  await wrapper.setProps({ actionGroupDefinitions: [{ id: 'first' }, { id: 'second' }] });
  await flushPromises();
  expect(getGroups().length).toBe(2);
});
