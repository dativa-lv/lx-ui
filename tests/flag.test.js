// @ts-nocheck
import { mount } from '@vue/test-utils';
import { test, expect, afterEach } from 'vitest';
import LxFlag from '@/components/Flag.vue';

let wrapper;

afterEach(() => {
  if (wrapper) {
    wrapper.unmount();
  }
});

test('LxFlag renders a flag from a country code', () => {
  wrapper = mount(LxFlag, { props: { value: 'lv' } });
  const root = wrapper.find('.lx-flag');
  expect(root.classes()).toContain('lx-flag-m');
  expect(root.classes()).toContain('lx-flag-image-only');
  expect(wrapper.find('.lx-flag-image').attributes('role')).toBe('img');
  expect(wrapper.find('.lx-flag-text').exists()).toBe(false);
});

test('LxFlag maps size to a size class', () => {
  wrapper = mount(LxFlag, { props: { value: 'lv', size: 's' } });
  expect(wrapper.find('.lx-flag').classes()).toContain('lx-flag-s');
});

test('LxFlag renders a flag and a name from an object', () => {
  wrapper = mount(LxFlag, { props: { value: { id: 'lv', name: 'Latvia' } } });
  const root = wrapper.find('.lx-flag');
  expect(root.classes()).not.toContain('lx-flag-image-only');
  expect(root.classes()).not.toContain('lx-flag-text-only');
  expect(wrapper.find('.lx-flag-image').attributes('aria-label')).toBe('Latvia');
  expect(wrapper.find('.lx-flag-text').text()).toBe('Latvia');
});

test('LxFlag uses custom id and name attributes', () => {
  wrapper = mount(LxFlag, {
    props: { value: { code: 'ee', label: 'Estonia' }, idAttribute: 'code', nameAttribute: 'label' },
  });
  expect(wrapper.find('.lx-flag-image').exists()).toBe(true);
  expect(wrapper.find('.lx-flag-text').text()).toBe('Estonia');
});

test('LxFlag renders empty value when there is a name but no code', () => {
  wrapper = mount(LxFlag, {
    props: { value: { id: ' ', name: 'Unknown' }, texts: { emptyValue: 'None' } },
  });
  expect(wrapper.find('.lx-flag').exists()).toBe(false);
  expect(wrapper.text()).toContain('None');
  expect(wrapper.text()).not.toContain('Unknown');
});

test('LxFlag title wins over the name for the accessible name', () => {
  wrapper = mount(LxFlag, { props: { value: { id: 'lv', name: 'Latvia' }, title: 'Home' } });
  expect(wrapper.find('.lx-flag-image').attributes('aria-label')).toBe('Home');
});

test('LxFlag renders empty value when there is no code and no name', () => {
  wrapper = mount(LxFlag, { props: { value: {}, texts: { emptyValue: 'None' } } });
  expect(wrapper.find('.lx-flag').exists()).toBe(false);
  expect(wrapper.text()).toContain('None');
});

test('LxFlag renders empty value for an empty string', () => {
  wrapper = mount(LxFlag, { props: { value: '' } });
  expect(wrapper.find('.lx-flag').exists()).toBe(false);
});

test('LxFlag keeps its root with and without a value', async () => {
  wrapper = mount(LxFlag, { props: { id: 'flag', value: 'lv' } });
  const root = wrapper.element;
  await wrapper.setProps({ value: null });
  expect(wrapper.element).toBe(root);
  expect(wrapper.attributes()).toMatchObject({ id: 'flag', 'data-component': 'lx-flag' });
  expect(wrapper.find('[data-component="lx-empty-value"]').attributes('data-id')).toBe(
    'flag-empty-value'
  );
});
