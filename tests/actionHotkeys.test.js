import { describe, test, expect, afterEach, beforeEach, vi } from 'vitest';
import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils';
import LxToolbar from '@/components/Toolbar.vue';
import LxInfoBox from '@/components/InfoBox.vue';
import LxErrorPage from '@/components/ErrorPage.vue';
import LxDataBlock from '@/components/DataBlock.vue';
import LxViewLayout from '@/components/ViewLayout.vue';
import LxExpander from '@/components/Expander.vue';
import LxEmptyState from '@/components/EmptyState.vue';
import LxWidget from '@/components/Widget.vue';
import LxSection from '@/components/forms/Section.vue';
import LxRow from '@/components/forms/Row.vue';
import LxForm from '@/components/forms/Form.vue';
import LxAppendableList from '@/components/forms/AppendableList.vue';
import LxDataGrid from '@/components/DataGrid.vue';
import LxList from '@/components/list/List.vue';
import LxModal from '@/components/Modal.vue';
import LxModalForm from '@/components/ModalForm.vue';
import LxDialog from '@/components/Dialog.vue';
import LxChat from '@/components/chat/Chat.vue';
import LxMarkdownTextArea from '@/components/MarkdownTextArea.vue';

const hotkey = { id: 'actionHotkey', keys: ['alt', 'q'] };
const columns = [{ id: 'n', attributeName: 'n', name: 'N' }];

// One action with a hotkey; `extra` adds more actions, as several actions often move into a menu
function actions(kind, extra) {
  const list = [{ id: 'run', name: 'Run', icon: 'save', hotkey, ...(kind && { kind }) }];
  if (extra) {
    list.push(
      { id: 'edit', name: 'Edit', icon: 'edit', ...(kind && { kind }) },
      { id: 'remove', name: 'Remove', icon: 'delete', ...(kind && { kind }) }
    );
  }
  return list;
}

const cases = [
  ['LxToolbar', LxToolbar, (a) => ({ actionDefinitions: a() })],
  ['LxInfoBox', LxInfoBox, (a) => ({ actionDefinitions: a(), label: 'x', kind: 'button' })],
  ['LxErrorPage', LxErrorPage, (a) => ({ actionDefinitions: a() })],
  ['LxDataBlock', LxDataBlock, (a) => ({ actionDefinitions: a(), label: 'x' })],
  ['LxViewLayout', LxViewLayout, (a) => ({ actionDefinitions: a() })],
  ['LxExpander', LxExpander, (a) => ({ actionDefinitions: a(), label: 'x' })],
  ['LxEmptyState', LxEmptyState, (a) => ({ actionDefinitions: a(), label: 'x' })],
  ['LxWidget', LxWidget, (a) => ({ actionDefinitions: a(), title: 'x' })],
  ['LxSection', LxSection, (a) => ({ actionDefinitions: a(), label: 'x', id: 's' })],
  ['LxRow', LxRow, (a) => ({ actionDefinitions: a(), label: 'x' })],
  ['LxForm header', LxForm, (a) => ({ actionDefinitions: a('additional') })],
  ['LxForm footer', LxForm, (a) => ({ actionDefinitions: a('secondary') })],
  ['LxMarkdownTextArea', LxMarkdownTextArea, (a) => ({ actionDefinitions: a() })],
  [
    'LxDataGrid toolbar',
    LxDataGrid,
    (a) => ({
      showToolbar: true,
      toolbarActionDefinitions: a(),
      items: [{ id: 1, n: 'x' }],
      columnDefinitions: columns,
    }),
    'toolbarActionClick',
  ],
  [
    'LxDataGrid selection',
    LxDataGrid,
    (a) => ({
      hasSelecting: true,
      selectionActionDefinitions: a(),
      items: [{ id: 1, n: 'x' }],
      columnDefinitions: columns,
    }),
    'selectionActionClick',
    (w) => w.vm.selectRows(),
  ],
  [
    'LxDataGrid empty state',
    LxDataGrid,
    (a) => ({ emptyStateActionDefinitions: a(), items: [], columnDefinitions: columns }),
    'emptyStateActionClick',
  ],
  [
    'LxList toolbar',
    LxList,
    (a) => ({ toolbarActionDefinitions: a(), items: [{ id: 1, name: 'x' }] }),
    'toolbarActionClick',
  ],
  [
    'LxList selection',
    LxList,
    (a) => ({ hasSelecting: true, selectionActionDefinitions: a(), items: [{ id: 1, name: 'x' }] }),
    'selectionActionClick',
    (w) => w.vm.selectRows(),
  ],
  [
    'LxList empty state',
    LxList,
    (a) => ({ emptyStateActionDefinitions: a(), items: [] }),
    'emptyStateActionClick',
  ],
  [
    'LxAppendableList toolbar',
    LxAppendableList,
    (a) => ({ toolbarActionDefinitions: a(), modelValue: [{ id: 1 }] }),
    'toolbarActionClick',
  ],
  [
    'LxModal',
    LxModal,
    (a) => ({ actionDefinitions: a(), label: 'x' }),
    'actionClick',
    (w) => w.vm.open(),
  ],
  [
    'LxModalForm',
    LxModalForm,
    (a) => ({ actionDefinitions: a(), label: 'x' }),
    'actionClick',
    (w) => w.vm.open(),
  ],
  [
    'LxDialog',
    LxDialog,
    (a) => ({ actionDefinitions: a(), label: 'x' }),
    'actionClick',
    (w) => w.vm.open(),
  ],
  [
    'LxChat typing',
    LxChat,
    (a) => ({
      userDefinitions: [{ id: 'ai', isAi: true }],
      typing: true,
      typingActionDefinitions: a(),
      items: [],
    }),
    'typing-action-click',
  ],
];

