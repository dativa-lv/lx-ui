/* eslint-disable no-restricted-imports */
import { describe, test, expect, afterEach, beforeEach, vi } from 'vitest';
import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils';
import { h, nextTick, ref } from 'vue';
import LxDataGrid from '@/components/DataGrid.vue';
import LxForm from '@/components/forms/Form.vue';
import LxRow from '@/components/forms/Row.vue';
import * as devUtils from '@/utils/devUtils';
import {
  actionDefinitionsCommon,
  checkActionDefinitionsButtonsSingle,
  checkActionDefinitionsButtonsMultiple,
} from './helpers/actionDefinitionsHelpers';
import { checkLoadingAnnouncement } from './helpers/loadingAnnouncementHelpers';
import { getDuplicateIds } from './helpers/idHelpers';

const tanstackVirtual = vi.hoisted(() => ({
  useVirtualizer: undefined,
  useWindowVirtualizer: undefined,
}));

vi.mock('@tanstack/vue-virtual', () => ({
  useVirtualizer: (...args) => tanstackVirtual.useVirtualizer?.(...args),
  useWindowVirtualizer: (...args) => tanstackVirtual.useWindowVirtualizer?.(...args),
}));

let wrapper;

async function flushVirtualizationSetup() {
  const flushStep = () => Promise.resolve().then(() => nextTick());

  return Array.from({ length: 5 }).reduce(
    (promise) => promise.then(() => flushStep()),
    Promise.resolve()
  );
}

function mountComponent({ props = {}, attachTo } = {}) {
  expect(LxDataGrid).toBeTruthy();

  return mount(LxDataGrid, {
    props,
    attachTo,
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });
}

beforeEach(() => {
  const el = document.createElement('div');
  el.id = 'poppers';
  document.body.appendChild(el);
});

afterEach(() => {
  vi.restoreAllMocks();
  tanstackVirtual.useVirtualizer = undefined;
  tanstackVirtual.useWindowVirtualizer = undefined;
  document.body.innerHTML = '';
  if (wrapper) {
    wrapper.unmount();
  }
});

test('LxDataGrid component mounts successfully', () => {
  wrapper = mountComponent();

  expect(wrapper.exists()).toBe(true);
});

test('renders row categories with category classes and displayer', async () => {
  wrapper = mountComponent({
    props: {
      hasVirtualization: false,
      idAttribute: 'id',
      categoryAttribute: 'status',
      items: [
        { id: 'categorized-row', name: 'Categorized row', status: 'blue' },
        { id: 'uncategorized-row', name: 'Uncategorized row' },
      ],
    },
  });

  await nextTick();

  const [categorizedRow, uncategorizedRow] = wrapper.findAll('.lx-grid-content .lx-grid-row');

  expect(categorizedRow.classes()).toContain('lx-category-blue');
  expect(categorizedRow.find('.lx-category-displayer').exists()).toBe(true);
  expect(uncategorizedRow.classes()).not.toContain('lx-category-blue');
});

test('renders row categories in the responsive layout', async () => {
  const originalWidth = window.innerWidth;
  window.innerWidth = 800;
  window.dispatchEvent(new Event('resize'));

  try {
    wrapper = mountComponent({
      props: {
        hasVirtualization: false,
        idAttribute: 'id',
        categoryAttribute: 'status',
        columnDefinitions: [{ attributeName: 'name', kind: 'primary' }],
        items: [{ id: 'responsive-row', name: 'Responsive row', status: 'green' }],
      },
    });

    await nextTick();

    const row = wrapper.find('.lx-appendable-list .lx-data-block-wrapper');

    expect(row.classes()).toContain('lx-data-block-custom-header');
    expect(row.find('.lx-primary.lx-title').text()).toBe('Responsive row');

    const indications = row.find('.lx-indications');
    const badge = indications.find('.lx-data-grid-category-badge');

    expect(badge.classes()).toContain('lx-badge-empty');
    expect(badge.find('.lx-badge-text').text().trim()).toBe('');
    expect(indications.element.firstElementChild).toBe(badge.element);
    expect(row.find('.lx-indications svg').exists()).toBe(true);
    expect(row.find('.lx-category-displayer').exists()).toBe(false);
  } finally {
    window.innerWidth = originalWidth;
    window.dispatchEvent(new Event('resize'));
  }
});

test('passes the toggle value of a row action in the responsive layout', async () => {
  const originalWidth = window.innerWidth;
  window.innerWidth = 800;
  window.dispatchEvent(new Event('resize'));

  try {
    wrapper = mountComponent({
      props: {
        hasVirtualization: false,
        idAttribute: 'id',
        columnDefinitions: [{ attributeName: 'name', kind: 'primary' }],
        items: [{ id: 'r1', name: 'Row' }],
        actionDefinitions: [
          { id: 'favorite', name: 'Favorite', kind: 'toggle' },
          { id: 'refresh', name: 'Refresh' },
        ],
      },
      attachTo: document.body,
    });
    await nextTick();

    await wrapper.find('.lx-appendable-list .lx-dropdown-toggler').trigger('click');
    await nextTick();
    document.querySelector('.lx-dropdown-panel input').click();

    expect(wrapper.emitted('actionClick')).toStrictEqual([
      ['favorite', { value: true, itemId: 'r1' }],
    ]);
  } finally {
    window.innerWidth = originalWidth;
    window.dispatchEvent(new Event('resize'));
  }
});

describe('Scrollable performance', () => {
  const props = {
    idAttribute: 'id',
    items: [
      {
        id: 'testItem',
        name: 'Test item',
      },
    ],
    columnDefinitions: [
      {
        id: 'name',
        attributeName: 'name',
        name: 'Name',
      },
    ],
    scrollable: true,
    // These tests assert synchronous DOM and don't drive a real virtualizer
    // mock — opt out of virtualization so the grid renders rows immediately
    // (the F1 LCP guard otherwise correctly defers rendering until the
    // virtualizer initializes).
    hasVirtualization: false,
  };

  test('coalesces content scroll sync into one animation frame', async () => {
    const callbacks = [];
    const requestAnimationFrameSpy = vi
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        callbacks.push(callback);
        return callbacks.length;
      });
    vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {});

    wrapper = mountComponent({ props });

    const grid = wrapper.find('.lx-data-grid');
    const header = wrapper.find('.lx-grid-header-wrapper > .lx-grid-row');

    // Let the mount/virtualization setup (which schedules its own animation
    // frame to settle initial row heights) finish before measuring scroll sync.
    await flushVirtualizationSetup();

    callbacks.length = 0;
    requestAnimationFrameSpy.mockClear();

    grid.element.scrollLeft = 120;
    await grid.trigger('scroll');
    await grid.trigger('scroll');

    expect(requestAnimationFrameSpy).toHaveBeenCalledTimes(1);

    callbacks[0]();

    expect(header.element.scrollLeft).toBe(120);
  });

  test('does not write a stale header echo back onto the content during momentum', async () => {
    const callbacks = [];
    vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((callback) => {
      callbacks.push(callback);
      return callbacks.length;
    });
    vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {});

    wrapper = mountComponent({ props });

    const grid = wrapper.find('.lx-data-grid');
    const header = wrapper.find('.lx-grid-header-wrapper > .lx-grid-row');

    await flushVirtualizationSetup();
    callbacks.length = 0;

    // Body scrolls; the header mirrors it.
    grid.element.scrollLeft = 120;
    await grid.trigger('scroll');
    callbacks.shift()();
    expect(header.element.scrollLeft).toBe(120);

    // Momentum carries the body further before the header's mirrored scroll
    // event is processed. That echo (header still at 120) must NOT drag the body
    // back — this is the Safari jiggle.
    grid.element.scrollLeft = 200;
    await header.trigger('scroll');
    callbacks.shift()();
    expect(grid.element.scrollLeft).toBe(200);
  });

  test('still mirrors a genuine header scroll onto the content', async () => {
    const callbacks = [];
    vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((callback) => {
      callbacks.push(callback);
      return callbacks.length;
    });
    vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {});

    wrapper = mountComponent({ props });

    const grid = wrapper.find('.lx-data-grid');
    const header = wrapper.find('.lx-grid-header-wrapper > .lx-grid-row');

    await flushVirtualizationSetup();
    callbacks.length = 0;

    // A real header scroll (not an echo) still drives the content both ways.
    header.element.scrollLeft = 250;
    await header.trigger('scroll');
    callbacks.shift()();
    expect(grid.element.scrollLeft).toBe(250);
  });

  test('does not force a layout read on the grid own horizontal scroll', async () => {
    const callbacks = [];
    vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((callback) => {
      callbacks.push(callback);
      return callbacks.length;
    });
    vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {});

    wrapper = mountComponent({ props, attachTo: document.body });

    const grid = wrapper.find('.lx-data-grid');

    await flushVirtualizationSetup();

    const boundingRead = vi.spyOn(grid.element, 'getBoundingClientRect');
    const flush = () => callbacks.splice(0).forEach((cb) => cb());

    // Horizontal scroll of the grid itself must not trigger the vertical-shadow
    // bounding update — that getBoundingClientRect, interleaved with the scroll
    // sync, is wasted layout work every frame.
    flush();
    boundingRead.mockClear();
    grid.element.dispatchEvent(new Event('scroll'));
    flush();
    expect(boundingRead).not.toHaveBeenCalled();

    // A page/ancestor scroll still refreshes the bounding for the top shadow.
    document.dispatchEvent(new Event('scroll'));
    flush();
    expect(boundingRead).toHaveBeenCalled();
  });

  test('renders rows without transition wrappers', async () => {
    wrapper = mountComponent({ props });

    await flushVirtualizationSetup();

    const row = wrapper.find('.lx-grid-content .lx-grid-row');

    expect(row.exists()).toBe(true);
  });
});

