import { test, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import LxKeyTip from '@/components/KeyTip.vue';
import { getHotkeyLabels } from '@/utils/hotkeyUtils';

test('LxKeyTip renders each key in a nested kbd', () => {
  const wrapper = mount(LxKeyTip, { props: { value: 'globalSearch' } });
  const keys = wrapper.findAll('kbd.lx-key-tip > kbd.lx-key-tip-key').map((k) => k.text());
  expect(keys).toEqual(getHotkeyLabels('globalSearch'));
  wrapper.unmount();
});

test('LxKeyTip accepts a keys array', () => {
  const wrapper = mount(LxKeyTip, { props: { value: ['F5'] } });
  expect(wrapper.find('.lx-key-tip-key').text()).toBe('F5');
  wrapper.unmount();
});

test('LxKeyTip renders nothing for an unknown hotkey', () => {
  const wrapper = mount(LxKeyTip, { props: { value: 'unknown' } });
  expect(wrapper.find('kbd').exists()).toBe(false);
  wrapper.unmount();
});

test('LxKeyTip shows only the first combination', () => {
  const wrapper = mount(LxKeyTip, { props: { value: 'help' } });
  expect(wrapper.find('.lx-key-tip').text()).toBe('F1');
  wrapper.unmount();
});
