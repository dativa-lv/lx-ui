import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { h, nextTick } from 'vue';
import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils';
import LxDropDownMenu from '@/components/DropDownMenu.vue';
import LxForm from '@/components/forms/Form.vue';
import LxList from '@/components/list/List.vue';
import LxModalForm from '@/components/ModalForm.vue';
import LxSearchView from '@/components/SearchView.vue';
import LxSection from '@/components/forms/Section.vue';

const actionDefinitions = [
  { id: 'pdf', name: 'PDF', kind: 'additional', groupId: 'export' },
  { id: 'csv', name: 'CSV', kind: 'additional', groupId: 'export' },
];
const actionGroupDefinitions = [{ id: 'export', name: 'Export', nested: true }];
const global = { stubs: { RouterLink: RouterLinkStub } };

let wrapper;

beforeEach(() => {
  document.body.innerHTML = '<div id="modals"></div><div id="poppers"></div>';
});

afterEach(() => wrapper?.unmount());

describe('action groups reach the inner components', () => {
  test('LxSearchView passes them to its list', async () => {
    wrapper = mount(LxSearchView, {
      props: { id: 'search', items: [], actionDefinitions, actionGroupDefinitions },
      global,
      attachTo: document.body,
    });
    await flushPromises();
    await vi.waitFor(() => expect(wrapper.findComponent(LxList).exists()).toBe(true));
    expect(wrapper.findComponent(LxList).props('actionGroupDefinitions')).toEqual(
      actionGroupDefinitions
    );
  });

  test('LxModalForm passes them to its form', async () => {
    wrapper = mount(LxModalForm, {
      props: { id: 'modal', label: 'Modal', actionDefinitions, actionGroupDefinitions },
      global,
      attachTo: document.body,
    });
    wrapper.vm.open();
    await nextTick();
    await flushPromises();
    expect(wrapper.findComponent(LxForm).props('actionGroupDefinitions')).toEqual(
      actionGroupDefinitions
    );
  });

  test('LxSection passes them to the menu in the form tabs', async () => {
    wrapper = mount(LxForm, {
      props: { id: 'form', indexType: 'tabs', index: [{ id: 'main', name: 'Main' }] },
      slots: {
        sections: () => h(LxSection, { id: 'main', actionDefinitions, actionGroupDefinitions }),
      },
      global,
      attachTo: document.body,
    });
    await flushPromises();
    const menus = wrapper
      .findAllComponents(LxDropDownMenu)
      .filter((menu) => menu.props('id').includes('tab-control'));
    expect(menus.length).toBeGreaterThan(0);
    menus.forEach((menu) =>
      expect(menu.props('actionGroupDefinitions')).toMatchObject(actionGroupDefinitions)
    );
  });
});