describe('Action definitions', () => {
  const props = {
    items: [
      {
        id: 'testItem',
        name: 'Test item',
      },
    ],
    actionDefinitions: [],
    // Sync DOM assertions; no real virtualizer mock — opt out of virtualization
    // so rows render immediately. The F1 LCP guard otherwise (correctly) defers.
    hasVirtualization: false,
  };

  test('no actions', () => {
    wrapper = mountComponent({ props });

    expect(wrapper.find('.lx-cell-action').exists()).toBe(false);
  });

  describe('Single action variations', () => {
    checkActionDefinitionsButtonsSingle(
      mountComponent,
      (w) => {
        wrapper = w;
      },
      '.lx-cell-action > .lx-toolbar > .lx-button',
      { props }
    );
  });

  test('renders two actions as buttons', async () => {
    const actions = [
      {
        id: 'actionOne',
        name: 'Action one',
        icon: 'ai',
      },
      {
        id: 'actionTwo',
        name: 'Action two',
        icon: 'ai',
      },
    ];

    wrapper = mountComponent({ props: { ...props, actionDefinitions: actions } });

    await flushVirtualizationSetup();

    const buttons = wrapper.findAll('.lx-cell-action > .lx-toolbar > .lx-button');

    expect(buttons.length).toBe(actions.length);

    buttons.forEach((button, i) => {
      expect(button.attributes('id')).toContain(actions[i].id);
      expect(button.attributes('aria-label')).toContain(actions[i].name);
    });
  });

  test('renders three actions: first as button, rest in dropdown', async () => {
    const actions = [
      {
        id: 'actionOne',
        name: 'Action one',
        icon: 'ai',
      },
      {
        id: 'actionTwo',
        name: 'Action two',
        icon: 'ai',
      },
      {
        id: 'actionThree',
        name: 'Action three',
        icon: 'ai',
      },
    ];

    wrapper = mountComponent({ props: { ...props, actionDefinitions: actions } });

    await flushVirtualizationSetup();

    const buttons = wrapper.findAll('.lx-cell-action > .lx-toolbar > .lx-button');

    expect(buttons.length).toBe(1);
    expect(buttons[0].attributes('id')).toContain(actions[0].id);
    expect(buttons[0].attributes('aria-label')).toContain(actions[0].name);

    const togglers = wrapper.findAll('.lx-cell-action > .lx-toolbar .lx-dropdown-toggler');

    expect(togglers.length).toBe(1);

    await togglers[0].trigger('click');

    const panel = document.body.querySelector('.lx-dropdown-panel-wrapper');
    const panelButtons = panel.querySelectorAll('.lx-button');

    expect(panelButtons.length).toBe(2);
    expect(panelButtons[0].getAttribute('id')).toContain(actions[1].id);
    expect(panelButtons[0].getAttribute('aria-label')).toContain(actions[1].name);
    expect(panelButtons[1].getAttribute('id')).toContain(actions[2].id);
    expect(panelButtons[1].getAttribute('aria-label')).toContain(actions[2].name);
  });

  test('renders many actions: first as button, rest in dropdown', async () => {
    const actionDefinitions = actionDefinitionsCommon;

    wrapper = mountComponent({ props: { ...props, actionDefinitions } });

    await flushVirtualizationSetup();

    const togglerElement = wrapper.find('.lx-cell-action > .lx-toolbar .lx-dropdown-toggler');

    expect(togglerElement.exists()).toBe(true);

    await togglerElement.trigger('click');

    const panelElement = document.body.querySelector('.lx-dropdown-panel-wrapper');
    const buttonElements = panelElement.querySelectorAll('.lx-button');
    const panelActions = actionDefinitions.slice(1);

    checkActionDefinitionsButtonsMultiple(buttonElements, {
      wrapper,
      actionDefinitionsOverride: panelActions,
    });
  });
});

describe('Rows the virtualizer has unmounted', () => {
  const props = {
    id: 'grid',
    idAttribute: 'id',
    items: [
      { id: 'one', name: 'Item one', rating: 3 },
      { id: 'two', name: 'Item two', rating: 4 },
      { id: 'three', name: 'Item three', rating: 5 },
    ],
    columnDefinitions: [
      { id: 'name', attributeName: 'name', name: 'Name' },
      { id: 'rating', attributeName: 'rating', name: 'Rating', type: 'rating' },
    ],
    hasVirtualization: false,
  };

  test('keeps arrowing down the same column when the next row is not rendered', async () => {
    wrapper = mountComponent({ props, attachTo: document.body });

    await flushVirtualizationSetup();

    const rows = wrapper.findAll('.lx-grid-content .lx-grid-row');
    const secondRowNameCell = rows[1].findAll('.lx-cell')[0];

    await rows[0].findAll('.lx-cell')[0].trigger('click');
    await nextTick();

    // Scrolled out of view, the virtualizer drops the row while its cells stay
    // registered. A text cell leaves a detached div behind; a rating cell leaves a
    // component instance, which no element check can tell apart from a live one.
    rows[1].element.remove();

    await wrapper.find('.lx-data-grid').trigger('keydown', { key: 'ArrowDown' });
    await nextTick();

    expect(secondRowNameCell.attributes('tabindex')).toBe('0');
  });
});

describe('Action button keyboard focus', () => {
  const props = {
    id: 'grid',
    idAttribute: 'id',
    items: [
      { id: 'one', name: 'Item one', canEdit: true },
      { id: 'two', name: 'Item two', canEdit: false },
      { id: 'three', name: 'Item three', canEdit: false },
    ],
    columnDefinitions: [{ id: 'name', attributeName: 'name', name: 'Name' }],
    actionDefinitions: [
      { id: 'open', name: 'Open', icon: 'open' },
      { id: 'edit', name: 'Edit', icon: 'edit', enableByAttribute: 'canEdit' },
    ],
    hasVirtualization: false,
  };

  async function arrowDown() {
    await wrapper.find('.lx-data-grid').trigger('keydown', { key: 'ArrowDown' });
    await nextTick();
  }

  test('arrowing down a row with a disabled action focuses its enabled action', async () => {
    wrapper = mountComponent({ props, attachTo: document.body });

    await flushVirtualizationSetup();

    await wrapper.find('#grid-one-action-open').trigger('click');
    await nextTick();

    expect(document.activeElement.id).toBe('grid-one-action-open');

    // Rows two and three have a disabled "edit" — the roving tabindex must not
    // land on a button that can never take focus, or focus silently stays behind
    // and the next Tab leaves the grid entirely.
    await arrowDown();

    expect(document.activeElement.id).toBe('grid-two-action-open');

    await arrowDown();

    expect(document.activeElement.id).toBe('grid-three-action-open');
    expect(wrapper.find('#grid-three-action-open').attributes('tabindex')).toBe('0');
    expect(wrapper.find('#grid-three-action-edit').attributes('tabindex')).toBe('-1');
  });

  test('arrowing sideways reaches both action buttons of a row', async () => {
    wrapper = mountComponent({ props, attachTo: document.body });

    await flushVirtualizationSetup();

    await wrapper.find('#grid-one-action-open').trigger('click');
    await nextTick();

    await wrapper.find('.lx-data-grid').trigger('keydown', { key: 'ArrowRight' });
    await nextTick();

    expect(document.activeElement.id).toBe('grid-one-action-edit');

    await wrapper.find('.lx-data-grid').trigger('keydown', { key: 'ArrowLeft' });
    await nextTick();

    expect(document.activeElement.id).toBe('grid-one-action-open');
  });

  test('clicking the second action button keeps focus on the clicked button', async () => {
    wrapper = mountComponent({ props, attachTo: document.body });

    await flushVirtualizationSetup();

    await wrapper.find('#grid-one-action-edit').trigger('click');
    await nextTick();

    expect(document.activeElement.id).toBe('grid-one-action-edit');
  });
});

