// @ts-nocheck
import { test, expect, describe, afterEach, beforeAll, vi } from 'vitest';
import { config, mount } from '@vue/test-utils';
import { ref } from 'vue';
import LxTextInput from '@/components/TextInput.vue';
import * as devUtils from '@/utils/devUtils';
import { setGlobalProperties } from '@/utils/global';

let wrapper;

config.global.stubs = {
  ...config.global.stubs,
  'router-link': true,
};

const nbsp = (text) => text.replaceAll(' ', '\u00a0');

beforeAll(() => import('@/components/autoComplete/AutoCompleteNew.vue'), 30000);

// LxFlag resolves its country name on demand as of this change (the country database is a
// separate chunk), so poll for the label instead of asserting straight after mount.
function expectFlagLabels(...expected) {
  return vi.waitFor(() => {
    const flags = wrapper.find('.lx-input-flag-wrapper').findAll('.lx-flag-image');
    expect(flags.length).toBe(expected.length);
    expected.forEach((name, i) => {
      expect(flags[i].attributes('aria-label')).toContain(name);
    });
  });
}

afterEach(() => {
  if (wrapper) {
    wrapper.unmount();
  }
});

// Testing helper functions
function readOnlyTest(wrp) {
  expect(wrp.find('.lx-text-input-wrapper').exists()).toBe(false);
  expect(wrp.find('.lx-data').exists()).toBe(true);
  expect(wrp.find('.lx-data').text()).toBe('Test model value');
  expect(wrp.find('.lx-data').text()).toBeTypeOf('string', 'number');
  expect(wrp.find('.lx-data .lx-text-input-wrapper .password-mask').exists()).toBe(false);
}

function invalidTest(wrp) {
  expect(wrp.find('.lx-text-input.lx-invalid').isVisible()).toBe(true);
  expect(wrp.find('.lx-invalidation-icon').isVisible()).toBe(true);
  const invalidationMessageElement = wrp.find('.lx-field-wrapper').find('.lx-invalidation-message');
  expect(invalidationMessageElement.isVisible()).toBe(true);
  expect(invalidationMessageElement.text()).toBe('Invalidation Message');
}

function disabledTest(wrp) {
  expect(wrp.props().disabled).toBe(true);
  expect(wrp.find('.lx-text-input').attributes('disabled')).toBeDefined();
}

