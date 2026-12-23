import { describe, test, expect, afterEach } from 'vitest';
import { mount, RouterLinkStub } from '@vue/test-utils';
import LxEmptyState from '@/components/EmptyState.vue';

let wrapper;

afterEach(() => {
  if (wrapper) {
    wrapper.unmount();
  }
});

describe('LxEmptyState nested actions', () => {
  test('renders children of a nested group as buttons', () => {
    wrapper = mount(LxEmptyState, {
      props: {
        id: 'empty',
        label: 'Empty',
        actionDefinitions: [
          { id: 'addFile', name: 'Add file', icon: 'upload', groupId: 'add' },
          { id: 'addLink', name: 'Add link', icon: 'link', groupId: 'add' },
        ],
        actionGroupDefinitions: [
          { id: 'add', name: 'Add', icon: 'add', nested: true, disabled: true },
        ],
      },
      global: { stubs: { RouterLink: RouterLinkStub } },
    });

    const ids = wrapper.findAll('.lx-empty-state-buttons button').map((b) => b.attributes('id'));
    expect(ids).toEqual(['empty-action-addFile', 'empty-action-addLink']);
    expect(wrapper.find('#empty-action-addFile').attributes('disabled')).toBeDefined();
  });
});