describe('Selecting column keyboard entry', () => {
  const props = {
    id: 'grid',
    idAttribute: 'id',
    items: [
      { id: 'one', name: 'Item one' },
      { id: 'two', name: 'Item two' },
    ],
    columnDefinitions: [{ id: 'name', attributeName: 'name', name: 'Name' }],
    hasSelecting: true,
    hasSorting: true,
    hasVirtualization: false,
  };

  test('keeps a tab stop when the selecting column owns cell (0, 0)', async () => {
    wrapper = mountComponent({ props, attachTo: document.body });

    await flushVirtualizationSetup();

    // The selecting column pushes an empty placeholder into the header's first
    // cell, where the roving tab stop starts — it has to move to a real cell.
    const stops = wrapper.findAll('.lx-grid-table [tabindex="0"]');

    expect(stops.length).toBe(1);
    expect(stops[0].classes()).toContain('lx-cell-header-sort-button');
  });

  test('keeps a tab stop when selecting is turned on after mount', async () => {
    wrapper = mountComponent({ props: { ...props, hasSelecting: false }, attachTo: document.body });

    await flushVirtualizationSetup();

    await wrapper.setProps({ hasSelecting: true });
    await flushVirtualizationSetup();

    // Cells register by coordinate, so the column the selecting checkbox pushes
    // aside must not leave the tab stop behind on a stale coordinate.
    expect(wrapper.findAll('.lx-grid-table [tabindex="0"]').length).toBe(1);

    await wrapper.setProps({ hasSelecting: false });
    await flushVirtualizationSetup();

    expect(wrapper.findAll('.lx-grid-table [tabindex="0"]').length).toBe(1);
  });

  test('carries the tab stop across with the column it was on', async () => {
    wrapper = mountComponent({
      props: {
        ...props,
        hasSelecting: false,
        columnDefinitions: [
          { id: 'name', attributeName: 'name', name: 'Name' },
          { id: 'surname', attributeName: 'surname', name: 'Surname' },
        ],
        items: [
          { id: 'one', name: 'Item one', surname: 'Surname one' },
          { id: 'two', name: 'Item two', surname: 'Surname two' },
        ],
      },
      attachTo: document.body,
    });

    await flushVirtualizationSetup();

    await wrapper.find('.lx-data-grid').trigger('keydown', { key: 'ArrowDown' });
    await wrapper.find('.lx-data-grid').trigger('keydown', { key: 'ArrowRight' });
    await nextTick();

    await wrapper.setProps({ hasSelecting: true });
    await flushVirtualizationSetup();

    const stops = wrapper.findAll('.lx-grid-table [tabindex="0"]');

    expect(stops.length).toBe(1);
    expect(stops[0].text()).toBe('Surname one');
  });

  test('arrows from the entry point into the row checkbox', async () => {
    wrapper = mountComponent({ props, attachTo: document.body });

    await flushVirtualizationSetup();

    await wrapper.find('.lx-data-grid').trigger('keydown', { key: 'ArrowDown' });
    await nextTick();
    await wrapper.find('.lx-data-grid').trigger('keydown', { key: 'ArrowLeft' });
    await nextTick();

    expect(wrapper.find('#select-grid-one').attributes('tabindex')).toBe('0');
  });
});

describe('Action column header', () => {
  const props = {
    id: 'grid',
    idAttribute: 'id',
    items: [{ id: 'one', name: 'Item one' }],
    columnDefinitions: [{ id: 'name', attributeName: 'name', name: 'Name' }],
    actionDefinitions: [{ id: 'open', name: 'Open', icon: 'open' }],
    hasSorting: true,
    hasVirtualization: false,
  };

  test('space on a header cell does not scroll the page', async () => {
    wrapper = mountComponent({ props, attachTo: document.body });

    await flushVirtualizationSetup();

    const headerCell = wrapper.find('.lx-grid-header-wrapper .lx-cell-header');
    const keydown = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });

    headerCell.element.dispatchEvent(keydown);

    // The cell is a plain focusable div, so an unprevented space press scrolls.
    expect(keydown.defaultPrevented).toBe(true);
  });

  test('is not a keyboard stop — it has no content to read', async () => {
    wrapper = mountComponent({ props, attachTo: document.body });

    await flushVirtualizationSetup();

    const actionHeader = wrapper.find('.lx-grid-header-wrapper .lx-cell-header.lx-cell-action');

    expect(actionHeader.exists()).toBe(true);
    expect(actionHeader.attributes('tabindex')).toBeUndefined();
    // No tooltip either — there is nothing under the pointer to describe.
    expect(actionHeader.attributes('data-lx-tooltip')).toBeUndefined();

    // Arrowing past the last sortable column must not land on the empty placeholder.
    await wrapper.find('.lx-grid-header-wrapper .lx-cell-header').trigger('click');
    await nextTick();
    await wrapper.find('.lx-grid-header-wrapper').trigger('keydown', { key: 'ArrowRight' });
    await nextTick();

    expect(document.activeElement).not.toBe(actionHeader.element);
    expect(document.activeElement.textContent).toContain('Name');
  });
});

describe('Grid template columns', () => {
  const props = {
    id: 'grid',
    idAttribute: 'id',
    items: [{ id: 'one', name: 'Item one', surname: 'Surname one' }],
    columnDefinitions: [
      { id: 'name', attributeName: 'name', name: 'Name' },
      { id: 'surname', attributeName: 'surname', name: 'Surname' },
    ],
    hasSelecting: true,
    hasVirtualization: false,
  };

  function mountWithActionVars(actionDefinitions) {
    const lx = document.createElement('div');
    lx.className = 'lx';
    lx.style.setProperty('--data-grid-action-width', '2rem');
    lx.style.setProperty('--data-grid-action-set-padding', '0 0.5rem');
    lx.style.setProperty('--data-grid-action-gap', '0.5rem');
    document.body.appendChild(lx);

    return mountComponent({ props: { ...props, actionDefinitions }, attachTo: lx });
  }

  // Selecting and a single action share the same width, which used to drop the selecting column.
  test.each([
    ['one action', [{ id: 'open', name: 'Open', icon: 'open' }]],
    [
      'two actions',
      [
        { id: 'open', name: 'Open', icon: 'open' },
        { id: 'edit', name: 'Edit', icon: 'edit' },
      ],
    ],
  ])('has an entry for the selecting and action columns with %s', async (_, actionDefinitions) => {
    wrapper = mountWithActionVars(actionDefinitions);

    await flushVirtualizationSetup();

    const headerRow = wrapper.find('.lx-grid-header-wrapper .lx-grid-row');
    const template = headerRow.element.style.gridTemplateColumns.match(/minmax\([^)]*\)|\S+/g);

    expect(template).toHaveLength(headerRow.element.children.length);
    expect(template).toHaveLength(4);
    expect(template[0]).toMatch(/px$/);
    expect(template[3]).toMatch(/px$/);
  });
});

describe('Row action menu', () => {
  const props = {
    id: 'grid',
    idAttribute: 'id',
    items: [
      { id: 'one', name: 'Item one' },
      { id: 'two', name: 'Item two' },
    ],
    columnDefinitions: [{ id: 'name', attributeName: 'name', name: 'Name' }],
    actionDefinitions: [
      { id: 'open', name: 'Open', icon: 'open' },
      { id: 'edit', name: 'Edit', icon: 'edit' },
      { id: 'delete', name: 'Delete', icon: 'delete' },
    ],
    hasVirtualization: false,
  };

  function findPanel() {
    return document.body.querySelector('.lx-dropdown-panel-wrapper');
  }

  test('does not open while arrowing through rows', async () => {
    wrapper = mountComponent({ props, attachTo: document.body });

    await flushVirtualizationSetup();

    const menuCells = wrapper.findAll('.grid-actions-menu');
    const grid = wrapper.find('.lx-data-grid');

    await wrapper.find('#grid-one-action-open').trigger('click');
    await nextTick();

    // The menu opens on key release, and by then arrow navigation has already moved
    // focus onto the next row's menu cell — that release must not open it.
    await grid.trigger('keydown', { key: 'ArrowRight' });
    await nextTick();
    await menuCells[0].trigger('keyup', { key: 'ArrowRight' });

    await grid.trigger('keydown', { key: 'ArrowDown' });
    await nextTick();
    await menuCells[1].trigger('keyup', { key: 'ArrowDown' });

    expect(document.activeElement).toBe(menuCells[1].element);
    expect(findPanel()).toBeNull();
  });

  test('still opens on enter', async () => {
    wrapper = mountComponent({ props, attachTo: document.body });

    await flushVirtualizationSetup();

    const menuCell = wrapper.findAll('.grid-actions-menu')[0];

    await menuCell.trigger('keydown', { key: 'Enter' });
    await menuCell.trigger('keyup', { key: 'Enter' });

    expect(findPanel()).toBeTruthy();
  });
});

