/* eslint-disable no-restricted-imports */
import { afterEach, describe, expect, test } from 'vitest';
import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils';
import LxDataBlock from '@/components/DataBlock.vue';
import LxDropDownMenu from '@/components/DropDownMenu.vue';
import LxEmptyState from '@/components/EmptyState.vue';
import LxExpander from '@/components/Expander.vue';
import LxIcon from '@/components/Icon.vue';
import LxInfoBox from '@/components/InfoBox.vue';
import LxMasterDetail from '@/components/MasterDetail.vue';
import LxTabControl from '@/components/TabControl.vue';
import LxValuePicker from '@/components/ValuePicker.vue';
import LxViewLayout from '@/components/ViewLayout.vue';
import LxForm from '@/components/forms/Form.vue';
import LxSection from '@/components/forms/Section.vue';
import { getDuplicateIds } from './helpers/idHelpers';

const action = { id: 'open', name: 'Open', icon: 'open' };
const items = [
  { id: 'a', name: 'A' },
  { id: 'b', name: 'B' },
];

let wrappers = [];

function mountTwice(component, { props = {}, slots = {} } = {}) {
  let poppers = document.getElementById('poppers');
  if (!poppers) {
    poppers = document.createElement('div');
    poppers.id = 'poppers';
    document.body.append(poppers);
  }
  wrappers = ['one', 'two'].map((id) =>
    mount(component, {
      attachTo: document.body,
      props: { id, ...structuredClone(props) },
      slots,
      global: { stubs: { RouterLink: RouterLinkStub } },
    })
  );
  return wrappers;
}

afterEach(() => {
  wrappers.forEach((wrapper) => wrapper.unmount());
  wrappers = [];
  document.body.innerHTML = '';
});

describe('ids are unique when a component is used twice with the same data', () => {
  test.each([
    ['LxDataBlock', LxDataBlock, { name: 'Block', actionDefinitions: [action] }, 'one-action-open'],
    [
      'LxExpander',
      LxExpander,
      { label: 'Expander', actionDefinitions: [action] },
      'one-action-open',
    ],
    [
      'LxInfoBox',
      LxInfoBox,
      { label: 'Info', kind: 'button', actionDefinitions: [action] },
      'one-action-open',
    ],
    [
      'LxEmptyState',
      LxEmptyState,
      { label: 'Empty', actionDefinitions: [action] },
      'one-action-open',
    ],
    ['LxViewLayout', LxViewLayout, { actionDefinitions: [action] }, 'one-action-open'],
    ['LxMasterDetail', LxMasterDetail, { items }, 'one-item-a'],
    ['LxTabControl', LxTabControl, { items, modelValue: 'a' }, 'one-tab-a'],
  ])('%s', async (_, component, props, expectedId) => {
    mountTwice(component, { props });
    await flushPromises();

    expect(document.getElementById(expectedId)).not.toBe(null);
    expect(getDuplicateIds()).toEqual([]);
  });

  test('LxSection in LxForm', async () => {
    mountTwice(LxForm, {
      slots: {
        sections: {
          components: { LxSection },
          setup: () => ({ actions: [action] }),
          template: '<LxSection id="main" label="Main" :actionDefinitions="actions" />',
        },
      },
    });
    await flushPromises();

    expect(document.getElementById('one-main-action-open')).not.toBe(null);
    expect(getDuplicateIds()).toEqual([]);
  });

  test('LxDropDownMenu with groups, toggles and tags', async () => {
    const menus = mountTwice(LxDropDownMenu, {
      props: {
        actionDefinitions: [
          { id: 'menu', name: 'Menu', icon: 'menu', kind: 'main' },
          { ...action, groupId: 'general' },
          { id: 'compact', name: 'Compact', kind: 'toggle', value: true, groupId: 'general' },
          { id: 'red', name: 'Red', groupId: 'tags' },
          { id: 'blue', name: 'Blue', groupId: 'tags' },
        ],
        actionGroupDefinitions: [
          { id: 'general', name: 'General' },
          { id: 'tags', name: 'Tags', kind: 'tags' },
        ],
      },
    });
    menus.forEach((menu) => menu.vm.openMenu());
    await flushPromises();

    ['one-main-button', 'one-action-open', 'one-action-compact', 'one-general-group'].forEach(
      (id) => expect(document.getElementById(id), id).not.toBe(null)
    );
    expect(document.querySelector('label[for="one-action-compact"]')).not.toBe(null);
    expect(getDuplicateIds()).toEqual([]);

    document.getElementById('two-action-open').click();
    await flushPromises();
    expect(menus[0].emitted('actionClick')).toBeUndefined();
    expect(menus[1].emitted('actionClick')[0][0]).toBe('open');
  });

  test('LxValuePicker rotator with fewer items than it shows', async () => {
    mountTwice(LxValuePicker, { props: { variant: 'rotator', items, modelValue: 'a' } });
    await flushPromises();

    expect(document.getElementById('one-item-a')).not.toBe(null);
    expect(getDuplicateIds()).toEqual([]);
  });

  test('LxIcon gradients', () => {
    const [one] = mountTwice(LxIcon, { props: { value: 'open', variant: 'gradient-brand' } });
    const ids = [...document.querySelectorAll('linearGradient')].map((el) => el.id);

    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain('one-gradient');
    expect(one.attributes('style')).toContain('#one-gradient');
  });
});