// Tests
describe('LxTextInput', () => {
  test('should be a valid component', () => {
    expect(LxTextInput).toBeTruthy();
  });

  describe('Props', () => {
    describe('id', () => {
      test('should be string with value', () => {
        wrapper = mount(LxTextInput, {
          props: {
            id: 'Custom id',
          },
        });
        const props = wrapper.props();
        const inputElement = wrapper.find('.lx-text-input').element;

        expect(props.id).toBe('Custom id');
        expect(props.id).toBeTypeOf('string');
        expect(inputElement.id).toBe('Custom id');
        expect(inputElement.id).toBeTypeOf('string');
      });

      test('should be default GUID string when id is not passed', () => {
        wrapper = mount(LxTextInput);
        const props = wrapper.props();

        const inputElement = wrapper.find('.lx-text-input').element;

        expect(props.id).toBe(props.id);
        expect(inputElement.id).toBe(props.id);
        expect(inputElement.id).toBeTypeOf('string');
      });
    });

    describe('modelValue', () => {
      test('should have value with type "string"', () => {
        wrapper = mount(LxTextInput, {
          props: {
            modelValue: 'Custom model value',
          },
        });
        const props = wrapper.props();

        expect(props.modelValue).toBe('Custom model value');
        expect(props.modelValue).toBeTypeOf('string');
      });
    });

    describe('placeholder', () => {
      test('should be string with value', () => {
        wrapper = mount(LxTextInput, {
          props: {
            placeholder: 'Custom placeholder',
          },
        });
        const props = wrapper.props();
        const inputElement = wrapper.find('.lx-text-input').element;

        expect(props.placeholder).toBe('Custom placeholder');
        expect(props.placeholder).toBeTypeOf('string');
        expect(inputElement.placeholder).toBe('Custom placeholder');
        expect(inputElement.placeholder).toBeTypeOf('string');
      });

      test('placeholder with new text', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            placeholder: 'Test text',
          },
        });

        const inputElement = wrapper.find('.lx-text-input').element;
        expect(inputElement.placeholder).toBe('Test text');
        await wrapper.setProps({ placeholder: 'New text' });
        expect(inputElement.placeholder).toBe('New text');
      });
    });

    describe('readOnly', () => {
      test('should be true and modelValue should be displayed', () => {
        wrapper = mount(LxTextInput, {
          props: {
            readOnly: true,
            modelValue: 'Test model value',
          },
        });

        readOnlyTest(wrapper);
      });

      test('elements should be invisible when true and kind is "password"', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            readOnly: true,
            kind: 'password',
            modelValue: 'Test model value',
          },
          global: {
            stubs: ['router-link'],
          },
        });

        expect(wrapper.find('.lx-data').exists()).toBe(false);
        expect(wrapper.find('.lx-text-input-wrapper.password-mask').exists()).toBe(false);
      });

      test('readOnly and kind="password" hides data, password mask, and invalidation message', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            readOnly: true,
            kind: 'password',
            modelValue: 'Test model value',
          },
          global: {
            stubs: ['router-link'],
          },
        });

        expect(wrapper.find('.lx-data').exists()).toBe(false);
        expect(wrapper.find('.lx-text-input-wrapper.password-mask').exists()).toBe(false);
        expect(wrapper.find('.lx-invalidation-message').exists()).toBe(false);
      });

      test('readOnly and kind="default" shows data and hides invalidation message', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            readOnly: true,
            kind: 'default',
            modelValue: 'Test model value',
          },
          global: {
            stubs: ['router-link'],
          },
        });

        expect(wrapper.find('.lx-data').exists()).toBe(true);
        expect(wrapper.find('.lx-invalidation-message').exists()).toBe(false);
      });
    });

    describe('disabled', () => {
      test('should be true and have disabled attribute', () => {
        wrapper = mount(LxTextInput, {
          props: {
            disabled: true,
          },
        });

        disabledTest(wrapper);
      });

      test('invalidation message with icon should be visible when disabled is true', () => {
        wrapper = mount(LxTextInput, {
          props: {
            disabled: true,
            invalid: true,
            invalidationMessage: 'Invalidation Message',
          },
        });

        disabledTest(wrapper);
        invalidTest(wrapper);
      });

      test('disabled with new text', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            disabled: true,
            modelValue: 'one',
          },
        });
        disabledTest(wrapper);
        await wrapper.get('.lx-text-input').setValue('two');
        expect(wrapper.find('.lx-text-input').element.value).toBe('two');
      });
    });

    describe('uppercase', () => {
      test('should provide default value', () => {
        wrapper = mount(LxTextInput);
        const props = wrapper.props();

        expect(props.uppercase).toBe(false);
      });

      test('should have attribute with value', () => {
        wrapper = mount(LxTextInput, {
          props: {
            uppercase: true,
          },
        });
        const props = wrapper.props();

        expect(wrapper.find('.lx-uppercase').exists()).toBe(true);
        expect(props.uppercase).toBe(true);
      });

      test('kind:search - is applied to the search field, v-model keeps typed case', async () => {
        wrapper = mount(LxTextInput, {
          props: { kind: 'search', uppercase: true, modelValue: 'Fallout 4' },
        });
        await vi.waitFor(() => {
          expect(wrapper.find('.lx-search-input').exists()).toBe(true);
        });

        expect(wrapper.find('.lx-uppercase .lx-search-input').exists()).toBe(true);
        expect(wrapper.get('.lx-search-input').element.value).toBe('Fallout 4');
      });
    });

    describe('invalid and invalidationMessage', () => {
      test('should be visible and have invalidation message text', () => {
        wrapper = mount(LxTextInput, {
          props: {
            invalid: true,
            invalidationMessage: 'Invalidation Message',
            modelValue: 'one',
          },
        });

        invalidTest(wrapper);
      });
    });

    describe('maxlength', () => {
      test('should truncate modelValue to maxlength when set', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            maxlength: 3,
            modelValue: '123',
          },
        });
        const props = wrapper.props();

        const inputElement = wrapper.find('.lx-text-input');

        await inputElement.setValue('12345');
        await inputElement.trigger('input');

        await wrapper.vm.$nextTick();
        expect(props.modelValue).toBe('123');
      });

      test('leaves room for thousands separators in integer masks', () => {
        wrapper = mount(LxTextInput, { props: { mask: 'integer', maxlength: 4 } });
        expect(wrapper.find('.lx-text-input').attributes('maxlength')).toBe('4');
        wrapper.unmount();

        wrapper = mount(LxTextInput, { props: { maxlength: 10 } });
        expect(wrapper.find('.lx-text-input').attributes('maxlength')).toBe('10');
      });

      test('decimal - maxlength counts digits only, enforced by the mask', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            mask: 'decimal',
            maxlength: 5,
            scale: 2,
            modelValue: null,
            'onUpdate:modelValue': (value) => wrapper.setProps({ modelValue: value }),
          },
        });

        const input = wrapper.find('.lx-text-input');
        expect(input.attributes('maxlength')).toBeUndefined();

        await input.setValue('123,45');
        expect(input.element.value).toBe('123,45');

        await input.setValue('12345');
        expect(input.element.value).toBe(nbsp('12 345'));
      });
    });

    describe('tooltip', () => {
      test('should have attribute with value', () => {
        wrapper = mount(LxTextInput, {
          props: {
            tooltip: 'Tooltip text',
          },
        });

        expect(wrapper.find('.lx-text-input').attributes('data-lx-tooltip')).toBe('Tooltip text');
      });

      test('tooltip with new text', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            tooltip: 'Tooltip text',
          },
        });

        expect(wrapper.find('.lx-text-input').attributes('data-lx-tooltip')).toBe('Tooltip text');
        await wrapper.setProps({ tooltip: 'New tooltip text' });
        expect(wrapper.find('.lx-text-input').attributes('data-lx-tooltip')).toBe(
          'New tooltip text'
        );
      });
    });

    describe('mask', () => {
      test('default', () => {
        wrapper = mount(LxTextInput, {
          props: {
            mask: 'default',
            modelValue: 'One',
          },
        });

        const inputElement = wrapper.find('.lx-text-input').element;
        expect(inputElement.value).toBe('One');
      });

      test('time', () => {
        wrapper = mount(LxTextInput, {
          props: {
            mask: 'time',
            modelValue: '1455',
          },
        });

        const inputElement = wrapper.find('.lx-text-input').element;
        expect(inputElement.value).toBe('14:55');
      });

      test('personCodeLv', () => {
        wrapper = mount(LxTextInput, {
          props: {
            mask: 'personCodeLv',
            modelValue: '12345612345',
          },
        });

        const inputElement = wrapper.find('.lx-text-input').element;
        expect(inputElement.value).toBe('123456-12345');
      });

      test('newbornId', () => {
        wrapper = mount(LxTextInput, {
          props: {
            mask: 'newbornId',
            modelValue: '1122334455612345678',
          },
        });

        const inputElement = wrapper.find('.lx-text-input').element;
        expect(inputElement.value).toBe('11223344556/12345678');
      });

      test('currency', () => {
        wrapper = mount(LxTextInput, {
          props: {
            mask: 'currency',
            modelValue: '1234',
          },
        });

        const inputElement = wrapper.find('.lx-text-input').element;
        expect(inputElement.value).toBe(nbsp('12,34 €'));
      });

      test('currency - groups thousands with spaces', () => {
        wrapper = mount(LxTextInput, {
          props: { mask: 'currency', modelValue: 100000000 },
        });

        expect(wrapper.find('.lx-text-input').element.value).toBe(nbsp('100 000 000,00 €'));
      });

      test('currency - does not group four integer digits', () => {
        wrapper = mount(LxTextInput, {
          props: { mask: 'currency', modelValue: 9876 },
        });

        expect(wrapper.find('.lx-text-input').element.value).toBe(nbsp('9876,00 €'));
      });

      test('currency - groups from five integer digits', () => {
        wrapper = mount(LxTextInput, {
          props: { mask: 'currency', modelValue: 10123 },
        });

        expect(wrapper.find('.lx-text-input').element.value).toBe(nbsp('10 123,00 €'));
      });

      test('currency - readOnly does not group four integer digits', () => {
        wrapper = mount(LxTextInput, {
          props: { mask: 'currency', readOnly: true, modelValue: '9876' },
        });

        expect(wrapper.find('.lx-data').text()).toBe(nbsp('9876,00 €'));
      });

      test('integer - groups from five digits', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            mask: 'integer',
            modelValue: null,
            'onUpdate:modelValue': (value) => wrapper.setProps({ modelValue: value }),
          },
        });

        const input = wrapper.find('.lx-text-input');
        await input.setValue('9876');
        expect(input.element.value).toBe('9876');

        await input.setValue('1234567');
        expect(input.element.value).toBe(nbsp('1 234 567'));
        const emitted = wrapper.emitted()['update:modelValue'];
        expect(emitted[emitted.length - 1]).toEqual(['1234567']);
      });

      test.each([
        ['integer', '1234567', '19 234 567'],
        ['decimal', '1234567,89', '19 234 567,89'],
      ])(
        '%s - keeps the caret when editing inside a grouped number',
        async (mask, typed, edited) => {
          wrapper = mount(LxTextInput, {
            attachTo: document.body,
            props: {
              mask,
              modelValue: null,
              'onUpdate:modelValue': (value) => wrapper.setProps({ modelValue: value }),
            },
          });

          const input = wrapper.find('.lx-text-input');
          await input.setValue(typed);
          const { element } = input;
          element.focus();
          element.setSelectionRange(1, 1);
          await input.trigger('keydown');

          element.value = `${element.value[0]}9${element.value.slice(1)}`;
          element.setSelectionRange(2, 2);
          await input.trigger('input');

          expect(element.value).toBe(nbsp(edited));
          expect(element.selectionStart).toBe(2);
        }
      );

      test('decimal - groups integer part from five digits', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            mask: 'decimal',
            modelValue: null,
            'onUpdate:modelValue': (value) => wrapper.setProps({ modelValue: value }),
          },
        });

        const input = wrapper.find('.lx-text-input');
        await input.setValue('9876,5');
        expect(input.element.value).toBe('9876,5');

        await input.setValue('12345,67');
        expect(input.element.value).toBe(nbsp('12 345,67'));
        const emitted = wrapper.emitted()['update:modelValue'];
        expect(emitted[emitted.length - 1]).toEqual(['12345.67']);
      });

      test('integer and decimal - readOnly groups from five digits', () => {
        wrapper = mount(LxTextInput, {
          props: { mask: 'integer', readOnly: true, modelValue: '-1234567' },
        });
        expect(wrapper.find('.lx-data').text()).toBe(nbsp('-1 234 567'));
        wrapper.unmount();

        wrapper = mount(LxTextInput, {
          props: { mask: 'decimal', readOnly: true, modelValue: '9876.5' },
        });
        expect(wrapper.find('.lx-data').text()).toBe('9876,50');
        wrapper.unmount();

        wrapper = mount(LxTextInput, {
          props: { mask: 'decimal', readOnly: true, modelValue: '12345.67' },
        });
        expect(wrapper.find('.lx-data').text()).toBe(nbsp('12 345,67'));
      });

      test('decimal - readOnly pads fractions to scale and leaves whole numbers unpadded', () => {
        const readOnly = (props) =>
          mount(LxTextInput, { props: { mask: 'decimal', readOnly: true, ...props } })
            .find('.lx-data')
            .text();

        expect(readOnly({ modelValue: 12345.6 })).toBe(nbsp('12 345,60'));
        expect(readOnly({ modelValue: '1.5', scale: 3 })).toBe('1,500');
        expect(readOnly({ modelValue: 12345 })).toBe(nbsp('12 345'));
        expect(readOnly({ modelValue: '-0.5' })).toBe('-0,50');
      });

      test('decimal - readOnly follows scale and keeps a stored minus', () => {
        [
          [0, '-4'],
          [2, '-4,32'],
          [5, '-4,32109'],
        ].forEach(([scale, expected]) => {
          wrapper = mount(LxTextInput, {
            props: { mask: 'decimal', scale, readOnly: true, modelValue: -4.32109 },
          });
          expect(wrapper.find('.lx-data').text()).toBe(expected);
          wrapper.unmount();
        });
      });

      test('currency - custom currency code', () => {
        wrapper = mount(LxTextInput, {
          props: { mask: 'currency', options: { currency: 'USD' }, modelValue: 1234.5 },
        });

        expect(wrapper.find('.lx-text-input').element.value).toBe(nbsp('1234,50 $'));
      });

      test('currency - readOnly groups thousands and uses custom currency', () => {
        wrapper = mount(LxTextInput, {
          props: {
            mask: 'currency',
            options: { currency: 'GBP' },
            readOnly: true,
            modelValue: '-1234567.891',
          },
        });

        expect(wrapper.find('.lx-data').text()).toBe(nbsp('-1 234 567,89 £'));
      });

      test('separators follow the global locale', async () => {
        setGlobalProperties({ locale: { locale: 'en-US' } });
        try {
          const readOnly = (props) =>
            mount(LxTextInput, { props: { readOnly: true, ...props } })
              .find('.lx-data')
              .text();

          expect(readOnly({ mask: 'integer', modelValue: '1234' })).toBe('1,234');
          expect(readOnly({ mask: 'decimal', modelValue: '1234567.89' })).toBe('1,234,567.89');
          expect(readOnly({ mask: 'currency', modelValue: 1234.5 })).toBe('€1,234.50');

          wrapper = mount(LxTextInput, { props: { mask: 'currency', modelValue: 1234.5 } });
          expect(wrapper.find('.lx-text-input').element.value).toBe('€1,234.50');
          wrapper.unmount();

          wrapper = mount(LxTextInput, {
            props: {
              mask: 'decimal',
              modelValue: null,
              'onUpdate:modelValue': (value) => wrapper.setProps({ modelValue: value }),
            },
          });
          const input = wrapper.find('.lx-text-input');
          await input.setValue('1234567.89');
          expect(input.element.value).toBe('1,234,567.89');
          const emitted = wrapper.emitted()['update:modelValue'];
          expect(emitted[emitted.length - 1]).toEqual(['1234567.89']);
        } finally {
          setGlobalProperties({});
        }
      });

      test('currency - readOnly defaults to euro', () => {
        wrapper = mount(LxTextInput, {
          props: { mask: 'currency', readOnly: true, modelValue: 12.3 },
        });

        expect(wrapper.find('.lx-data').text()).toBe(nbsp('12,30 €'));
      });

      test('currency - grouped value emits unformatted number', async () => {
        wrapper = mount(LxTextInput, {
          props: { mask: 'currency', modelValue: 0 },
        });

        await wrapper.find('.lx-text-input').setValue('1 234 567,89 €');

        const emitted = wrapper.emitted()['update:modelValue'];
        expect(emitted[emitted.length - 1]).toEqual(['1234567.89']);
      });

      test('currency - maxlength limits typed value', async () => {
        wrapper = mount(LxTextInput, {
          props: { mask: 'currency', modelValue: 0, maxlength: 3 },
        });

        const input = wrapper.find('.lx-text-input');
        await input.setValue('12,00 €');
        await input.setValue('1 234,00 €');

        expect(input.element.value).toBe(nbsp('12,00 €'));
      });

      test('default > time', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            mask: 'default',
            modelValue: 'One',
          },
        });

        const inputElement = wrapper.find('.lx-text-input').element;
        expect(inputElement.value).toBe('One');
        await wrapper.setProps({ mask: 'time' });
        expect(inputElement.value).toBe('__:__');
      });

      test('time > default', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            mask: 'time',
            modelValue: '1455',
          },
        });

        const inputElement = wrapper.find('.lx-text-input').element;
        expect(inputElement.value).toBe('14:55');
        await wrapper.setProps({ mask: 'default' });
        expect(inputElement.value).toBe('1455');
      });

      test('time > personCodeLv', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            mask: 'time',
            modelValue: '1455',
          },
        });

        const inputElement = wrapper.find('.lx-text-input').element;
        expect(inputElement.value).toBe('14:55');
        await wrapper.setProps({ mask: 'personCodeLv' });
        expect(inputElement.value).toBe('1455');
      });

      test('personCodeLv > time', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            mask: 'personCodeLv',
            modelValue: 'a12345612345',
          },
        });

        const inputElement = wrapper.find('.lx-text-input').element;
        expect(inputElement.value).toBe('123456-12345');
        await wrapper.setProps({ mask: 'time' });
        expect(inputElement.value).toBe('12:34');
      });

      test('personCodeLv > default', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            mask: 'personCodeLv',
            modelValue: 'a23456123456',
          },
        });

        const inputElement = wrapper.find('.lx-text-input').element;
        expect(inputElement.value).toBe('234561-23456');
        await wrapper.setProps({ mask: 'default' });
        expect(inputElement.value).toBe('23456123456');
      });

      test('default > personCodeLv', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            mask: 'default',
            modelValue: '123456a89123456789',
          },
        });

        const inputElement = wrapper.find('.lx-text-input').element;
        expect(inputElement.value).toBe('123456a89123456789');
        await wrapper.setProps({ mask: 'personCodeLv' });
        expect(inputElement.value).toBe('123456-89123');
      });

      test('default > integer', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            mask: 'default',
            modelValue: 'one1two2three3',
          },
        });

        const inputElement = wrapper.find('.lx-text-input').element;
        expect(inputElement.value).toBe('one1two2three3');
        await wrapper.setProps({ mask: 'integer' });
        expect(inputElement.value).toBe('123');
      });

      test('default > decimal', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            mask: 'default',
            modelValue: 'one1,1',
          },
        });

        const inputElement = wrapper.find('.lx-text-input').element;
        expect(inputElement.value).toBe('one1,1');
        await wrapper.setProps({ mask: 'decimal' });
        expect(inputElement.value).toBe('1,1');
      });

      test('default > newbornId', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            mask: 'default',
            modelValue: 'one123456789123456789123456789',
          },
        });

        const inputElement = wrapper.find('.lx-text-input').element;
        expect(inputElement.value).toBe('one123456789123456789123456789');
        await wrapper.setProps({ mask: 'newbornId' });
        expect(inputElement.value).toBe('12345678912/345678912345');
      });

      test('default > gpslat', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            mask: 'default',
            modelValue: 'one12,0123456789',
          },
        });

        const inputElement = wrapper.find('.lx-text-input').element;
        expect(inputElement.value).toBe('one12,0123456789');
        await wrapper.setProps({ mask: 'gpslat' });
        expect(inputElement.value).toBe('12,01');
      });

      test('default > gpslon', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            mask: 'default',
            modelValue: 'qwert78zxcv9',
          },
        });

        const inputElement = wrapper.find('.lx-text-input').element;
        expect(inputElement.value).toBe('qwert78zxcv9');
        await wrapper.setProps({ mask: 'gpslon' });
        expect(inputElement.value).toBe('78');
      });
    });

    describe('scale', () => {
      test('should have default value as number', () => {
        wrapper = mount(LxTextInput);
        const props = wrapper.props();

        expect(props.scale).toBe(2);
        expect(props.scale).toBeTypeOf('number');
      });

      test('should accept provided value as number', () => {
        wrapper = mount(LxTextInput, {
          props: {
            scale: 5,
          },
        });
        const props = wrapper.props();

        expect(props.scale).toBe(5);
        expect(props.scale).toBeTypeOf('number');
      });

      test('should accept provided value as string', () => {
        wrapper = mount(LxTextInput, {
          props: {
            scale: '7',
          },
        });
        const props = wrapper.props();

        expect(props.scale).toBe('7');
        expect(props.scale).toBeTypeOf('string');
      });
    });

    describe('signed', () => {
      test('should have default value as boolean', () => {
        wrapper = mount(LxTextInput);
        const props = wrapper.props();

        expect(props.signed).toBe(false);
        expect(props.signed).toBeTypeOf('boolean');
      });

      test('should accept provided value as boolean', () => {
        wrapper = mount(LxTextInput, {
          props: {
            signed: true,
          },
        });
        const props = wrapper.props();

        expect(props.signed).toBe(true);
        expect(props.signed).toBeTypeOf('boolean');
      });
    });

    describe('kind', () => {
      test('kind:default - input wrapper should exist', () => {
        wrapper = mount(LxTextInput, {
          props: {
            kind: 'default',
            modelValue: 'Custom model value',
          },
        });
        const props = wrapper.props();

        expect(props.kind).toBe('default');
        expect(props.kind).toBeTypeOf('string');
        expect(props.modelValue).toBe('Custom model value');
        expect(props.modelValue).toBeTypeOf('string');
        expect(wrapper.find('.lx-input-wrapper').exists()).toBe(true);
      });

      test('kind:search - renders LxAutoComplete search with the model value as text', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            kind: 'search',
            modelValue: 'Custom model value',
          },
        });
        const props = wrapper.props();

        expect(props.kind).toBe('search');
        expect(props.modelValue).toBe('Custom model value');
        await vi.waitFor(() => {
          expect(wrapper.find('[data-component="lx-auto-complete"]').exists()).toBe(true);
        });
        const searchInput = wrapper.get('.lx-text-input.lx-search-input');
        expect(searchInput.element.value).toBe('Custom model value');
        expect(searchInput.attributes('role')).toBe('searchbox');
        expect(
          wrapper
            .find('[data-component="lx-text-input"] [data-component="lx-auto-complete"]')
            .exists()
        ).toBe(true);
        expect(JSON.parse(wrapper.attributes('data-state')).kind).toBe('search');
      });

      test('kind:search - typing updates v-model right away', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            kind: 'search',
            modelValue: null,
            'onUpdate:modelValue': (value) => wrapper.setProps({ modelValue: value }),
          },
        });
        await vi.waitFor(() => {
          expect(wrapper.find('.lx-search-input').exists()).toBe(true);
        });

        await wrapper.get('.lx-search-input').setValue('wit');

        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['wit']);
        expect(wrapper.props('modelValue')).toBe('wit');
      });

      test('kind:search - clear button empties v-model', async () => {
        wrapper = mount(LxTextInput, {
          props: {
            kind: 'search',
            modelValue: 'witcher',
            'onUpdate:modelValue': (value) => wrapper.setProps({ modelValue: value }),
          },
        });
        await vi.waitFor(() => {
          expect(wrapper.find('.lx-search-input').exists()).toBe(true);
        });

        await wrapper.get('.lx-button').trigger('click');

        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['']);
        expect(wrapper.get('.lx-search-input').element.value).toBe('');
        expect(wrapper.find('.lx-button').exists()).toBe(false);
      });

      test('kind:search - maxlength limits the search text', async () => {
        wrapper = mount(LxTextInput, {
          props: { kind: 'search', maxlength: 5 },
        });
        await vi.waitFor(() => {
          expect(wrapper.find('.lx-search-input').exists()).toBe(true);
        });

        expect(wrapper.get('.lx-search-input').attributes('maxlength')).toBe('5');
      });

      test('kind:search - focus requested before load is applied once loaded', async () => {
        wrapper = mount(LxTextInput, {
          props: { kind: 'search' },
          attachTo: document.body,
        });

        wrapper.vm.focus();

        await vi.waitFor(() => {
          const searchInput = wrapper.find('.lx-search-input');
          expect(searchInput.exists()).toBe(true);
          expect(document.activeElement).toBe(searchInput.element);
        });
      });

      function mountMaskedSearch(props) {
        wrapper = mount(LxTextInput, {
          props: {
            kind: 'search',
            modelValue: null,
            'onUpdate:modelValue': (value) => wrapper.setProps({ modelValue: value }),
            ...props,
          },
          global: {
            stubs: ['router-link'],
          },
        });
        return vi.waitFor(() => {
          expect(wrapper.find('.lx-search-input').exists()).toBe(true);
        });
      }

      test('kind:search - personCodeLv mask formats typed text, v-model is unmasked', async () => {
        await mountMaskedSearch({ mask: 'personCodeLv' });
        const input = wrapper.get('.lx-search-input');

        await input.setValue('0102ab0320102');

        expect(input.element.value).toBe('010203-20102');
        expect(wrapper.props('modelValue')).toBe('01020320102');
        expect(input.attributes('inputmode')).toBe('numeric');
      });

      test('kind:search - personCodeLv mask shows an external value masked', async () => {
        await mountMaskedSearch({ mask: 'personCodeLv', modelValue: '01020320102' });

        expect(wrapper.get('.lx-search-input').element.value).toBe('010203-20102');
      });

      test('kind:search - decimal mask with convertToString false gives a number', async () => {
        await mountMaskedSearch({ mask: 'decimal', convertToString: false });
        const input = wrapper.get('.lx-search-input');

        await input.setValue('12,75');

        expect(input.element.value).toBe('12,75');
        expect(wrapper.props('modelValue')).toBe(12.75);
      });

      test('kind:search - integer mask rejects letters', async () => {
        await mountMaskedSearch({ mask: 'integer' });
        const input = wrapper.get('.lx-search-input');

        await input.setValue('12a3');

        expect(input.element.value).toBe('123');
        expect(wrapper.props('modelValue')).toBe('123');
      });

      test('kind:search - external null stays null', async () => {
        await mountMaskedSearch({ mask: 'personCodeLv', modelValue: '01020320102' });

        await wrapper.setProps({ modelValue: null });

        expect(wrapper.get('.lx-search-input').element.value).toBe('');
        expect(wrapper.emitted('update:modelValue')).toBeUndefined();
      });

      test('kind:search - currency mask is ignored with a dev warning', async () => {
        const logWarnSpy = vi.spyOn(devUtils, 'logWarn').mockImplementation(() => {});

        try {
          await mountMaskedSearch({ id: 'price', mask: 'currency' });
          const input = wrapper.get('.lx-search-input');

          await input.setValue('12abc');

          expect(input.element.value).toBe('12abc');
          expect(wrapper.findAll('input')).toHaveLength(1);
          expect(logWarnSpy).toHaveBeenCalledWith(
            'LxTextInput [price]: mask "currency" is not supported with kind "search" and is ignored',
            undefined
          );
        } finally {
          logWarnSpy.mockRestore();
        }
      });

      test('kind:password - input type should be "password"', () => {
        wrapper = mount(LxTextInput, {
          props: {
            kind: 'password',
            modelValue: 'Custom model value',
          },
          global: {
            stubs: ['router-link'],
          },
        });
        const props = wrapper.props();
        const inputElement = wrapper.find('.lx-text-input').element;

        expect(props.kind).toBe('password');
        expect(props.kind).toBeTypeOf('string');
        expect(props.modelValue).toBe('Custom model value');
        expect(props.modelValue).toBeTypeOf('string');
        expect(inputElement.type).toBe('password');
        expect(wrapper.find('.lx-button.lx-button-ghost.lx-button-icon-only').exists()).toBe(true);
      });
    });
  });

  describe('Emits', () => {
    test('should emit event after mask prop changes', async () => {
      wrapper = mount(LxTextInput, {
        props: {
          mask: 'default',
          modelValue: 'one1234',
        },
      });

      const inputElement = wrapper.find('.lx-text-input').element;
      expect(inputElement.value).toBe('one1234');

      await wrapper.setProps({ mask: 'currency' });

      expect(wrapper.emitted()['update:modelValue']).toBeTruthy();

      const emitted = wrapper.emitted()['update:modelValue'];
      const lastEmittedValue = emitted[emitted.length - 1];
      expect(lastEmittedValue).toEqual(['12.34']);
    });

    test('should emit number when convertToString is false', async () => {
      wrapper = mount(LxTextInput, {
        props: {
          modelValue: 777,
          mask: 'integer',
          convertToString: false,
        },
      });

      expect(wrapper.props().modelValue).toBe(777);
      expect(wrapper.props().modelValue).toBeTypeOf('number');

      const input = wrapper.find('.lx-text-input');
      await input.setValue('888');

      expect(wrapper.emitted()['update:modelValue']).toBeTruthy();
      const emitted = wrapper.emitted()['update:modelValue'];

      expect(emitted[0][0]).toEqual(888);
      expect(typeof emitted[0][0]).toBe('number');
    });

    test('should emit string when convertToString is true', async () => {
      wrapper = mount(LxTextInput, {
        props: {
          modelValue: 777,
          mask: 'integer',
          convertToString: true,
        },
      });

      expect(wrapper.props().modelValue).toBe(777);
      expect(typeof wrapper.props().modelValue).toBe('number');

      const input = wrapper.find('input');
      await input.setValue('888');

      expect(wrapper.emitted()['update:modelValue']).toBeTruthy();
      const emitted = wrapper.emitted()['update:modelValue'];

      expect(emitted[0][0]).toEqual('888');
      expect(typeof emitted[0][0]).toBe('string');
    });
  });
});

