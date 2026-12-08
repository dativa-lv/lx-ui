import { describe, expect, test, vi } from 'vitest';
import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils';
import { ref } from 'vue';
import LxTreeItem from '@/components/list/TreeItem.vue';

vi.mock('@/hooks/usePrintMode', () => ({ default: () => ref(true) }));

const items = [
  {
    id: '1',
    name: 'Parent',
    children: [{ id: '1-1', name: 'Child', children: [{ id: '1-1-1', name: 'Grandchild' }] }],
  },
  { id: '2', name: 'Lazy parent', hasChildren: true },
];

async function mountTree(props) {
  const wrapper = mount(LxTreeItem, {
    props: { items, mode: 'client', texts: { collapse: 'Collapse', expand: 'Expand' }, ...props },
    global: { stubs: { RouterLink: RouterLinkStub } },
  });
  await flushPromises();
  return wrapper;
}

describe('LxTreeItem in print', () => {
  test('collapsed branches print closed', async () => {
    const wrapper = await mountTree();

    expect(wrapper.text()).toContain('Parent');
    expect(wrapper.text()).not.toContain('Child');
  });

  test('expanded branches print open', async () => {
    const wrapper = await mountTree({ itemsStates: { 1: { expanded: true } } });

    expect(wrapper.text()).toContain('Child');
    expect(wrapper.text()).not.toContain('Grandchild');
  });

  test('a collapsed branch holding a selection prints open down to it', async () => {
    const wrapper = await mountTree({ selectedItems: { '1-1-1': true } });

    expect(wrapper.text()).toContain('Grandchild');
  });
});