describe('Sticky header scroll offset', () => {
  const props = {
    id: 'grid',
    idAttribute: 'id',
    items: [
      { id: 'one', name: 'Item one' },
      { id: 'two', name: 'Item two' },
    ],
    columnDefinitions: [{ id: 'name', attributeName: 'name', name: 'Name', kind: 'clickable' }],
    hasVirtualization: false,
  };

  // jsdom has no hit testing, so the stub below has to be taken off by hand.
  afterEach(() => {
    delete document.elementsFromPoint;
  });

  // jsdom lays nothing out, so every rect is zero and every cell would look like it
  // sits exactly at the header's bottom edge. These stubs place the boxes the
  // occlusion check reads.
  function stubRect(element, top, height = 40) {
    Object.defineProperty(element, 'getBoundingClientRect', {
      value: () => ({ top, bottom: top + height, left: 0, right: 0, width: 0, height }),
      configurable: true,
    });
  }

  function stubStickyHeader({ stickyOffset, height }) {
    const headerWrapper = wrapper.find('.lx-grid-header-wrapper').element;

    Object.defineProperty(headerWrapper, 'offsetHeight', {
      value: height,
      configurable: true,
    });
    stubRect(headerWrapper, Number.parseFloat(stickyOffset), height);

    const realGetComputedStyle = globalThis.getComputedStyle.bind(globalThis);
    vi.spyOn(globalThis, 'getComputedStyle').mockImplementation((element, pseudoElement) => {
      const style = realGetComputedStyle(element, pseudoElement);
      if (element !== headerWrapper) return style;

      return new Proxy(style, {
        get(target, key) {
          if (key === 'top') return stickyOffset;
          const value = Reflect.get(target, key);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      });
    });
  }

  // The reserve exists only for the scroll it belongs to and is taken off again
  // afterwards, so it has to be read while the grid scrolls.
  function watchReserveWhileScrolling() {
    const reserve = { value: null };

    Element.prototype.scrollIntoView ??= () => {};
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function capture() {
      reserve.value = this.style.scrollMarginTop;
    });

    return reserve;
  }

  // Stand in for the shell header, which lives outside the grid.
  function stubPinnedBar(height) {
    const bar = document.createElement('div');
    document.body.appendChild(bar);
    stubRect(bar, 0, height);

    const realGetComputedStyle = globalThis.getComputedStyle.bind(globalThis);
    vi.spyOn(globalThis, 'getComputedStyle').mockImplementation((element, pseudoElement) =>
      element === bar ? { position: 'fixed' } : realGetComputedStyle(element, pseudoElement)
    );

    document.elementsFromPoint = (x, y) => (y <= height ? [bar] : []);
  }

  function placeBodyCells(top) {
    wrapper.findAll('.lx-grid-content .lx-cell').forEach((cell) => stubRect(cell.element, top));
  }

  async function focusFirstCellThenArrowDown() {
    await wrapper.findAll('.lx-grid-content .lx-cell')[0].trigger('click');
    await nextTick();
    await wrapper.find('.lx-data-grid').trigger('keydown', { key: 'ArrowDown' });
    await nextTick();

    // Guard the assertions below against a silently unfocused grid.
    expect(document.activeElement.textContent).toContain('Item two');
  }

  test('reserves the space the sticky header covers, so a cell is not scrolled under it', async () => {
    wrapper = mountComponent({ props, attachTo: document.body });

    await flushVirtualizationSetup();
    stubStickyHeader({ stickyOffset: '48px', height: 40 });
    placeBodyCells(20); // under the header, which reaches down to 88
    const reserve = watchReserveWhileScrolling();

    await focusFirstCellThenArrowDown();

    // Without the reserve the cell aligns with the top of the scrollport, which is
    // behind the sticky header — only its bottom edge stays readable.
    expect(reserve.value).toBe('88px');
    // Left behind, it would displace the scroll on a later tab into the grid.
    expect(document.activeElement.style.scrollMarginTop).toBe('');
  });

  test('reserves the same space for a cell that delegates to a component', async () => {
    wrapper = mountComponent({
      props: {
        ...props,
        columnDefinitions: [
          { id: 'rating', attributeName: 'rating', name: 'Rating', type: 'rating' },
        ],
        items: [
          { id: 'one', rating: 3 },
          { id: 'two', rating: 4 },
        ],
      },
      attachTo: document.body,
    });

    await flushVirtualizationSetup();
    stubStickyHeader({ stickyOffset: '48px', height: 40 });
    const reserve = watchReserveWhileScrolling();

    await wrapper.findAll('.lx-grid-content .lx-cell')[0].trigger('click');
    await nextTick();

    // A rating cell registers the component, not a node, so the element that ends up
    // under the header is only known once it has focus. Its unstubbed rect sits at 0,
    // which is behind the header.
    await wrapper.find('.lx-data-grid').trigger('keydown', { key: 'ArrowDown' });
    await nextTick();

    expect(reserve.value).toBe('88px');
    expect(document.activeElement.style.scrollMarginTop).toBe('');
  });

  test('reserves nothing for a cell the header does not cover', async () => {
    wrapper = mountComponent({ props, attachTo: document.body });

    await flushVirtualizationSetup();
    stubStickyHeader({ stickyOffset: '48px', height: 40 });
    placeBodyCells(200); // well clear of the header
    const reserve = watchReserveWhileScrolling();

    await focusFirstCellThenArrowDown();

    expect(reserve.value).toBe('');
  });

  test('reserves nothing while moving through the header itself', async () => {
    wrapper = mountComponent({
      props: {
        ...props,
        hasSorting: true,
        columnDefinitions: [
          { id: 'name', attributeName: 'name', name: 'Name' },
          { id: 'id', attributeName: 'id', name: 'Id' },
        ],
      },
      attachTo: document.body,
    });

    await flushVirtualizationSetup();
    stubStickyHeader({ stickyOffset: '48px', height: 40 });
    const reserve = watchReserveWhileScrolling();

    await wrapper.findAll('.lx-grid-header-row .lx-cell-header-sort-button')[0].trigger('click');
    await nextTick();
    await wrapper.find('.lx-grid-header-row').trigger('keydown', { key: 'ArrowRight' });
    await nextTick();

    // A header cell cannot hide behind the header it belongs to, so reserving the band
    // would only scroll the grid away under every arrow key.
    expect(reserve.value).toBe('');
  });

  function setScrollY(value) {
    Object.defineProperty(globalThis, 'scrollY', { value, configurable: true });
  }

  // The sort button puts the scroll back a frame after it takes focus.
  async function focusSortButtonAcrossFrame({ buttonTop, scrolledTo }) {
    const button = wrapper.findAll('.lx-grid-header-row .lx-cell-header-sort-button')[0];
    stubRect(button.element, buttonTop);

    const frames = [];
    vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((frame) => {
      frames.push(frame);
      return frames.length;
    });
    const scrollTo = vi.spyOn(globalThis, 'scrollTo').mockImplementation(() => {});
    setScrollY(120);

    await button.trigger('focus');

    setScrollY(scrolledTo);
    frames.forEach((frame) => frame());

    return scrollTo;
  }

  test('keeps the scroll that took a sort button out from under a pinned bar', async () => {
    wrapper = mountComponent({
      props: { ...props, stickyHeader: false, hasSorting: true },
      attachTo: document.body,
    });

    await flushVirtualizationSetup();
    stubPinnedBar(48);

    const scrollTo = await focusSortButtonAcrossFrame({ buttonTop: 20, scrolledTo: 60 });

    // Putting 120 back would hide the header row again.
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 60 }));
  });

  test('still puts the scroll back for a sort button nothing covers', async () => {
    wrapper = mountComponent({
      props: { ...props, stickyHeader: false, hasSorting: true },
      attachTo: document.body,
    });

    await flushVirtualizationSetup();
    stubPinnedBar(48);

    const scrollTo = await focusSortButtonAcrossFrame({ buttonTop: 200, scrolledTo: 60 });

    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 120 }));
  });

  test('reserves the space a pinned bar covers when the header does not stick', async () => {
    wrapper = mountComponent({ props: { ...props, stickyHeader: false }, attachTo: document.body });

    await flushVirtualizationSetup();
    stubPinnedBar(48);
    placeBodyCells(20); // under the bar, which reaches down to 48
    const reserve = watchReserveWhileScrolling();

    await focusFirstCellThenArrowDown();

    // Nothing measured this band before, so the cell landed behind the bar.
    expect(reserve.value).toBe('48px');
    expect(document.activeElement.style.scrollMarginTop).toBe('');
  });

  test('reserves nothing when no pinned bar covers the cell', async () => {
    wrapper = mountComponent({ props: { ...props, stickyHeader: false }, attachTo: document.body });

    await flushVirtualizationSetup();
    stubPinnedBar(48);
    placeBodyCells(200); // well clear of the bar
    const reserve = watchReserveWhileScrolling();

    await focusFirstCellThenArrowDown();

    expect(reserve.value).toBe('');
  });

  test('reserves nothing when the page hit test is unavailable', async () => {
    wrapper = mountComponent({ props: { ...props, stickyHeader: false }, attachTo: document.body });

    await flushVirtualizationSetup();
    placeBodyCells(20);
    const reserve = watchReserveWhileScrolling();

    await focusFirstCellThenArrowDown();

    expect(reserve.value).toBe('');
  });
});