test('LxTextInput email mask', async () => {
  wrapper = mount(LxTextInput, {
    props: {
      mask: 'email',
    },
  });
  const input = wrapper.find('.lx-text-input').element;
  expect(input.inputMode).toBe('email');
  await wrapper.setProps({ mask: 'decimal' });
  expect(input.inputMode).toBe('decimal');
});

test('LxTextInput numeric mask', async () => {
  wrapper = mount(LxTextInput, {
    props: {
      mask: 'default',
      modelValue: 'test test1234',
    },
  });
  const input = wrapper.find('.lx-text-input').element;
  await wrapper.setProps({ mask: 'numeric' });
  expect(input.value).toBe('1234');
});

test('LxTextInput numeric mask 2', async () => {
  wrapper = mount(LxTextInput, {
    props: {
      mask: 'default',
      modelValue: 'aa001234',
    },
  });
  const input = wrapper.find('.lx-text-input').element;
  expect(input.value).toBe('aa001234');
  await wrapper.setProps({ mask: 'numeric' });
  expect(input.value).toBe('001234');
  await wrapper.setProps({ mask: 'integer' });
  expect(input.value).toBe('1234');
});

test('LxTextInput phone kind', async () => {
  wrapper = mount(LxTextInput, {
    props: {
      kind: 'phone',
      modelValue: '+372',
    },
  });

  // LxFlag is loaded on demand, so poll before asserting on the rendered flag.
  await expectFlagLabels('Igaunija');
  expect(wrapper.find('.lx-input-flag-wrapper').find('.lx-flag').exists()).toBe(true);
});

