/* eslint-disable no-restricted-imports */
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { RouterLinkStub, flushPromises, mount } from '@vue/test-utils';
import { nextTick, ref } from 'vue';
import draggable from 'vuedraggable/src/vuedraggable';
import LxList from '@/components/list/List.vue';
import LxDropDownMenu from '@/components/DropDownMenu.vue';
import LxListItem from '@/components/list/ListItem.vue';
import * as libLoader from '@/utils/libLoader';
import { lxDevUtils } from '@/utils';
import {
  actionDefinitionsCommon,
  checkActionDefinitionsButtonsSingle,
  checkActionDefinitionsButtonsMultiple,
} from './helpers/actionDefinitionsHelpers';
import { checkLoadingAnnouncement } from './helpers/loadingAnnouncementHelpers';
import { getDuplicateIds } from './helpers/idHelpers';

// LxToolbar loads LxAutoComplete with defineAsyncComponent; pre-warm it so suites that install
// fake timers can still resolve the module.
beforeAll(() => import('@/components/AutoComplete.vue'));

let wrapper;

// The default list lazily loads `@tanstack/vue-virtual` and only renders rows
// once the virtualizer is instantiated (it no longer mounts the full,
// unvirtualized list first). Flush a few microtask + render steps so the
// virtualized rows are present before asserting. Mirrors LxDataGrid's tests.
async function flushVirtualizationSetup() {
  const flushStep = () => Promise.resolve().then(() => nextTick());

  return Array.from({ length: 5 }).reduce(
    (promise) => promise.then(() => flushStep()),
    Promise.resolve()
  );
}

function mountComponent({ props = {}, attachTo } = {}) {
  expect(LxList).toBeTruthy();

  return mount(LxList, {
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
  document.body.innerHTML = '';
  if (wrapper) {
    wrapper.unmount();
  }
});

test('LxList component mounts successfully', () => {
  wrapper = mountComponent();

  expect(wrapper.exists()).toBe(true);
});

test('default elements', () => {
  expect(LxList).toBeTruthy();

  const props = {
    items: [
      {
        id: 1,
        name: 'Test 1',
        group: 1,
        description: 'Test description 1',
      },
      {
        id: 2,
        name: 'Test 2',
        group: 1,
        description: 'Test description 2',
      },
      {
        id: 3,
        name: 'Test 3',
        group: 2,
        description: 'Test description 3',
      },
    ],
    listType: '1',
    kind: 'default',
    idAttribute: 'id',
    nameAttribute: 'name',
    groupAttribute: 'group',
    // This test asserts synchronous DOM; the virtualized default list renders
    // its rows asynchronously (once the virtualizer initializes), so opt out of
    // virtualization to render all rows immediately.
    hasVirtualization: false,
  };

  wrapper = mountComponent({ props });

  // Check the number of items
  const items = wrapper.findAll('ul.lx-list > li');
  expect(items.length).toBe(3);

  // Check the labels of the items
  const labels = wrapper.findAll('.lx-primary');
  expect(labels.length).toBe(3);
  expect(labels[0].text()).toBe('Test 1');
  expect(labels[1].text()).toBe('Test 2');
  expect(labels[2].text()).toBe('Test 3');

  // Check the descriptions of the items
  const descriptions = wrapper.findAll('.lx-secondary');
  expect(descriptions.length).toBe(3);
  expect(descriptions[0].text()).toBe('Test description 1');
  expect(descriptions[1].text()).toBe('Test description 2');
  expect(descriptions[2].text()).toBe('Test description 3');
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
  };

  test('no actions', () => {
    wrapper = mountComponent({ props });

    expect(wrapper.find('.lx-list-item-actions').exists()).toBe(false);
  });

  describe('Single action variations', () => {
    checkActionDefinitionsButtonsSingle(
      mountComponent,
      (w) => {
        wrapper = w;
      },
      '.lx-list-item-actions .lx-button',
      { props }
    );
  });

  test('many actions', async () => {
    wrapper = mountComponent({ props: { ...props, actionDefinitions: actionDefinitionsCommon } });

    const togglerElement = wrapper.find('.lx-list-item-actions .lx-dropdown-toggler');

    expect(togglerElement.exists()).toBe(true);

    await togglerElement.trigger('click');

    const panelElement = document.body.querySelector('.lx-dropdown-panel-wrapper');
    const buttonElements = panelElement.querySelectorAll('.lx-button');

    checkActionDefinitionsButtonsMultiple(buttonElements, { wrapper });
  });

  test('nested group with one child renders the child as a single button', () => {
    wrapper = mountComponent({
      props: {
        ...props,
        actionDefinitions: [{ id: 'shareLink', name: 'Copy link', icon: 'link', groupId: 'share' }],
        actionGroupDefinitions: [{ id: 'share', name: 'Share', icon: 'share', nested: true }],
      },
    });

    const buttons = wrapper.findAll('.lx-list-item-actions .lx-button');

    expect(wrapper.find('.lx-list-item-actions .lx-dropdown-toggler').exists()).toBe(false);
    expect(buttons.length).toBe(1);
    expect(buttons[0].attributes('id')).toMatch(/-action-shareLink$/);
  });

  test('nested children are hidden when the trigger is hidden', () => {
    wrapper = mountComponent({
      props: {
        ...props,
        actionDefinitions: [{ id: 'shareLink', icon: 'link', groupId: 'share' }],
        actionGroupDefinitions: [
          { id: 'share', icon: 'share', nested: true, visibleByAttribute: 'canShare' },
        ],
      },
    });

    expect(wrapper.find('.lx-list-item-actions .lx-button').exists()).toBe(false);
  });
});