describe('Badge definitions', () => {
  const props = {
    items: [
      {
        id: 'testItem',
        name: 'Test item',
      },
    ],
    showHeader: true,
  };
  const badgeDefinitions = [
    {
      id: 'actionOne',
      name: 'Action one',
      icon: 'bug',
    },
    {
      id: 'actionTwo',
      name: 'Action two',
      icon: 'flash',
    },
  ];

  test('renders two badges', () => {
    wrapper = mountComponent({ props: { ...props, badgeDefinitions } });
    const badges = wrapper.findAll('.lx-data-grid-wrapper .lx-grid-badge-wrapper > .lx-badge');

    expect(badges.length).toBe(badgeDefinitions.length);
  });

  test('badges when showHeader is false', () => {
    const propsOverride = { ...props, showHeader: false };

    wrapper = mountComponent({ props: { ...propsOverride, badgeDefinitions } });
    const badges = wrapper.findAll('.lx-data-grid-wrapper .lx-grid-badge-wrapper > .lx-badge');

    expect(badges.length).toBe(0);
  });

  test('badge labels', () => {
    wrapper = mountComponent({ props: { ...props, badgeDefinitions } });

    const badges = wrapper.findAll('.lx-data-grid-wrapper .lx-grid-badge-wrapper > .lx-badge');

    expect(badges.length).toBe(badgeDefinitions.length);
    expect(badges[0].find('.lx-badge-text').text()).toBe(badgeDefinitions[0].name);
    expect(badges[1].find('.lx-badge-text').text()).toBe(badgeDefinitions[1].name);
  });

  test('badge icons', () => {
    const badgeDef = [...badgeDefinitions];
    badgeDef[0].icon = null;

    wrapper = mountComponent({ props: { ...props, badgeDefinitions: badgeDef } });
    const badges = wrapper.findAll('.lx-data-grid-wrapper .lx-grid-badge-wrapper > .lx-badge');

    expect(badges.length).toBe(badgeDefinitions.length);
    expect(badges[0].find('desc').exists()).toBe(false);
    expect(badges[1].find('desc').text()).toBe('Piktogramma "Flash"');
  });
});

describe('Icon column', () => {
  const columnDefinitions = [
    { id: 'name', name: 'Name', attributeName: 'name' },
    { id: 'icon', name: 'Icon', attributeName: 'icon', type: 'badge' },
  ];

  function mountIcons(icon, row = {}) {
    wrapper = mountComponent({
      props: {
        id: 'grid',
        columnDefinitions,
        items: [{ id: 1, name: 'One', icon, ...row }],
        hasVirtualization: false,
      },
    });
    return wrapper.find('[id="grid-1-icon-badge"]');
  }

  test('renders an icon name as an icon-only badge', () => {
    const badge = mountIcons('flash');

    expect(badge.classes()).toContain('lx-grid-column-icon');
    expect(badge.classes()).toContain('lx-badge-icon-only');
    expect(badge.find('.lx-badge-icon').exists()).toBe(true);
    expect(badge.attributes('aria-label')).toBe('Icon');
  });

  test('keeps icon, iconSet, label and title of an icon object', () => {
    const badge = mountIcons({
      icon: 'flash',
      iconSet: 'cds',
      label: 'Label',
      title: 'Title',
    });

    expect(badge.find('.lx-badge-icon').exists()).toBe(true);
    expect(badge.find('.lx-badge-text').text()).toBe('Label');
    expect(badge.attributes('aria-label')).toBe('Title');
    // The info wrapper already shows the title, so the badge does not add its own tooltip
    expect(badge.attributes('data-lx-tooltip')).toBeUndefined();
  });

  test('adds the category of an icon object as a badge class', () => {
    const badge = mountIcons({ icon: 'flash', category: 'red' });

    expect(badge.classes()).toContain('lx-grid-column-icon');
    expect(badge.classes()).toContain('red');
  });

  test('does not add the row category as a badge class', () => {
    expect(mountIcons('flash', { category: 'blue' }).classes()).not.toContain('blue');
    expect(mountIcons({ icon: 'flash' }, { category: 'blue' }).classes()).not.toContain('blue');
  });

  test('uses the category of an icon object, not the row category', () => {
    const badge = mountIcons({ icon: 'flash', category: 'red' }, { category: 'blue' });

    expect(badge.classes()).toContain('red');
    expect(badge.classes()).not.toContain('blue');
  });

  test('shows the label of a label-only object as badge text', () => {
    const badge = mountIcons({ label: 'Label' });

    expect(badge.classes()).toContain('lx-badge-text-only');
    expect(badge.find('.lx-badge-text').text()).toBe('Label');
    expect(badge.find('.lx-badge-icon').exists()).toBe(false);
  });

  test('renders an empty value for an object without icon or label', () => {
    const badge = mountIcons({ title: 'Title' });

    expect(badge.exists()).toBe(false);
    expect(wrapper.find('.lx-data-grid .empty-icon-value').exists()).toBe(true);
  });
});