test('LxTextInput phone kind - two flags', async () => {
  wrapper = mount(LxTextInput, {
    props: {
      kind: 'phone',
      modelValue: '+1',
    },
  });

  await expectFlagLabels('Amerikas Savienotās Valstis', 'Kanāda');
});

test('LxTextInput phone kind - default value', async () => {
  wrapper = mount(LxTextInput, {
    props: {
      kind: 'phone',
      modelValue: '22222222',
    },
  });

  await expectFlagLabels('Latvija');
});

test('LxTextInput phone kind - changed default value', async () => {
  wrapper = mount(LxTextInput, {
    props: {
      kind: 'phone',
      modelValue: '22222222',
      options: {
        phone: 'IT',
      },
    },
  });

  await expectFlagLabels('Itālija');
});

test('LxTextInput phone kind - longest possible match', async () => {
  wrapper = mount(LxTextInput, {
    props: {
      kind: 'phone',
      modelValue: '+1',
    },
  });

  await expectFlagLabels('Amerikas Savienotās Valstis', 'Kanāda');
  let flag;
  await wrapper.setProps({ modelValue: '+1-2' });
  flag = wrapper.find('.lx-input-flag-wrapper').findAll('.lx-flag');
  expect(flag.length).toBe(2);
  await wrapper.setProps({ modelValue: '+1-26' });
  flag = wrapper.find('.lx-input-flag-wrapper').findAll('.lx-flag');
  expect(flag.length).toBe(2);
  await wrapper.setProps({ modelValue: '+1-268' });
  await expectFlagLabels('Antigva un Barbuda');
});