describe('Item and action interactions', () => {
  const testItems = {
    simple: {
      id: 'itemSimple',
      name: 'Item simple',
    },
    href: {
      id: 'itemHref',
      name: 'Item href',
      href: { name: 'info' },
    },
    clickable: {
      id: 'itemClickable',
      name: 'Item clickable',
      clickable: true,
    },
  };

  const testActions = {
    simple1: {
      id: 'actionSimple1',
      name: 'Action simple 1',
      icon: 'ai',
    },
    simple2: {
      id: 'actionSimple2',
      name: 'Action simple 2',
      icon: 'ai',
    },
    href1: {
      id: 'actionHref1',
      name: 'Action href 1',
      icon: 'ai',
      href: { name: 'migration' },
    },
    href2: {
      id: 'actionHref2',
      name: 'Action href 2',
      icon: 'ai',
      href: { name: 'migration' },
    },
  };

  const layouts = ['horizontal', 'vertical'];

  const scenarios = [
    {
      name: 'single simple action',
      actions: [testActions.simple1],
    },
    {
      name: 'single href action',
      actions: [testActions.href1],
    },
    {
      name: 'multiple simple actions',
      actions: [testActions.simple1, testActions.simple2],
    },
    {
      name: 'multiple href actions',
      actions: [testActions.href1, testActions.href2],
    },
  ];

  async function checkActions(item, actions) {
    const itemClickEmits = wrapper.emitted('click')?.length ?? 0;

    if (actions.length === 1) {
      const actionButton = wrapper.get('.lx-list-item-actions .lx-button');
      await actionButton.trigger('click');

      // Ensure that item click event is not emitted when clicked on action button
      expect(wrapper.emitted('click')?.length ?? 0).toBe(itemClickEmits);

      expect(wrapper.emitted('actionClick').at(-1)).toEqual([actions[0].id, { itemId: item.id }]);

      if (actions[0].href) {
        const link = wrapper
          .findAllComponents({ name: 'RouterLinkStub' })
          .find((l) => l.attributes('id')?.includes(actions[0].id));

        expect(link?.exists()).toBe(true);
        expect(link?.props('to')?.name).toBe(actions[0].href.name);
      }
    } else if (actions.length > 1) {
      const dropdown = wrapper.get('.lx-list-item-actions .lx-dropdown-toggler');
      await dropdown.trigger('click');

      // Ensure that item click event is not emitted when clicked on dropdown
      expect(wrapper.emitted('click')?.length ?? 0).toBe(itemClickEmits);

      const panel = document.body.querySelector('.lx-dropdown-panel-wrapper');
      const buttons = panel.querySelectorAll('.lx-button');

      expect(buttons.length).toBe(actions.length);

      if (actions[0].href) {
        const link = wrapper
          .findAllComponents({ name: 'RouterLinkStub' })
          .find((l) => l.attributes('id')?.includes(actions[0].id));

        expect(link?.exists()).toBe(true);
        expect(link?.props('to')?.name).toBe(actions[0].href.name);
      }

      await buttons[0].click();

      expect(wrapper.emitted('actionClick').at(-1)).toEqual([actions[0].id, { itemId: item.id }]);
    }
  }

  describe('Simple item', () => {
    const testItem = testItems.simple;

    layouts.forEach((layout) => {
      describe(`Layout: ${layout}`, () => {
        scenarios.forEach(({ name, actions }) => {
          test(name, async () => {
            wrapper = mountComponent({
              props: {
                items: [testItem],
                actionDefinitions: actions,
                actionsLayout: layout,
              },
            });

            const itemElement = wrapper.get('.lx-list-item');
            await itemElement.trigger('click');

            expect(wrapper.emitted('actionClick')).toBeUndefined();

            await checkActions(testItem, actions);
          });
        });
      });
    });
  });

  describe('Item with href', () => {
    const testItem = testItems.href;

    layouts.forEach((layout) => {
      describe(`Layout: ${layout}`, () => {
        scenarios.forEach(({ name, actions }) => {
          test(name, async () => {
            wrapper = mountComponent({
              props: {
                items: [testItem],
                actionDefinitions: actions,
                actionsLayout: layout,
              },
            });

            const itemLink = wrapper.get('.lx-list-item');
            expect(itemLink.element.tagName).toBe('A');

            const link = wrapper
              .findAllComponents({ name: 'RouterLinkStub' })
              .find((l) => l.attributes('class')?.includes('lx-list-item'));

            expect(link?.exists()).toBe(true);
            expect(link?.props('to')?.name).toBe(testItem.href.name);

            await checkActions(testItem, actions);
          });
        });
      });
    });
  });

  describe('Clickable item', () => {
    const testItem = testItems.clickable;

    layouts.forEach((layout) => {
      describe(`Layout: ${layout}`, () => {
        scenarios.forEach(({ name, actions }) => {
          test(name, async () => {
            wrapper = mountComponent({
              props: {
                items: [testItem],
                actionDefinitions: actions,
                actionsLayout: layout,
              },
            });

            const item = wrapper.get('.lx-list-item');
            await item.trigger('click');

            expect(wrapper.emitted('actionClick')[0]).toEqual(['click', { itemId: testItem.id }]);

            await checkActions(testItem, actions);
          });
        });
      });
    });
  });
});