describe('Virtualization', () => {
  function createVirtualizerRef({
    rows,
    totalSize = 72,
    options,
    measure = () => {},
    measureElement = () => {},
  }) {
    return ref({
      getVirtualItems: () => rows,
      getTotalSize: () => totalSize,
      measure,
      measureElement,
      options,
      scrollToIndex: () => {},
    });
  }

  test('renders virtualized row subset when virtualization is enabled', async () => {
    const requestAnimationFrameSpy = vi
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        callback(0);
        return 1;
      });
    const cancelAnimationFrameSpy = vi
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation(() => {});

    const useWindowVirtualizerMock = vi.fn((options) =>
      createVirtualizerRef({
        rows: [{ index: 1, start: 72 }],
        totalSize: 300,
        options,
      })
    );

    tanstackVirtual.useWindowVirtualizer = useWindowVirtualizerMock;

    try {
      wrapper = mountComponent({
        props: {
          id: 'grid',
          hasVirtualization: true,
          idAttribute: 'id',
          items: [
            { id: 'row-1', name: 'Row 1' },
            { id: 'row-2', name: 'Row 2' },
            { id: 'row-3', name: 'Row 3' },
          ],
        },
      });

      await flushVirtualizationSetup();

      const renderedRows = wrapper.findAll('.lx-grid-content .lx-grid-row');
      expect(renderedRows.length).toBe(1);
      expect(renderedRows[0].attributes('id')).toBe('grid-row-row-2');

      const content = wrapper.find('.lx-grid-content');
      expect(content.attributes('class')).toContain('lx-grid-content-virtualized');
      expect(content.attributes('style')).toContain('height: 300px');

      expect(useWindowVirtualizerMock).toHaveBeenCalled();
    } finally {
      requestAnimationFrameSpy.mockRestore();
      cancelAnimationFrameSpy.mockRestore();
    }
  });

  test('pins the active roving tab-stop into the range when scrolled out of the window', async () => {
    const requestAnimationFrameSpy = vi
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        callback(0);
        return 1;
      });
    const cancelAnimationFrameSpy = vi
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation(() => {});

    // Resolve the actually-rendered indexes through the component's own
    // rangeExtractor so the pinning logic is exercised. The scroll window
    // (rows 40..46) deliberately excludes the default active cell (row 0).
    const useWindowVirtualizerMock = vi.fn((options) => {
      const indexes = options.rangeExtractor({
        startIndex: 40,
        endIndex: 46,
        overscan: 6,
        count: 50,
      });
      return createVirtualizerRef({
        rows: indexes.map((index) => ({ index, start: index * 72 })),
        totalSize: 3600,
        options,
      });
    });

    tanstackVirtual.useWindowVirtualizer = useWindowVirtualizerMock;

    try {
      wrapper = mountComponent({
        props: {
          id: 'grid',
          hasVirtualization: true,
          idAttribute: 'id',
          items: Array.from({ length: 50 }, (_, i) => ({
            id: `row-${i + 1}`,
            name: `Row ${i + 1}`,
          })),
        },
      });

      await flushVirtualizationSetup();

      // The active row (row 0) is far outside the scroll window but must still be
      // rendered so the grid keeps a tabindex="0" entry point for Tab/Shift+Tab.
      expect(wrapper.find('#grid-row-row-1').exists()).toBe(true);
      expect(wrapper.findAll('.lx-grid-content [tabindex="0"]').length).toBe(1);
    } finally {
      requestAnimationFrameSpy.mockRestore();
      cancelAnimationFrameSpy.mockRestore();
    }
  });

  test('delegates rendered virtual row measurement to the virtualizer', async () => {
    const makeRect = ({ top = 0, height = 0, width = 100 } = {}) => ({
      x: 0,
      y: top,
      top,
      left: 0,
      right: width,
      bottom: top + height,
      width,
      height,
      toJSON: () => ({}),
    });

    const getBoundingClientRectSpy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function mockGetBoundingClientRect() {
        if (this?.id === 'grid-row-row-1') {
          return makeRect({ height: 48 });
        }

        if (this?.id === 'grid-row-row-2') {
          return makeRect({ height: 80 });
        }

        if (this?.classList?.contains('lx-cell-header')) {
          return makeRect({ width: 120, height: 48 });
        }

        return makeRect();
      });

    const requestAnimationFrameSpy = vi
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        callback(0);
        return 1;
      });
    const cancelAnimationFrameSpy = vi
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation(() => {});

    const measureElementSpy = vi.fn();
    const useWindowVirtualizerMock = vi.fn((options) =>
      createVirtualizerRef({
        rows: [
          { index: 0, start: 0 },
          { index: 1, start: 72 },
        ],
        // 3 rows / 216px => 72px average, below the tall-row threshold.
        totalSize: 216,
        options,
        measureElement: measureElementSpy,
      })
    );

    tanstackVirtual.useWindowVirtualizer = useWindowVirtualizerMock;

    try {
      wrapper = mountComponent({
        props: {
          id: 'grid-measured-estimate',
          hasVirtualization: true,
          idAttribute: 'id',
          items: [
            { id: 'row-1', name: 'Row 1' },
            { id: 'row-2', name: 'Row 2' },
            { id: 'row-3', name: 'Row 3' },
          ],
        },
      });

      await flushVirtualizationSetup();

      const [options] = useWindowVirtualizerMock.mock.calls[0];
      expect(options.overscan).toBe(6);
      expect(options.estimateSize(0)).toBe(72);
      expect(options.estimateSize(1)).toBe(72);
      expect(measureElementSpy).toHaveBeenCalled();
      expect(measureElementSpy).toHaveBeenCalledWith(expect.any(HTMLElement));
    } finally {
      getBoundingClientRectSpy.mockRestore();
      requestAnimationFrameSpy.mockRestore();
      cancelAnimationFrameSpy.mockRestore();
    }
  });

  test('applies scroll margin when window virtualization starts below the viewport top', async () => {
    Object.defineProperty(globalThis, 'scrollY', {
      value: 0,
      writable: true,
      configurable: true,
    });

    const getBoundingClientRectSpy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function mockGetBoundingClientRect() {
        const top = this?.id === 'grid-scroll-margin' ? 100 : 0;

        return {
          x: 0,
          y: top,
          top,
          left: 0,
          right: 0,
          bottom: top,
          width: 0,
          height: 0,
          toJSON: () => ({}),
        };
      });

    const requestAnimationFrameSpy = vi
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        callback(0);
        return 1;
      });
    const cancelAnimationFrameSpy = vi
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation(() => {});

    const useWindowVirtualizerMock = vi.fn((options) =>
      createVirtualizerRef({
        rows: [{ index: 1, start: 120 }],
        totalSize: 300,
        options,
      })
    );

    tanstackVirtual.useWindowVirtualizer = useWindowVirtualizerMock;

    try {
      wrapper = mountComponent({
        props: {
          id: 'grid-scroll-margin',
          hasVirtualization: true,
          idAttribute: 'id',
          items: [
            { id: 'row-1', name: 'Row 1' },
            { id: 'row-2', name: 'Row 2' },
            { id: 'row-3', name: 'Row 3' },
          ],
        },
      });

      await flushVirtualizationSetup();

      const renderedRows = wrapper.findAll('.lx-grid-content .lx-grid-row');
      expect(renderedRows.length).toBe(1);
      expect(renderedRows[0].attributes('style')).toContain('transform: translateY(20px)');

      const [options] = useWindowVirtualizerMock.mock.calls[0];
      expect(options.scrollMargin).toBe(100);
    } finally {
      getBoundingClientRectSpy.mockRestore();
      requestAnimationFrameSpy.mockRestore();
      cancelAnimationFrameSpy.mockRestore();
    }
  });

  test('updates virtual offsets independently for multiple grids after position changes', async () => {
    const getTopByGridId = {
      'grid-a': 100,
      'grid-b': 300,
    };

    Object.defineProperty(globalThis, 'scrollY', {
      value: 0,
      writable: true,
      configurable: true,
    });

    const getBoundingClientRectSpy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function mockGetBoundingClientRect() {
        const elementId = this?.id;
        const top = getTopByGridId[elementId] ?? 0;

        return {
          x: 0,
          y: top,
          top,
          left: 0,
          right: 0,
          bottom: top,
          width: 0,
          height: 0,
          toJSON: () => ({}),
        };
      });

    const requestAnimationFrameSpy = vi
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        callback(0);
        return 1;
      });
    const cancelAnimationFrameSpy = vi
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation(() => {});

    const useWindowVirtualizerMock = vi.fn((options) =>
      createVirtualizerRef({
        rows: [{ index: 0, start: 120 }],
        totalSize: 300,
        options,
      })
    );

    tanstackVirtual.useWindowVirtualizer = useWindowVirtualizerMock;

    const items = Array.from({ length: 5 }, (_, index) => ({
      id: `row-${index}`,
      name: `Row ${index}`,
    }));

    let wrapperB;
    try {
      const wrapperA = mountComponent({
        props: {
          id: 'grid-a',
          hasVirtualization: true,
          idAttribute: 'id',
          items,
        },
      });
      wrapper = wrapperA;

      wrapperB = mountComponent({
        props: {
          id: 'grid-b',
          hasVirtualization: true,
          idAttribute: 'id',
          items,
        },
      });

      await flushVirtualizationSetup();

      const initialScrollMargins = useWindowVirtualizerMock.mock.calls
        .map(([options]) => options?.scrollMargin)
        .filter((value) => Number.isFinite(value));
      expect(initialScrollMargins).toContain(100);
      expect(initialScrollMargins).toContain(300);

      getTopByGridId['grid-a'] = 50;
      getTopByGridId['grid-b'] = 250;

      if (globalThis.dispatchEvent) {
        globalThis.dispatchEvent(new Event('resize'));
      }
      if (typeof window !== 'undefined' && window?.dispatchEvent) {
        window.dispatchEvent(new Event('resize'));
      }
      await flushVirtualizationSetup();

      const updatedScrollMargins = useWindowVirtualizerMock.mock.calls
        .map(([options]) => options?.scrollMargin)
        .filter((value) => Number.isFinite(value));
      expect(updatedScrollMargins).toContain(50);
      expect(updatedScrollMargins).toContain(250);
    } finally {
      wrapperB?.unmount();
      getBoundingClientRectSpy.mockRestore();
      requestAnimationFrameSpy.mockRestore();
      cancelAnimationFrameSpy.mockRestore();
    }
  });

  test('disables virtualization while the desktop grid is hidden and restores it when visible again', async () => {
    const requestAnimationFrameSpy = vi
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        callback(0);
        return 1;
      });
    const cancelAnimationFrameSpy = vi
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation(() => {});

    const useWindowVirtualizerMock = vi.fn((options) =>
      createVirtualizerRef({
        rows: [{ index: 0, start: 0 }],
        totalSize: 300,
        options,
      })
    );

    tanstackVirtual.useWindowVirtualizer = useWindowVirtualizerMock;

    try {
      wrapper = mountComponent({
        props: {
          id: 'grid-hidden-desktop',
          hasVirtualization: true,
          idAttribute: 'id',
          items: [
            { id: 'row-1', name: 'Row 1' },
            { id: 'row-2', name: 'Row 2' },
            { id: 'row-3', name: 'Row 3' },
          ],
        },
      });

      await flushVirtualizationSetup();

      const grid = wrapper.get('.lx-data-grid');
      expect(wrapper.get('.lx-grid-content').classes()).toContain('lx-grid-content-virtualized');

      grid.element.style.display = 'none';
      globalThis.dispatchEvent(new Event('resize'));
      await flushVirtualizationSetup();

      expect(wrapper.get('.lx-grid-content').classes()).not.toContain(
        'lx-grid-content-virtualized'
      );

      grid.element.style.display = '';
      globalThis.dispatchEvent(new Event('resize'));
      await flushVirtualizationSetup();

      expect(wrapper.get('.lx-grid-content').classes()).toContain('lx-grid-content-virtualized');
      expect(useWindowVirtualizerMock.mock.calls.length).toBeGreaterThanOrEqual(2);
    } finally {
      requestAnimationFrameSpy.mockRestore();
      cancelAnimationFrameSpy.mockRestore();
    }
  });

  test('uses element virtualizer when rendered inside modal', async () => {
    const requestAnimationFrameSpy = vi
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        callback(0);
        return 1;
      });
    const cancelAnimationFrameSpy = vi
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation(() => {});

    const useWindowVirtualizerMock = vi.fn((options) =>
      createVirtualizerRef({
        rows: [{ index: 0, start: 0 }],
        totalSize: 300,
        options,
      })
    );
    const useVirtualizerMock = vi.fn((options) =>
      createVirtualizerRef({
        rows: [{ index: 0, start: 0 }],
        totalSize: 300,
        options,
      })
    );
    tanstackVirtual.useWindowVirtualizer = useWindowVirtualizerMock;
    tanstackVirtual.useVirtualizer = useVirtualizerMock;

    const curtain = document.createElement('div');
    curtain.className = 'lx-curtain';
    const modal = document.createElement('div');
    modal.className = 'lx-modal';
    const modalMain = document.createElement('div');
    modalMain.className = 'lx-main';
    modalMain.style.overflowY = 'auto';
    modalMain.style.height = '300px';
    modal.appendChild(modalMain);
    curtain.appendChild(modal);
    document.body.appendChild(curtain);

    const items = Array.from({ length: 50 }, (_, index) => ({
      id: `row-${index}`,
      name: `Row ${index}`,
    }));

    try {
      wrapper = mountComponent({
        props: {
          id: 'grid-modal',
          hasVirtualization: true,
          idAttribute: 'id',
          items,
        },
        attachTo: modalMain,
      });

      await flushVirtualizationSetup();

      expect(useVirtualizerMock.mock.calls.length).toBeGreaterThan(0);
      expect(useWindowVirtualizerMock).toHaveBeenCalledTimes(0);
      expect(useVirtualizerMock.mock.calls.some(([options]) => options?.getScrollElement)).toBe(
        true
      );
    } finally {
      requestAnimationFrameSpy.mockRestore();
      cancelAnimationFrameSpy.mockRestore();
    }
  });

  test('uses element virtualizer for constrained overflow parents', async () => {
    const requestAnimationFrameSpy = vi
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        callback(0);
        return 1;
      });
    const cancelAnimationFrameSpy = vi
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation(() => {});

    const useWindowVirtualizerMock = vi.fn((options) =>
      createVirtualizerRef({
        rows: [{ index: 0, start: 0 }],
        totalSize: 300,
        options,
      })
    );
    const useVirtualizerMock = vi.fn((options) =>
      createVirtualizerRef({
        rows: [{ index: 0, start: 0 }],
        totalSize: 300,
        options,
      })
    );
    tanstackVirtual.useWindowVirtualizer = useWindowVirtualizerMock;
    tanstackVirtual.useVirtualizer = useVirtualizerMock;

    const constrainedParent = document.createElement('div');
    constrainedParent.style.overflowY = 'auto';
    constrainedParent.style.height = '300px';
    document.body.appendChild(constrainedParent);

    const items = Array.from({ length: 50 }, (_, index) => ({
      id: `row-${index}`,
      name: `Row ${index}`,
    }));

    try {
      wrapper = mountComponent({
        props: {
          id: 'grid-constrained-parent',
          hasVirtualization: true,
          idAttribute: 'id',
          items,
        },
        attachTo: constrainedParent,
      });

      await flushVirtualizationSetup();

      expect(useVirtualizerMock.mock.calls.length).toBeGreaterThan(0);
      expect(useWindowVirtualizerMock).toHaveBeenCalledTimes(0);
      expect(useVirtualizerMock.mock.calls.some(([options]) => options?.getScrollElement)).toBe(
        true
      );
    } finally {
      requestAnimationFrameSpy.mockRestore();
      cancelAnimationFrameSpy.mockRestore();
    }
  });

  test('does not auto-adjust scroll position when row measurements change', async () => {
    const requestAnimationFrameSpy = vi
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        callback(0);
        return 1;
      });
    const cancelAnimationFrameSpy = vi
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation(() => {});

    const useWindowVirtualizerMock = vi.fn((options) =>
      createVirtualizerRef({
        rows: [{ index: 0, start: 0 }],
        totalSize: 300,
        options,
      })
    );

    tanstackVirtual.useWindowVirtualizer = useWindowVirtualizerMock;

    try {
      wrapper = mountComponent({
        props: {
          id: 'grid',
          hasVirtualization: true,
          idAttribute: 'id',
          items: [
            { id: 'row-1', name: 'Row 1' },
            { id: 'row-2', name: 'Row 2' },
            { id: 'row-3', name: 'Row 3' },
          ],
        },
      });

      await flushVirtualizationSetup();

      const [options] = useWindowVirtualizerMock.mock.calls[0];
      expect(options.shouldAdjustScrollPositionOnItemSizeChange()).toBe(false);
      expect(
        options.shouldAdjustScrollPositionOnItemSizeChange(null, 12, {
          scrollDirection: 'backward',
        })
      ).toBe(false);
      expect(
        options.shouldAdjustScrollPositionOnItemSizeChange(null, 12, { scrollDirection: 'forward' })
      ).toBe(false);
      expect(
        options.shouldAdjustScrollPositionOnItemSizeChange(null, 12, { scrollDirection: null })
      ).toBe(false);
    } finally {
      requestAnimationFrameSpy.mockRestore();
      cancelAnimationFrameSpy.mockRestore();
    }
  });

  test('keeps window scroll margin stable when scroll updates only introduce subpixel jitter', async () => {
    Object.defineProperty(globalThis, 'scrollY', {
      value: 0,
      writable: true,
      configurable: true,
    });

    const getBoundingClientRectSpy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function mockGetBoundingClientRect() {
        if (this?.id === 'grid-scroll-jitter') {
          const top = globalThis.scrollY === 0 ? 100.2 : 49.6;
          return {
            x: 0,
            y: top,
            top,
            left: 0,
            right: 0,
            bottom: top,
            width: 0,
            height: 0,
            toJSON: () => ({}),
          };
        }

        return {
          x: 0,
          y: 0,
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          width: 0,
          height: 0,
          toJSON: () => ({}),
        };
      });

    const requestAnimationFrameSpy = vi
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        callback(0);
        return 1;
      });
    const cancelAnimationFrameSpy = vi
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation(() => {});

    const measureSpy = vi.fn();
    const useWindowVirtualizerMock = vi.fn((options) =>
      createVirtualizerRef({
        rows: [{ index: 0, start: 100 }],
        totalSize: 300,
        options,
        measure: measureSpy,
      })
    );

    tanstackVirtual.useWindowVirtualizer = useWindowVirtualizerMock;

    try {
      wrapper = mountComponent({
        props: {
          id: 'grid-scroll-jitter',
          hasVirtualization: true,
          idAttribute: 'id',
          items: [
            { id: 'row-1', name: 'Row 1' },
            { id: 'row-2', name: 'Row 2' },
            { id: 'row-3', name: 'Row 3' },
          ],
        },
      });

      await flushVirtualizationSetup();

      const [options] = useWindowVirtualizerMock.mock.calls[0];
      expect(options.scrollMargin).toBe(100);

      const initialMeasureCalls = measureSpy.mock.calls.length;
      globalThis.scrollY = 50;
      globalThis.dispatchEvent(new Event('scroll'));
      await flushVirtualizationSetup();

      expect(measureSpy.mock.calls.length).toBe(initialMeasureCalls);
      expect(wrapper.get('.lx-grid-content .lx-grid-row').attributes('style')).toContain(
        'transform: translateY(0px)'
      );
    } finally {
      getBoundingClientRectSpy.mockRestore();
      requestAnimationFrameSpy.mockRestore();
      cancelAnimationFrameSpy.mockRestore();
    }
  });

  test('does not remeasure virtualizer when wrapper style only changes CSS variables', async () => {
    const requestAnimationFrameSpy = vi
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        callback(0);
        return 1;
      });
    const cancelAnimationFrameSpy = vi
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation(() => {});

    const measureSpy = vi.fn();
    const useWindowVirtualizerMock = vi.fn((options) =>
      createVirtualizerRef({
        rows: [{ index: 0, start: 0 }],
        totalSize: 300,
        options,
        measure: measureSpy,
      })
    );

    tanstackVirtual.useWindowVirtualizer = useWindowVirtualizerMock;

    try {
      wrapper = mountComponent({
        props: {
          id: 'grid-style-only-mutation',
          hasVirtualization: true,
          idAttribute: 'id',
          items: [
            { id: 'row-1', name: 'Row 1' },
            { id: 'row-2', name: 'Row 2' },
            { id: 'row-3', name: 'Row 3' },
          ],
        },
      });

      await flushVirtualizationSetup();

      const initialMeasureCalls = measureSpy.mock.calls.length;
      const wrapperElement = wrapper.get('.lx-data-grid-wrapper').element;
      wrapperElement.style.setProperty('--grid-top-shadow-opacity', '0.75');

      await Promise.resolve();
      await nextTick();

      expect(measureSpy.mock.calls.length).toBe(initialMeasureCalls);
    } finally {
      requestAnimationFrameSpy.mockRestore();
      cancelAnimationFrameSpy.mockRestore();
    }
  });

  test('keeps window virtualizer for unconstrained overflow parents', async () => {
    const requestAnimationFrameSpy = vi
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        callback(0);
        return 1;
      });
    const cancelAnimationFrameSpy = vi
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation(() => {});

    const useWindowVirtualizerMock = vi.fn((options) =>
      createVirtualizerRef({
        rows: [{ index: 0, start: 0 }],
        totalSize: 300,
        options,
      })
    );
    const useVirtualizerMock = vi.fn((options) =>
      createVirtualizerRef({
        rows: [{ index: 0, start: 0 }],
        totalSize: 300,
        options,
      })
    );
    tanstackVirtual.useWindowVirtualizer = useWindowVirtualizerMock;
    tanstackVirtual.useVirtualizer = useVirtualizerMock;

    const overflowParent = document.createElement('div');
    overflowParent.style.overflowY = 'auto';
    document.body.appendChild(overflowParent);

    const items = Array.from({ length: 50 }, (_, index) => ({
      id: `row-${index}`,
      name: `Row ${index}`,
    }));

    try {
      wrapper = mountComponent({
        props: {
          id: 'grid-overflow-parent',
          hasVirtualization: true,
          idAttribute: 'id',
          items,
        },
        attachTo: overflowParent,
      });

      await flushVirtualizationSetup();

      expect(useWindowVirtualizerMock.mock.calls.length).toBeGreaterThan(0);
      expect(useVirtualizerMock).toHaveBeenCalledTimes(0);
    } finally {
      requestAnimationFrameSpy.mockRestore();
      cancelAnimationFrameSpy.mockRestore();
    }
  });

  test('renders all rows when virtualization is disabled', async () => {
    const useWindowVirtualizerMock = vi.fn();
    const useVirtualizerMock = vi.fn();
    tanstackVirtual.useWindowVirtualizer = useWindowVirtualizerMock;
    tanstackVirtual.useVirtualizer = useVirtualizerMock;

    wrapper = mountComponent({
      props: {
        hasVirtualization: false,
        idAttribute: 'id',
        items: [
          { id: 'row-1', name: 'Row 1' },
          { id: 'row-2', name: 'Row 2' },
          { id: 'row-3', name: 'Row 3' },
        ],
      },
    });

    await nextTick();

    const renderedRows = wrapper.findAll('.lx-grid-content .lx-grid-row');
    expect(renderedRows.length).toBe(3);
    expect(wrapper.find('.lx-grid-content').attributes('class')).not.toContain(
      'lx-grid-content-virtualized'
    );
    expect(useWindowVirtualizerMock).not.toHaveBeenCalled();
    expect(useVirtualizerMock).not.toHaveBeenCalled();
  });

  test('renders duplicate ids in virtualized mode and keeps duplicate warning', async () => {
    const requestAnimationFrameSpy = vi
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        callback(0);
        return 1;
      });
    const cancelAnimationFrameSpy = vi
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation(() => {});

    const useWindowVirtualizerMock = vi.fn((options) =>
      createVirtualizerRef({
        rows: [
          { index: 0, start: 0 },
          { index: 1, start: 72 },
        ],
        totalSize: 144,
        options,
      })
    );

    tanstackVirtual.useWindowVirtualizer = useWindowVirtualizerMock;
    const logErrorSpy = vi.spyOn(devUtils, 'logError').mockImplementation(() => {});

    try {
      wrapper = mountComponent({
        props: {
          id: 'grid',
          hasVirtualization: true,
          idAttribute: 'id',
          items: [
            { id: 'dup', name: 'Row A' },
            { id: 'dup', name: 'Row B' },
          ],
        },
      });

      await flushVirtualizationSetup();

      const renderedRows = wrapper.findAll('.lx-grid-content .lx-grid-row');
      expect(renderedRows.length).toBe(2);
      expect(logErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('Duplicate row IDs found in items'),
        undefined
      );
    } finally {
      requestAnimationFrameSpy.mockRestore();
      cancelAnimationFrameSpy.mockRestore();
      logErrorSpy.mockRestore();
    }
  });

  // `measure()` drops every cached row height, which re-positions rows and jumps a scrolled grid.
  test('does not re-measure when an items refresh returns the same rows', async () => {
    const requestAnimationFrameSpy = vi
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        callback(0);
        return 1;
      });
    const cancelAnimationFrameSpy = vi
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation(() => {});

    const measure = vi.fn();
    const buildItems = (count) =>
      Array.from({ length: count }, (_, i) => ({ id: `row-${i + 1}`, name: `Row ${i + 1}` }));

    tanstackVirtual.useWindowVirtualizer = vi.fn((options) =>
      createVirtualizerRef({
        rows: Array.from({ length: 7 }, (_, i) => ({ index: i, start: i * 72 })),
        totalSize: 3600,
        options,
        measure,
      })
    );

    try {
      wrapper = mountComponent({
        props: { hasVirtualization: true, idAttribute: 'id', items: buildItems(50) },
      });

      await flushVirtualizationSetup();
      measure.mockClear();

      // A fresh array with identical content — what a 30s auto-refresh produces.
      await wrapper.setProps({ items: buildItems(50) });
      await flushVirtualizationSetup();

      expect(measure).not.toHaveBeenCalled();

      await wrapper.setProps({ items: buildItems(49) });
      await flushVirtualizationSetup();

      expect(measure).toHaveBeenCalled();
    } finally {
      requestAnimationFrameSpy.mockRestore();
      cancelAnimationFrameSpy.mockRestore();
    }
  });
});