describe('LxTextInput required', () => {
  test('required prop sets aria-required on the input', () => {
    wrapper = mount(LxTextInput, { props: { required: true } });
    expect(wrapper.find('.lx-text-input').attributes('aria-required')).toBe('true');
  });

  test('aria-required is omitted by default', () => {
    wrapper = mount(LxTextInput);
    expect(wrapper.find('.lx-text-input').attributes('aria-required')).toBeUndefined();
  });

  test('required prop sets aria-required on the currency input', () => {
    wrapper = mount(LxTextInput, { props: { modelValue: '', mask: 'currency', required: true } });
    expect(wrapper.find('.lx-text-input').attributes('aria-required')).toBe('true');
  });
});

describe('LxTextInput required precedence', () => {
  test('required false wins over a required LxRow', () => {
    wrapper = mount(LxTextInput, {
      props: { required: false },
      global: { provide: { rowRequired: ref(true) } },
    });
    expect(wrapper.find('.lx-text-input').attributes('aria-required')).toBeUndefined();
  });

  test('an unset required falls back to the row value', () => {
    wrapper = mount(LxTextInput, {
      global: { provide: { rowRequired: ref(true) } },
    });
    expect(wrapper.find('.lx-text-input').attributes('aria-required')).toBe('true');
  });
});