// The first editor in the file can take over a second to load on CI
const WAIT_TIMEOUT = 5000;
vi.setConfig({ testTimeout: 10000 });

let wrapper;

// Lets the editor start and the toolbar finish measuring before the next step or unmount
const settle = async () => {
  await new Promise((resolve) => {
    setTimeout(resolve, 50);
  });
  await flushPromises();
};

beforeEach(() => {
  document.body.className = 'lx';
  document.body.innerHTML = '<div id="poppers"></div><div id="modals"></div>';
});

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
});

describe('a hotkey on an action definition runs the action', () => {
  describe.each([
    ['one action', false],
    ['several actions', true],
  ])('%s', (_, extra) => {
    test.each(cases)('%s', async (_name, component, props, event, prepare) => {
      wrapper = mount(component, {
        props: { hasVirtualization: false, ...props((kind) => actions(kind, extra)) },
        attachTo: document.body,
        global: { stubs: { RouterLink: RouterLinkStub } },
      });
      await settle();
      if (prepare) {
        prepare(wrapper);
        await flushPromises();
      }

      // Pressed again until it lands: a slow editor registers its toolbar late under load
      await vi.waitFor(async () => {
        window.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'q', code: 'KeyQ', altKey: true, cancelable: true })
        );
        await flushPromises();
        const [first] = wrapper.emitted(event ?? 'actionClick') ?? [];
        expect(JSON.stringify(first)).toContain('run');
      }, WAIT_TIMEOUT);
      await settle();
    });
  });
});

test('a hotkey on an action that requires confirmation opens the confirmation first', async () => {
  wrapper = mount(LxToolbar, {
    props: {
      actionDefinitions: [
        { id: 'remove', name: 'Remove', icon: 'delete', requiresConfirmation: true, hotkey },
      ],
    },
    attachTo: document.body,
  });
  await settle();

  window.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'q', code: 'KeyQ', altKey: true, cancelable: true })
  );
  await settle();

  expect(wrapper.emitted('actionClick')).toBeUndefined();
  expect(document.body.querySelector('.lx-dialog')).not.toBeNull();
});

test('a hotkey on a toggle action in a toolbar switches the toggle and reports the action id', async () => {
  wrapper = mount(LxToolbar, {
    props: {
      id: 'tasks',
      actionDefinitions: [{ id: 'dark', name: 'Dark', kind: 'toggle', hotkey }],
    },
    attachTo: document.body,
  });
  await settle();

  window.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'q', code: 'KeyQ', altKey: true, cancelable: true })
  );
  await settle();

  expect(wrapper.emitted('actionClick')).toEqual([['dark', { value: true }]]);
  expect(wrapper.emitted('hotkeyToggle')).toEqual([
    [{ hotkeyId: 'actionHotkey', id: 'dark', label: 'Dark', value: true }],
  ]);
  expect(document.getElementById('tasks-action-dark').checked).toBe(true);
  expect(document.getElementById('tasks-action-dark').getAttribute('aria-keyshortcuts')).toBe(
    'Alt+Q'
  );
});

const TOOLBAR_WRAPPERS = new Set([
  'LxDataGrid toolbar',
  'LxList toolbar',
  'LxAppendableList toolbar',
  'LxMarkdownTextArea',
]);

test.each(cases.filter(([name]) => TOOLBAR_WRAPPERS.has(name)))(
  '%s passes on hotkeyToggle from its toolbar',
  async (_name, component, props) => {
    wrapper = mount(component, {
      props: { hasVirtualization: false, ...props(() => actions('toggle')) },
      attachTo: document.body,
      global: { stubs: { RouterLink: RouterLinkStub } },
    });
    await settle();

    await vi.waitFor(async () => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'q', code: 'KeyQ', altKey: true, cancelable: true })
      );
      await flushPromises();
      const [[detail]] = wrapper.emitted('hotkeyToggle') ?? [[{}]];
      expect(detail).toMatchObject({ hotkeyId: 'actionHotkey', id: 'run', value: true });
    }, WAIT_TIMEOUT);
    await settle();
  }
);