describe('Loading announcement', () => {
  checkLoadingAnnouncement(
    mountComponent,
    (w) => {
      wrapper = w;
    },
    { props: { hasVirtualization: false } }
  );
});

describe('Required LxRow', () => {
  test('row selection controls do not inherit aria-required', () => {
    wrapper = mount(LxForm, {
      slots: {
        default: h(
          LxRow,
          { label: 'Pick rows', required: true },
          {
            default: () =>
              h(LxDataGrid, {
                idAttribute: 'id',
                hasSelecting: true,
                selectionKind: 'multiple',
                hasVirtualization: false,
                items: [
                  { id: 'a', name: 'A' },
                  { id: 'b', name: 'B' },
                ],
                columnDefinitions: [{ id: 'name', attributeName: 'name', name: 'Name' }],
              }),
          }
        ),
      },
      global: { stubs: { RouterLink: RouterLinkStub } },
    });

    const boxes = wrapper.findAll('.lx-cell-selector input[type="checkbox"]');
    expect(boxes.length).toBe(2);
    expect(boxes.every((box) => box.attributes('aria-required') === undefined)).toBe(true);
  });
});

describe('Nested row actions', () => {
  const props = {
    id: 'grid',
    idAttribute: 'id',
    items: [
      { id: 'one', name: 'Item one', canShare: true },
      { id: 'two', name: 'Item two', canShare: false },
    ],
    columnDefinitions: [{ id: 'name', attributeName: 'name', name: 'Name' }],
    actionDefinitions: [{ id: 'shareLink', name: 'Copy link', icon: 'link', groupId: 'share' }],
    actionGroupDefinitions: [
      {
        id: 'share',
        name: 'Share',
        icon: 'share',
        nested: true,
        enableByAttribute: 'canShare',
      },
    ],
    hasVirtualization: false,
  };

  test('skips the trigger and renders its children with inherited state', async () => {
    wrapper = mountComponent({ props, attachTo: document.body });

    await flushVirtualizationSetup();

    expect(wrapper.find('#grid-one-action-share').exists()).toBe(false);
    expect(wrapper.find('#grid-one-action-shareLink').exists()).toBe(true);
    expect(wrapper.find('#grid-one-action-shareLink').attributes('disabled')).toBeUndefined();
    expect(wrapper.find('#grid-two-action-shareLink').attributes('disabled')).toBeDefined();
  });

  test('row action click emits the action id and the row id as itemId', async () => {
    wrapper = mountComponent({ props, attachTo: document.body });

    await flushVirtualizationSetup();

    await wrapper.find('#grid-one-action-shareLink').trigger('click');

    expect(wrapper.emitted('actionClick')[0]).toEqual(['shareLink', { itemId: 'one' }]);
  });
});