describe('Search', () => {
  const props = {
    items: [
      {
        id: 'item1',
        name: 'Item 1',
        description: 'This is item one',
      },
      {
        id: 'item2',
        name: 'Item 2',
        description: 'This is item two',
      },
    ],
    hasSearch: true,
  };

  describe('Client side', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    const searchDelay = 200;
    const itemSelector = '.lx-list-item-container';

    async function searchItems(searchValue) {
      wrapper = mountComponent({ props });

      const initialItems = wrapper.findAll(itemSelector);
      expect(initialItems.length).toBe(props.items.length);

      await vi.advanceTimersByTimeAsync(0); // LxToolbar loads LxAutoComplete on demand
      const searchInput = wrapper.get('.lx-component-toolbar .lx-search-input');
      await searchInput.setValue(searchValue);
      await vi.advanceTimersByTimeAsync(searchDelay);

      return wrapper.findAll(itemSelector);
    }

    test('gets one item and highlights match in name', async () => {
      const searchValue = '1';
      const items = await searchItems(searchValue);

      expect(items.length).toBe(1);
      expect(items[0].get('.lx-primary').text()).toBe(props.items[0].name);
      expect(items[0].get('.lx-secondary').text()).toBe(props.items[0].description);
      expect(items[0].get('.lx-primary').get('.lx-highlight').text()).toBe(searchValue);
      expect(items[0].get('.lx-secondary').find('.lx-highlight').exists()).toBe(false);
    });

    test('gets one item and highlights match in description', async () => {
      const searchValue = 'one';
      const items = await searchItems(searchValue);

      expect(items.length).toBe(1);
      expect(items[0].get('.lx-primary').text()).toBe(props.items[0].name);
      expect(items[0].get('.lx-secondary').text()).toBe(props.items[0].description);
      expect(items[0].get('.lx-primary').find('.lx-highlight').exists()).toBe(false);
      expect(items[0].get('.lx-secondary').get('.lx-highlight').text()).toBe(searchValue);
    });

    test('gets two items and highlights match in name and description', async () => {
      const searchValue = 'item';
      const items = await searchItems(searchValue);

      expect(items.length).toBe(2);
      expect(items[0].get('.lx-primary').text()).toBe(props.items[0].name);
      expect(items[0].get('.lx-secondary').text()).toBe(props.items[0].description);
      expect(items[0].get('.lx-primary').get('.lx-highlight').text().toLowerCase()).toBe(
        searchValue
      );
      expect(items[0].get('.lx-secondary').get('.lx-highlight').text()).toBe(searchValue);
      expect(items[1].get('.lx-primary').text()).toBe(props.items[1].name);
      expect(items[1].get('.lx-secondary').text()).toBe(props.items[1].description);
      expect(items[1].get('.lx-primary').get('.lx-highlight').text().toLowerCase()).toBe(
        searchValue
      );
      expect(items[1].get('.lx-secondary').get('.lx-highlight').text()).toBe(searchValue);
    });

    test('query words are found in any order across name and description', async () => {
      const items = await searchItems('two item');

      expect(items.length).toBe(1);
      expect(items[0].get('.lx-primary').text()).toBe(props.items[1].name);
      expect(
        items[0]
          .get('.lx-secondary')
          .findAll('.lx-highlight')
          .map((el) => el.text())
      ).toEqual(['item', 'two']);
    });

    test('initial searchString filters the items and is not cleared', async () => {
      wrapper = mountComponent({ props: { ...props, searchString: '1' } });
      await vi.advanceTimersByTimeAsync(searchDelay);

      expect(wrapper.findAll(itemSelector).length).toBe(1);
      expect(wrapper.emitted('update:searchString') ?? []).not.toContainEqual(['']);
    });

    test('gets no items when query does not match any item', async () => {
      const searchValue = 'x';
      const items = await searchItems(searchValue);

      expect(items.length).toBe(0);
    });

    test('clear button restores all items and resets query', async () => {
      const searchValue = 'x';
      let items = await searchItems(searchValue);

      expect(items.length).toBe(0);

      await vi.advanceTimersByTimeAsync(0); // LxToolbar loads LxAutoComplete on demand
      const clearButton = wrapper.get(
        '.lx-component-toolbar .lx-button[data-lx-tooltip="Notīrīt"]'
      );
      await clearButton.trigger('click');
      await vi.advanceTimersByTimeAsync(searchDelay);

      items = wrapper.findAll(itemSelector);
      expect(items.length).toBe(props.items.length);

      await vi.advanceTimersByTimeAsync(0); // LxToolbar loads LxAutoComplete on demand
      const searchInput = wrapper.get('.lx-component-toolbar .lx-search-input');
      expect(searchInput.text()).toBe('');
    });
  });

  describe('Server side', () => {
    async function mountServerSide(extraProps = {}) {
      wrapper = mountComponent({ props: { ...props, searchSide: 'server', ...extraProps } });
      await flushPromises(); // LxToolbar loads LxAutoComplete on demand
      return wrapper.get('.lx-component-toolbar .lx-search-input');
    }

    test('typing updates searchString without searching', async () => {
      const searchInput = await mountServerSide();
      await searchInput.setValue('x');

      expect(wrapper.emitted('update:searchString').at(-1)).toEqual(['x']);
      expect(wrapper.emitted('search')).toBeUndefined();
    });

    test('Enter searches the typed text', async () => {
      const searchInput = await mountServerSide();
      await searchInput.setValue('x');
      await searchInput.trigger('keydown', { key: 'Enter' });

      expect(wrapper.emitted('search')).toEqual([['x']]);
    });

    test('searchItems are shown as suggestions and picking one searches it', async () => {
      wrapper = mountComponent({
        props: {
          ...props,
          searchSide: 'server',
          searchItems: [
            { id: 's1', name: 'Suggestion one' },
            { id: 's2', name: 'Other' },
          ],
        },
        attachTo: document.body,
      });
      await flushPromises(); // LxToolbar loads LxAutoComplete on demand
      const searchInput = wrapper.get('.lx-component-toolbar .lx-search-input');
      searchInput.element.focus();
      await searchInput.trigger('keydown', { key: 'g' });
      await searchInput.setValue('sugg');
      await flushPromises();

      const options = [...document.querySelectorAll('[role="option"]')];
      const suggestion = options.find((option) => option.textContent.trim() === 'Suggestion one');
      expect(suggestion).toBeDefined();
      expect(options.some((option) => option.textContent.trim() === 'Other')).toBe(false);

      suggestion.click();
      await flushPromises();

      expect(wrapper.emitted('search')).toEqual([['Suggestion one']]);
    });

    test('clear button resets query and searches again', async () => {
      const searchInput = await mountServerSide();
      await searchInput.setValue('x');
      await searchInput.trigger('keydown', { key: 'Enter' });
      await flushPromises();

      const clearButton = wrapper.get(
        '.lx-component-toolbar .lx-button[data-lx-tooltip="Notīrīt"]'
      );
      await clearButton.trigger('click');

      expect(searchInput.element.value).toBe('');
      expect(wrapper.emitted('search')).toEqual([['x'], ['']]);
    });
  });

  describe('Exposed function toggleSearch', () => {
    const searchInputCompactSelector = '.lx-component-toolbar .second-row .lx-search-input';

    test('toggleSearch expands and collapses compact search input', async () => {
      wrapper = mountComponent({ props: { ...props, searchMode: 'compact' } });

      await flushPromises(); // LxToolbar loads LxAutoComplete on demand
      let searchInput = wrapper.find(searchInputCompactSelector);

      expect(searchInput.exists()).toBe(false);

      wrapper.vm.toggleSearch();
      await wrapper.vm.$nextTick();

      await flushPromises(); // LxToolbar loads LxAutoComplete on demand
      searchInput = wrapper.find(searchInputCompactSelector);

      expect(searchInput.exists()).toBe(true);

      wrapper.vm.toggleSearch();
      await wrapper.vm.$nextTick();

      await flushPromises(); // LxToolbar loads LxAutoComplete on demand
      searchInput = wrapper.find(searchInputCompactSelector);

      expect(searchInput.exists()).toBe(false);
    });

    test('toggleSearch has no effect when search mode is not compact', async () => {
      wrapper = mountComponent({ props });

      await flushPromises(); // LxToolbar loads LxAutoComplete on demand
      let searchInput = wrapper.find(searchInputCompactSelector);

      expect(searchInput.exists()).toBe(false);

      wrapper.vm.toggleSearch();
      await wrapper.vm.$nextTick();

      await flushPromises(); // LxToolbar loads LxAutoComplete on demand
      searchInput = wrapper.find(searchInputCompactSelector);

      expect(searchInput.exists()).toBe(false);
    });

    test('toggleSearch focuses the compact input once it has loaded', async () => {
      wrapper = mountComponent({
        props: { ...props, searchMode: 'compact' },
        attachTo: document.body,
      });

      wrapper.vm.toggleSearch();

      // LxTextInput is loaded on demand, so focus must survive the module load.
      await vi.waitFor(() => {
        const searchInput = wrapper.find(searchInputCompactSelector);
        expect(searchInput.exists()).toBe(true);
        expect(document.activeElement).toBe(searchInput.element);
      });
    });
  });
});

