// @ts-nocheck
import { mount } from '@vue/test-utils';
import { test, expect, afterEach } from 'vitest';
import LxSteps from '@/components/Steps.vue';

let wrapper;

afterEach(() => wrapper?.unmount());

test('LxSteps fills the slider by idAttribute', () => {
  const items = [
    { key: 'one', name: 'One' },
    { key: 'two', name: 'Two' },
  ];
  wrapper = mount(LxSteps, { props: { items, idAttribute: 'key', modelValue: 'one' } });
  expect(wrapper.find('.lx-steps-filled-slider').attributes('style')).toContain('width: 50%');
});
