import { describe, test, expect, afterEach } from 'vitest';
import { mount, RouterLinkStub } from '@vue/test-utils';
import LxViewLayout from '@/components/ViewLayout.vue';

let wrapper;

afterEach(() => {
  if (wrapper) {
    wrapper.unmount();
  }
});

describe('LxViewLayout nested actions', () => {
  test('places children of a nested group where the group would be', () => {
    wrapper = mount(LxViewLayout, {
      props: {
        id: 'view',
        actionDefinitions: [
          { id: 'exportPdf', name: 'Export PDF', icon: 'download', groupId: 'export' },
          { id: 'refresh', name: 'Refresh', icon: 'refresh' },
        ],
        actionGroupDefinitions: [
          {
            id: 'export',
            name: 'Export',
            icon: 'download',
            kind: 'secondary',
            nested: true,
            disabled: true,
          },
        ],
      },
      global: { stubs: { RouterLink: RouterLinkStub } },
    });

    const buttons = wrapper.findAll('.header-container button');
    expect(buttons.map((b) => b.attributes('id'))).toEqual([
      'view-action-exportPdf',
      'view-action-refresh',
    ]);
    expect(buttons[0].classes()).toContain('lx-button-secondary');
    expect(buttons[0].attributes('disabled')).toBeDefined();
  });

  test('shows only the first primary action as primary', () => {
    wrapper = mount(LxViewLayout, {
      props: {
        id: 'view',
        actionDefinitions: [
          { id: 'save', name: 'Save', icon: 'save', kind: 'primary', variant: 'default' },
          { id: 'send', name: 'Send', icon: 'email', kind: 'primary', variant: 'default' },
        ],
      },
      global: { stubs: { RouterLink: RouterLinkStub } },
    });

    expect(wrapper.find('#view-action-save').classes()).not.toContain('lx-button-secondary');
    expect(wrapper.find('#view-action-send').classes()).toContain('lx-button-secondary');
  });
});