describe('Virtualization', () => {
  function createVirtualizerRef(options) {
    return ref({
      getVirtualItems: () => [
        {
          index: 0,
          start: 120,
        },
      ],
      getTotalSize: () => 72,
      measure: () => {},
      measureElement: () => {},
      options,
    });
  }

  test('updates virtual offsets independently for multiple lists after scroll', async () => {
    const getTopByListId = {
      'list-a': 100,
      'list-b': 300,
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
        const top = getTopByListId[elementId] ?? 0;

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

    const useWindowVirtualizerMock = vi.fn((options) => createVirtualizerRef(options));

    const loadLibrarySpy = vi.spyOn(libLoader, 'loadLibrary').mockResolvedValue({
      useWindowVirtualizer: useWindowVirtualizerMock,
    });

    const items = Array.from({ length: 5 }, (_, index) => ({
      id: `item-${index}`,
      name: `Item ${index}`,
    }));

    let wrapperB;
    try {
      const wrapperA = mountComponent({
        props: {
          id: 'list-a',
          items,
          kind: 'default',
          listType: '1',
          hasVirtualization: true,
        },
      });
      wrapper = wrapperA;

      wrapperB = mountComponent({
        props: {
          id: 'list-b',
          items,
          kind: 'default',
          listType: '1',
          hasVirtualization: true,
        },
      });

      await flushVirtualizationSetup();

      const firstRowA = wrapperA.find('li.lx-list-item-container');
      const firstRowB = wrapperB.find('li.lx-list-item-container');

      expect(firstRowA.exists()).toBe(true);
      expect(firstRowB.exists()).toBe(true);

      expect(firstRowA.attributes('style')).toContain('transform: translateY(');
      expect(firstRowB.attributes('style')).toContain('transform: translateY(');
      expect(loadLibrarySpy).toHaveBeenCalled();
      expect(useWindowVirtualizerMock.mock.calls.length).toBeGreaterThanOrEqual(2);

      const scrollMargins = useWindowVirtualizerMock.mock.calls
        .map(([options]) => options?.scrollMargin)
        .filter((value) => Number.isFinite(value));
      expect(scrollMargins).toContain(100);

      getTopByListId['list-a'] = 50;
      getTopByListId['list-b'] = 250;

      if (globalThis.dispatchEvent) {
        globalThis.dispatchEvent(new Event('resize'));
      }
      if (typeof window !== 'undefined' && window?.dispatchEvent) {
        window.dispatchEvent(new Event('resize'));
      }
      await nextTick();

      expect(firstRowA.exists()).toBe(true);
      expect(firstRowB.exists()).toBe(true);
    } finally {
      wrapperB?.unmount();
      getBoundingClientRectSpy.mockRestore();
      requestAnimationFrameSpy.mockRestore();
      cancelAnimationFrameSpy.mockRestore();
      loadLibrarySpy.mockRestore();
    }
  });

  test('recalculates virtual offset only after scroll when list position changes', async () => {
    const getTopByListId = {
      'list-scroll-check': 120,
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
        const top = getTopByListId[elementId] ?? 0;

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
    const useWindowVirtualizerMock = vi.fn((options) => createVirtualizerRef(options));

    const loadLibrarySpy = vi.spyOn(libLoader, 'loadLibrary').mockResolvedValue({
      useWindowVirtualizer: useWindowVirtualizerMock,
    });

    const items = Array.from({ length: 5 }, (_, index) => ({
      id: `item-${index}`,
      name: `Item ${index}`,
    }));

    let wrapperA;
    try {
      wrapperA = mountComponent({
        props: {
          id: 'list-scroll-check',
          items,
          kind: 'default',
          listType: '1',
          hasVirtualization: true,
        },
      });
      wrapper = wrapperA;

      await flushVirtualizationSetup();

      const firstRow = wrapperA.find('li.lx-list-item-container');
      expect(firstRow.exists()).toBe(true);

      getTopByListId['list-scroll-check'] = 60;

      if (globalThis.dispatchEvent) {
        globalThis.dispatchEvent(new Event('resize'));
      }
      if (typeof window !== 'undefined' && window?.dispatchEvent) {
        window.dispatchEvent(new Event('resize'));
      }
      await nextTick();

      expect(firstRow.exists()).toBe(true);
      expect(firstRow.attributes('style')).toContain('transform: translateY(');
      expect(loadLibrarySpy).toHaveBeenCalled();
      expect(useWindowVirtualizerMock.mock.calls.length).toBeGreaterThanOrEqual(1);
    } finally {
      wrapperA?.unmount();
      getBoundingClientRectSpy.mockRestore();
      requestAnimationFrameSpy.mockRestore();
      cancelAnimationFrameSpy.mockRestore();
      loadLibrarySpy.mockRestore();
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

    const useWindowVirtualizerMock = vi.fn((options) => createVirtualizerRef(options));
    const useVirtualizerMock = vi.fn((options) => createVirtualizerRef(options));

    const loadLibrarySpy = vi.spyOn(libLoader, 'loadLibrary').mockResolvedValue({
      useWindowVirtualizer: useWindowVirtualizerMock,
      useVirtualizer: useVirtualizerMock,
    });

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
      id: `item-${index}`,
      name: `Item ${index}`,
    }));

    try {
      wrapper = mountComponent({
        props: {
          id: 'list-modal',
          items,
          kind: 'default',
          listType: '1',
          hasVirtualization: true,
        },
        attachTo: modalMain,
      });

      await flushVirtualizationSetup();

      const rows = wrapper.findAll('li.lx-list-item-container');
      expect(rows.length).toBe(1);
      expect(useVirtualizerMock.mock.calls.length).toBeGreaterThan(0);
      expect(useWindowVirtualizerMock).toHaveBeenCalledTimes(0);
      expect(useVirtualizerMock.mock.calls.some(([options]) => options?.getScrollElement)).toBe(
        true
      );
      expect(loadLibrarySpy).toHaveBeenCalled();
    } finally {
      requestAnimationFrameSpy.mockRestore();
      cancelAnimationFrameSpy.mockRestore();
      loadLibrarySpy.mockRestore();
    }
  });

  test('uses element virtualizer when rendered inside modal form with content before list', async () => {
    const requestAnimationFrameSpy = vi
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        callback(0);
        return 1;
      });
    const cancelAnimationFrameSpy = vi
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation(() => {});

    const useWindowVirtualizerMock = vi.fn((options) => createVirtualizerRef(options));
    const useVirtualizerMock = vi.fn((options) => createVirtualizerRef(options));

    const loadLibrarySpy = vi.spyOn(libLoader, 'loadLibrary').mockResolvedValue({
      useWindowVirtualizer: useWindowVirtualizerMock,
      useVirtualizer: useVirtualizerMock,
    });

    const curtain = document.createElement('div');
    curtain.className = 'lx-curtain';
    const modal = document.createElement('div');
    modal.className = 'lx-modal lx-modal-form';
    const modalMain = document.createElement('div');
    modalMain.className = 'lx-main';
    modalMain.style.overflowY = 'auto';
    modalMain.style.height = '300px';

    const formHeader = document.createElement('div');
    formHeader.className = 'lx-form-grid';
    formHeader.textContent = 'Header before list';
    modalMain.appendChild(formHeader);

    modal.appendChild(modalMain);
    curtain.appendChild(modal);
    document.body.appendChild(curtain);

    const items = Array.from({ length: 50 }, (_, index) => ({
      id: `item-${index}`,
      name: `Item ${index}`,
    }));

    try {
      wrapper = mountComponent({
        props: {
          id: 'list-modal-form',
          items,
          kind: 'default',
          listType: '1',
          hasVirtualization: true,
        },
        attachTo: modalMain,
      });

      await flushVirtualizationSetup();

      const rows = wrapper.findAll('li.lx-list-item-container');
      expect(rows.length).toBe(1);
      expect(useVirtualizerMock.mock.calls.length).toBeGreaterThan(0);
      expect(useWindowVirtualizerMock).toHaveBeenCalledTimes(0);
      expect(useVirtualizerMock.mock.calls.some(([options]) => options?.getScrollElement)).toBe(
        true
      );
      expect(loadLibrarySpy).toHaveBeenCalled();
    } finally {
      requestAnimationFrameSpy.mockRestore();
      cancelAnimationFrameSpy.mockRestore();
      loadLibrarySpy.mockRestore();
    }
  });

  test('renders duplicate IDs in virtualized list and logs warning', async () => {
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
      ref({
        getVirtualItems: () => [
          { index: 0, start: 0 },
          { index: 1, start: 72 },
        ],
        getTotalSize: () => 144,
        measure: () => {},
        measureElement: () => {},
        options,
      })
    );

    const loadLibrarySpy = vi.spyOn(libLoader, 'loadLibrary').mockResolvedValue({
      useWindowVirtualizer: useWindowVirtualizerMock,
    });
    const logSpy = vi.spyOn(lxDevUtils, 'log').mockImplementation(() => {});

    const items = [
      { id: 'dup', name: 'Item A' },
      { id: 'dup', name: 'Item B' },
    ];

    try {
      wrapper = mountComponent({
        props: {
          id: 'list-duplicate-ids',
          items,
          kind: 'default',
          listType: '1',
          hasVirtualization: true,
        },
      });

      await flushVirtualizationSetup();

      const rows = wrapper.findAll('li.lx-list-item-container');
      expect(rows.length).toBe(2);
      expect(loadLibrarySpy).toHaveBeenCalled();
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('Item codes are not unique'),
        undefined,
        'error'
      );
    } finally {
      requestAnimationFrameSpy.mockRestore();
      cancelAnimationFrameSpy.mockRestore();
      loadLibrarySpy.mockRestore();
      logSpy.mockRestore();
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

describe('selectionChange', () => {
  const items = [
    { id: '1', name: 'One' },
    { id: '2', name: 'Two' },
  ];

  test('emits only when the selected items change', async () => {
    wrapper = mountComponent({ props: { items, hasSelecting: true, selectionKind: 'multiple' } });
    await flushVirtualizationSetup();
    expect(wrapper.emitted('selectionChange')).toBeUndefined();

    wrapper.vm.selectRows([items[0]]);
    await nextTick();
    expect(wrapper.emitted('selectionChange')).toEqual([[['1']]]);

    // items change, selection stays the same
    await wrapper.setProps({ items: [...items, { id: '3', name: 'Three' }] });
    await flushVirtualizationSetup();
    expect(wrapper.emitted('selectionChange')).toHaveLength(1);

    wrapper.vm.cancelSelection();
    await nextTick();
    expect(wrapper.emitted('selectionChange').at(-1)).toEqual([[]]);
  });
});

describe('Draggable', () => {
  test('pins the native drag image to the grab point', async () => {
    const loadLibrarySpy = vi.spyOn(libLoader, 'loadLibrary').mockResolvedValue(draggable);
    wrapper = mountComponent({
      props: {
        kind: 'draggable',
        items: [
          { id: '1', name: 'One' },
          { id: '2', name: 'Two' },
        ],
      },
      attachTo: document.body,
    });
    await flushPromises();

    const item = wrapper.find('.list-draggable-area > [data-draggable]').element;
    vi.spyOn(item, 'getBoundingClientRect').mockReturnValue({ left: 100, top: 300 });
    const dataTransfer = { setData: vi.fn(), setDragImage: vi.fn() };
    const event = new MouseEvent('dragstart', { bubbles: true, clientX: 112, clientY: 309 });
    Object.defineProperty(event, 'dataTransfer', { value: dataTransfer });
    item.dispatchEvent(event);

    expect(dataTransfer.setDragImage).toHaveBeenCalledWith(item, 12, 9);
    loadLibrarySpy.mockRestore();
  });
});

describe('DOM ids', () => {
  const items = [
    { id: 'a', name: 'A', description: 'First', group: 'g1', clickable: true },
    { id: 'b', name: 'B', group: 'g2' },
    { id: 'c', name: 'C' },
  ];
  const treeItems = [{ id: 'a', name: 'A', group: 'g1', children: [{ id: 'b', name: 'B' }] }];
  const groupDefinitions = [
    { id: 'g1', name: 'G1', expanded: true },
    { id: 'g2', name: 'G2', expanded: true },
  ];
  const actionDefinitions = [{ id: 'open', name: 'Open', icon: 'open' }];

  function mountTwoLists(props) {
    const lists = ['one', 'two'].map((id) =>
      mountComponent({
        attachTo: document.body,
        props: {
          id,
          items,
          actionDefinitions,
          hasVirtualization: false,
          includeUnspecifiedGroups: true,
          ...structuredClone(props),
        },
      })
    );
    wrapper = { unmount: () => lists.forEach((list) => list.unmount()) };
    return lists;
  }

  test.each([
    ['default', { kind: 'default' }],
    ['default with groups', { kind: 'default', groupDefinitions }],
    ['draggable', { kind: 'draggable' }],
    ['draggable with groups', { kind: 'draggable', groupDefinitions }],
    ['treelist', { kind: 'treelist', items: treeItems }],
    ['treelist with groups', { kind: 'treelist', items: treeItems, groupDefinitions }],
  ])('are unique across two lists: %s', async (_, props) => {
    const [one] = mountTwoLists({ hasSelecting: true, selectionKind: 'multiple', ...props });
    await flushPromises();
    await flushVirtualizationSetup();

    expect(document.getElementById('one-item-a')).not.toBe(null);
    expect(document.getElementById('two-item-a')).not.toBe(null);
    expect(getDuplicateIds()).toEqual([]);

    await one.find('[id="one-item-a-action-open"]').trigger('click');
    expect(one.emitted('actionClick')).toEqual([['open', { itemId: 'a' }]]);
  });

  test.each([
    ['default', { items }],
    ['default with groups', { items, groupDefinitions }],
    ['draggable', { kind: 'draggable', items }],
    ['draggable with groups', { kind: 'draggable', items, groupDefinitions }],
    ['treelist', { kind: 'treelist', items: treeItems }],
    ['treelist with groups', { kind: 'treelist', items: treeItems, groupDefinitions }],
  ])('menu actions emit the plain item id and the value: %s', async (_, props) => {
    const [one] = mountTwoLists({
      ...props,
      actionDefinitions: [
        { id: 'open', name: 'Open' },
        { id: 'pin', name: 'Pin', kind: 'toggle', value: false },
      ],
    });
    await flushPromises();
    await flushVirtualizationSetup();

    const menu = one
      .findAllComponents(LxListItem)
      .find((item) => item.props('id') === 'one-item-a')
      .findComponent(LxDropDownMenu);
    menu.vm.$emit('actionClick', 'pin', { value: true });

    expect(one.emitted('actionClick')).toEqual([['pin', { itemId: 'a', value: true }]]);
  });

  test('draggable list places items by a custom groupAttribute', async () => {
    mountTwoLists({
      kind: 'draggable',
      groupDefinitions,
      groupAttribute: 'category',
      items: [
        { id: 'a', name: 'A', category: 'g1' },
        { id: 'b', name: 'B', category: 'g2' },
        { id: 'c', name: 'C', group: 'g1' },
      ],
    });
    await flushPromises();

    const inGroup = (group, item) =>
      document.querySelector(`[id="one-${group}-draggable-list"] [id="one-item-${item}"]`);
    expect(inGroup('g1', 'a')).not.toBe(null);
    expect(inGroup('g2', 'b')).not.toBe(null);
    expect(inGroup('g1', 'c')).toBe(null);
    expect(document.getElementById('one-item-c')).not.toBe(null);
  });

  test('selection action buttons are unique across two lists', async () => {
    const lists = mountTwoLists({
      hasSelecting: true,
      selectionKind: 'multiple',
      selectionActionDefinitions: [
        { id: 'delete', name: 'Delete', icon: 'delete' },
        { id: 'archive', name: 'Archive', icon: 'archive' },
      ],
    });
    await flushPromises();
    lists.forEach((list) => list.vm.selectRows());
    await flushPromises();

    expect(document.getElementById('one-selection-action-delete')).not.toBe(null);
    expect(getDuplicateIds()).toEqual([]);
  });

  test('moving an item by keyboard focuses the handle of its own list', async () => {
    const [, two] = mountTwoLists({ kind: 'draggable' });
    await flushPromises();

    await two.find('[id="two-handle-a"]').trigger('keydown', { key: 'ArrowDown' });
    await flushPromises();

    expect(document.activeElement.id).toBe('two-handle-a');
  });
});