describe('DOM ids', () => {
  const originalWidth = window.innerWidth;

  afterEach(() => {
    window.innerWidth = originalWidth;
    window.dispatchEvent(new Event('resize'));
  });

  test.each([
    ['wide', 1400],
    ['narrow', 800],
  ])('are unique across two grids: %s', async (_, width) => {
    window.innerWidth = width;
    window.dispatchEvent(new Event('resize'));

    const grids = ['one', 'two'].map((id) =>
      mountComponent({
        attachTo: document.body,
        props: {
          id,
          label: 'Grid',
          showHeader: true,
          hasVirtualization: false,
          hasSelecting: true,
          selectionKind: 'multiple',
          badgeDefinitions: [{ id: 'new', name: 'New' }],
          selectionActionDefinitions: [
            { id: 'delete', name: 'Delete', icon: 'delete' },
            { id: 'archive', name: 'Archive', icon: 'archive' },
          ],
          columnDefinitions: [
            { id: 'name', name: 'Name', attributeName: 'name', kind: 'primary' },
            {
              id: 'person',
              name: 'Person',
              attributeName: 'person',
              type: 'person',
              options: { actionDefinitions: [{ id: 'call', name: 'Call', icon: 'phone' }] },
            },
          ],
          items: [{ id: 'a', name: 'A', person: { name: 'Anna', surname: 'Ozola' } }],
        },
      })
    );
    wrapper = { unmount: () => grids.forEach((grid) => grid.unmount()) };
    await flushPromises();
    grids.forEach((grid) => grid.vm.selectRows());
    await flushPromises();

    const suffix = width > 800 ? '' : '-responsive';
    ['one-row-a', 'one-badge-new', 'one-selection-action-delete'].forEach((id) =>
      expect(document.getElementById(id), id).not.toBe(null)
    );
    expect(document.getElementById(`select-one-a${suffix}`)).not.toBe(null);
    expect(document.getElementById(`one-a-action-call${suffix}`)).not.toBe(null);
    expect(getDuplicateIds()).toEqual([]);
  });
});
