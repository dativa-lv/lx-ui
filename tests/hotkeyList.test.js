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
  hotkeys?.unregister('navItem1');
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
  expect(wrapper.find('.lx-hotkey-list-label .lx-highlight').text()).toBe('Arh');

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

test('LxHotkeyList puts nav item hotkeys in their own group, below the rest', async () => {
  hotkeys = useHotkeys();
  hotkeys.register(['save', { name: 'navItem1', keys: ['alt', '1'], label: 'Sākums' }]);
  wrapper = mount(LxHotkeyList, { props: { id: 'list' }, attachTo: document.body });
  await nextTick();

  expect(labels()).toEqual(['Saglabāt', 'Sākums']);
  const group = wrapper.find('.lx-expander');
  expect(group.text()).toContain('Navigācija');
  expect(group.find('.lx-hotkey-list-label').text()).toBe('Sākums');

  await search('saglab');
  expect(wrapper.find('.lx-expander').exists()).toBe(false);
});

test('LxHotkeyList has no groups without nav item hotkeys', () => {
  hotkeys = useHotkeys();
  hotkeys.register('save');
  wrapper = mount(LxHotkeyList, { props: { id: 'list' } });
  expect(wrapper.find('.lx-expander').exists()).toBe(false);
});
