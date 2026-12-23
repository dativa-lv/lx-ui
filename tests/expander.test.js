import { test, expect, describe, afterEach } from 'vitest';
import { config, mount } from '@vue/test-utils';
import LxExpander from '@/components/Expander.vue';

let wrapper;

config.global.stubs = {
  ...config.global.stubs,
  'router-link': true,
};

afterEach(() => {
  if (wrapper) {
    wrapper.unmount();
  }
});

describe('LxExpander nested actions', () => {
  test('renders the only child of a nested group as a button', () => {
    wrapper = mount(LxExpander, {
      props: {
        label: 'Expander',
        actionDefinitions: [{ id: 'shareLink', name: 'Copy link', icon: 'link', groupId: 'share' }],
        actionGroupDefinitions: [
          { id: 'share', name: 'Share', icon: 'share', nested: true, disabled: true },
        ],
      },
    });

    expect(wrapper.find('[id$="-action-share"]').exists()).toBe(false);
    const button = wrapper.find('[id$="-action-shareLink"]');
    expect(button.exists()).toBe(true);
    expect(button.attributes('disabled')).toBeDefined();
    expect(wrapper.find('.lx-dropdown-toggler').exists()).toBe(false);
  });

  test('does not show a nested group without actions', () => {
    wrapper = mount(LxExpander, {
      props: {
        label: 'Expander',
        actionDefinitions: [{ id: 'save', name: 'Save', icon: 'save' }],
        actionGroupDefinitions: [{ id: 'share', name: 'Share', icon: 'share', nested: true }],
      },
    });

    expect(wrapper.find('[id$="-action-share"]').exists()).toBe(false);
    expect(wrapper.find('[id$="-action-save"]').exists()).toBe(true);
  });
});
