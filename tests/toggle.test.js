// @ts-nocheck
import { mount } from '@vue/test-utils';
import { describe, test, expect, afterEach } from 'vitest';
import { nextTick } from 'vue';
import LxToggle from '@/components/Toggle.vue';
import useHotkeys from '@/hooks/useHotkeys';

let wrapper;

afterEach(() => {
  if (wrapper) {
    wrapper.unmount();
  }
});

describe('LxToggle', () => {
  test('should be a valid component', () => {
    expect(LxToggle).toBeTruthy();
  });

  describe('Props', () => {
    test('should have the correct default props', () => {
      wrapper = mount(LxToggle);
      const props = wrapper.props();

      expect(props.modelValue).toBe(null);
      expect(props.size).toBe('m');
      expect(props.disabled).toBe(false);
      expect(props.invalid).toBe(false);
      expect(props.invalidationMessage).toBe(null);
      expect(props.readOnly).toBe(false);
      expect(props.tooltip).toBe(null);
    });

    test('should accept provided prop values', () => {
      wrapper = mount(LxToggle, {
        props: {
          id: 'custom-id',
          modelValue: true,
          size: 's',
          disabled: true,
          invalid: true,
          invalidationMessage: 'Custom invalidation message',
          readOnly: true,
          tooltip: 'Custom tooltip',
          texts: {
            valueYes: 'Custom value yes placeholder',
            valueNo: 'Custom value yes placeholder',
          },
        },
      });
      const props = wrapper.props();

      expect(props.id).toBe('custom-id');
      expect(props.id).toBeTypeOf('string');
      expect(props.modelValue).toBe(true);
      expect(props.modelValue).toBeTypeOf('boolean');
      expect(props.size).toBe('s');
      expect(props.size).toBeTypeOf('string');
      expect(props.disabled).toBe(true);
      expect(props.disabled).toBeTypeOf('boolean');
      expect(props.invalid).toBe(true);
      expect(props.invalid).toBeTypeOf('boolean');
      expect(props.invalidationMessage).toBe('Custom invalidation message');
      expect(props.invalidationMessage).toBeTypeOf('string');
      expect(props.readOnly).toBe(true);
      expect(props.readOnly).toBeTypeOf('boolean');
      expect(props.tooltip).toBe('Custom tooltip');
      expect(props.tooltip).toBeTypeOf('string');
      expect(props.texts.valueYes).toBe('Custom value yes placeholder');
      expect(props.texts.valueYes).toBeTypeOf('string');
      expect(props.texts.valueNo).toBe('Custom value yes placeholder');
      expect(props.texts.valueNo).toBeTypeOf('string');
    });
  });
});

test('LxToggle required', () => {
  wrapper = mount(LxToggle, { props: { required: true } });
  expect(wrapper.find('.lx-toggle').attributes('aria-required')).toBe('true');

  wrapper.unmount();
  wrapper = mount(LxToggle);
  expect(wrapper.find('.lx-toggle').attributes('aria-required')).toBeUndefined();
});

describe('LxToggle hotkey', () => {
  const hotkey = { id: 'toggleDark', keys: ['alt', 'd'] };
  const press = () =>
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'd', code: 'KeyD', altKey: true, cancelable: true })
    );

  function mountToggle(props = {}) {
    return mount(LxToggle, {
      props: {
        id: 'dark',
        label: 'Tumšais režīms',
        modelValue: false,
        hotkey,
        'onUpdate:modelValue': (value) => wrapper.setProps({ modelValue: value }),
        ...props,
      },
      attachTo: document.body,
    });
  }

  test('switches the toggle, tells the app and sets aria-keyshortcuts', async () => {
    wrapper = mountToggle();
    expect(wrapper.find('input').attributes('aria-keyshortcuts')).toBe('Alt+D');

    press();
    await nextTick();
    press();
    await nextTick();

    expect(wrapper.emitted('update:modelValue')).toEqual([[true], [false]]);
    expect(wrapper.emitted('hotkeyToggle')).toEqual([
      [{ hotkeyId: 'toggleDark', id: 'dark', label: 'Tumšais režīms', value: true }],
      [{ hotkeyId: 'toggleDark', id: 'dark', label: 'Tumšais režīms', value: false }],
    ]);
  });

  test('does nothing while disabled or read-only', () => {
    wrapper = mountToggle({ disabled: true });
    press();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    wrapper.unmount();

    wrapper = mountToggle({ readOnly: true });
    press();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  test('a display-only hotkey is not registered or run', () => {
    wrapper = mountToggle({ hotkey: { ...hotkey, displayOnly: true } });
    press();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(useHotkeys().isRegistered('toggleDark')).toBe(false);
    expect(wrapper.find('input').attributes('aria-keyshortcuts')).toBe('Alt+D');
  });
});
