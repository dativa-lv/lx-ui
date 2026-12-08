import { test, expect, afterEach } from 'vitest';
import { config, mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import LxHotkeyList from '@/components/HotkeyList.vue';
import LxToolbar from '@/components/Toolbar.vue';
import useHotkeys from '@/hooks/useHotkeys';

let wrapper;
let hotkeys;

config.global.stubs = {
  ...config.global.stubs,
  'router-link': true,
};

afterEach(() => {
  wrapper?.unmount();
  hotkeys?.unregister('save');
  hotkeys?.unregister('archive');
});

function labels() {
  return wrapper.findAll('.lx-hotkey-list-label').map((el) => el.text());
}

async function search(value) {
  const toolbar = wrapper.findComponent(LxToolbar);
  toolbar.vm.$emit('update:searchString', value);
  toolbar.vm.$emit('search', value);
  await nextTick();
}

test('LxHotkeyList filters by label and by keys', async () => {
  hotkeys = useHotkeys();
  hotkeys.register(['save', { name: 'archive', keys: ['alt', 'a'], label: 'Arhivēt' }]);
  wrapper = mount(LxHotkeyList, { props: { id: 'list' }, attachTo: document.body });
  expect(labels()).toEqual(['Saglabāt', 'Arhivēt']);

  await search('arh');
  expect(labels()).toEqual(['Arhivēt']);

  await search('arhivet');
  expect(labels()).toEqual(['Arhivēt']);

  await search('ctrl s');
  expect(labels()).toEqual(['Saglabāt']);

  await search('⌥A');
  expect(labels()).toEqual(['Arhivēt']);

  await search('nekas');
  expect(labels()).toEqual([]);
  expect(wrapper.find('.lx-hotkey-list .lx-empty-state-wrapper').text()).toContain('Nav atrasts');
});

test('LxHotkeyList can hide the search', () => {
  hotkeys = useHotkeys();
  hotkeys.register('save');
  wrapper = mount(LxHotkeyList, { props: { id: 'list', hasSearch: false } });
  expect(wrapper.find('input').exists()).toBe(false);
});

test('LxHotkeyList shows only the given names', () => {
  hotkeys = useHotkeys();
  hotkeys.register(['save', { name: 'archive', keys: ['alt', 'a'], label: 'Arhivēt' }]);
  wrapper = mount(LxHotkeyList, { props: { id: 'list', names: ['archive'] } });
  expect(labels()).toEqual(['Arhivēt']);
});
