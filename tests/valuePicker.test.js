import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { config, flushPromises, mount } from '@vue/test-utils';
import LxValuePicker from '@/components/ValuePicker.vue';
import LxValuePickerDefault from '@/components/valuePickers/Default.vue';
import { h } from 'vue';
import LxForm from '@/components/forms/Form.vue';
import LxRow from '@/components/forms/Row.vue';

config.global.stubs = { ...config.global.stubs, 'router-link': true };

// LxToolbar loads LxTextInput with defineAsyncComponent; pre-warm the module for these suites.
beforeAll(() => import('@/components/TextInput.vue'));

let wrapper;

beforeEach(() => {
  const el = document.createElement('div');
  el.id = 'poppers';
  document.body.appendChild(el);
});

afterEach(() => {
  document.body.innerHTML = '';
  if (wrapper) {
    wrapper.unmount();
  }
});

test('LxValuePicker default', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'default',
    },
  });
  expect(wrapper.find('.lx-value-picker-default-wrapper').exists()).toBe(true);
});

test('LxValuePicker dropdown', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'dropdown',
      modelValue: 'one',
    },
  });

  expect(wrapper.find('.lx-dropdown-default').exists()).toBe(true);
});

test('LxValuePicker tiles', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tiles',
    },
  });
  expect(wrapper.find('.lx-value-picker-tile-wrapper').exists()).toBe(true);
});

test('LxValuePicker tags', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tags',
    },
  });
  expect(wrapper.find('.lx-value-picker-tags').exists()).toBe(true);
});

test('LxValuePicker default items count', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'default',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
        { id: 'three', name: 'Three' },
      ],
    },
  });

  expect(wrapper.findAll('.lx-value-picker-default-item').length).toBe(3);
});

test('LxValuePicker default items labels', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'default',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
        { id: 'three', name: 'Three' },
      ],
    },
  });
  const items = wrapper.findAll('.lx-value-picker-default-item');
  expect(items.length).toBe(3);
  expect(items[0].find('.lx-value-picker-default-item-label').text()).toBe('One');
  expect(items[1].find('.lx-value-picker-default-item-label').text()).toBe('Two');
  expect(items[2].find('.lx-value-picker-default-item-label').text()).toBe('Three');
});

test('LxValuePicker dropdown items labels', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'default',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
        { id: 'three', name: 'Three' },
      ],
    },
  });
  const items = wrapper.findAll('.lx-value-picker-default-item');
  expect(items[0].find('.lx-value-picker-default-item-label').text()).toBe('One');
  expect(items[1].find('.lx-value-picker-default-item-label').text()).toBe('Two');
  expect(items[2].find('.lx-value-picker-default-item-label').text()).toBe('Three');
});

test('LxValuePicker tags items labels', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tags',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
        { id: 'three', name: 'Three' },
      ],
    },
  });
  const items = wrapper.find('.lx-value-picker-tags').findAll('.lx-tag');
  expect(items.length).toBe(3);
  expect(items[0].text()).toBe('One');
  expect(items[1].text()).toBe('Two');
  expect(items[2].text()).toBe('Three');
});

test('LxValuePicker tags single-select radio group ARIA', () => {
  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tags',
      selectionKind: 'single',
      modelValue: 'two',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
        { id: 'three', name: 'Three' },
      ],
    },
  });

  // Container is exposed as a radio group
  expect(wrapper.find('.lx-tag-set[role="radiogroup"]').exists()).toBe(true);

  const items = wrapper.find('.lx-value-picker-tags').findAll('.lx-tag');
  expect(items.every((item) => item.attributes('role') === 'radio')).toBe(true);

  // aria-checked reflects the selected item
  expect(items[1].attributes('aria-checked')).toBe('true');

  // Roving tabindex: only the checked radio is focusable
  expect(items[0].attributes('tabindex')).toBe('-1');
  expect(items[1].attributes('tabindex')).toBe('0');
  expect(items[2].attributes('tabindex')).toBe('-1');
});

test('LxValuePicker tags single-select standalone=false makes every radio focusable', () => {
  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tags',
      selectionKind: 'single',
      modelValue: 'two',
      standalone: false,
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
        { id: 'three', name: 'Three' },
      ],
    },
  });

  const items = wrapper.find('.lx-value-picker-tags').findAll('.lx-tag');

  // standalone=false: every radio item is its own tab stop, like checkboxes
  expect(items[0].attributes('tabindex')).toBe('0');
  expect(items[1].attributes('tabindex')).toBe('0');
  expect(items[2].attributes('tabindex')).toBe('0');
});

test('LxValuePicker tags single-select standalone=false disables arrow key navigation', async () => {
  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tags',
      selectionKind: 'single',
      modelValue: 'two',
      standalone: false,
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
        { id: 'three', name: 'Three' },
      ],
    },
  });

  const items = wrapper.find('.lx-value-picker-tags').findAll('.lx-tag');

  // With standalone=false, arrow keys no longer move selection - only Tab/click/space/enter do
  await items[1].trigger('keydown.right');
  await items[1].trigger('keydown.down');
  await items[1].trigger('keydown.left');
  await items[1].trigger('keydown.up');
  expect(wrapper.emitted('update:modelValue')).toBeUndefined();

  // Space still selects, like a checkbox
  await items[2].trigger('keydown.space');
  expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['three']);
});

test('LxValuePicker tags single-select arrow navigation selects', async () => {
  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tags',
      selectionKind: 'single',
      modelValue: 'two',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
        { id: 'three', name: 'Three' },
      ],
    },
  });

  let items = wrapper.find('.lx-value-picker-tags').findAll('.lx-tag');

  // ArrowRight moves selection to the next item
  await items[1].trigger('keydown.right');
  expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['three']);

  // ArrowRight from the last item wraps to the first
  items = wrapper.find('.lx-value-picker-tags').findAll('.lx-tag');
  await items[2].trigger('keydown.right');
  expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['one']);

  // ArrowLeft from the first item wraps to the last
  items = wrapper.find('.lx-value-picker-tags').findAll('.lx-tag');
  await items[0].trigger('keydown.left');
  expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['three']);
});

test('LxValuePicker tags single-select arrow navigation includes search-dimmed items', async () => {
  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tags',
      selectionKind: 'single',
      modelValue: 'two',
      hasSearch: true,
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
        { id: 'three', name: 'Three' },
      ],
    },
  });

  await flushPromises(); // LxToolbar loads LxTextInput on demand
  const search = wrapper.get('.lx-component-toolbar .lx-search-input');
  await search.setValue('o');

  const items = wrapper.find('.lx-value-picker-tags').findAll('.lx-tag');
  expect(items[2].classes()).toContain('lx-value-hidden');

  await items[1].trigger('keydown.right');
  expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['three']);
});

test('LxValuePicker tiles items labels, descriptions', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tiles',
      items: [
        { id: 'one', name: 'One', description: 'One description' },
        { id: 'two', name: 'Two', description: 'Two description' },
        { id: 'three', name: 'Three', description: 'Three description' },
      ],
    },
  });

  const items = wrapper.find('.lx-value-picker-tile-wrapper').findAll('.lx-value-picker-tile');
  expect(items.length).toBe(3);
  expect(items[0].find('.lx-value-picker-tile-name').text()).toBe('One');
  expect(items[0].find('.lx-value-picker-description').text()).toBe('One description');
  expect(items[1].find('.lx-value-picker-tile-name').text()).toBe('Two');
  expect(items[1].find('.lx-value-picker-description').text()).toBe('Two description');
  expect(items[2].find('.lx-value-picker-tile-name').text()).toBe('Three');
  expect(items[2].find('.lx-value-picker-description').text()).toBe('Three description');
});

test('LxValuePicker idAttribute, nameAttribute, descriptionAttribute', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tiles',
      idAttribute: 'ID',
      nameAttribute: 'NAME',
      descriptionAttribute: 'DESC',
      items: [
        {
          id: 'one',
          ID: 'oneID',
          name: 'One',
          NAME: 'OneNAME',
          description: 'One description',
          DESC: 'OneDESC',
        },
        {
          id: 'two',
          ID: 'twoID',
          name: 'Two',
          NAME: 'TwoNAME',
          description: 'Two description',
          DESC: 'TwoDESC',
        },
        {
          id: 'three',
          ID: 'threeID',
          name: 'Three',
          NAME: 'ThreeNAME',
          description: 'Three description',
          DESC: 'ThreeDESC',
        },
      ],
    },
  });

  const items = wrapper.find('.lx-value-picker-tile-wrapper').findAll('.lx-value-picker-tile');
  expect(items.length).toBe(3);
  expect(items[0].find('.lx-value-picker-tile-name').text()).toBe('OneNAME');
  expect(items[0].find('.lx-value-picker-description').text()).toBe('OneDESC');
  expect(items[1].find('.lx-value-picker-tile-name').text()).toBe('TwoNAME');
  expect(items[1].find('.lx-value-picker-description').text()).toBe('TwoDESC');
  expect(items[2].find('.lx-value-picker-tile-name').text()).toBe('ThreeNAME');
  expect(items[2].find('.lx-value-picker-description').text()).toBe('ThreeDESC');
});

test('LxValuePicker kind "single"', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      selectionKind: 'single',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
      ],
    },
  });

  const items = wrapper
    .find('.lx-value-picker-default-wrapper')
    .findAll('.lx-value-picker-default-item');
  expect(items[0].find('.lx-radio-button-input').exists()).toBe(true);
  expect(items[1].find('.lx-radio-button-input').exists()).toBe(true);
});

test('LxValuePicker kind "multiple"', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      selectionKind: 'multiple',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
      ],
    },
  });

  const items = wrapper
    .find('.lx-value-picker-default-wrapper')
    .findAll('.lx-value-picker-default-item');
  expect(items[0].find('.lx-checkbox').exists()).toBe(true);
  expect(items[1].find('.lx-checkbox').exists()).toBe(true);
});

test('LxValuePicker "default" nullable', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
      ],
      nullable: true,
    },
  });
  expect(
    wrapper.find('.lx-value-picker-default-wrapper').findAll('.lx-radio-button-input').length
  ).toBe(3);
});

test('LxValuePicker default nullable advanced', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      items: [
        { id: 'one', name: 'One', description: 'OneDescription', value: 'OneValue' },
        { id: 'two', name: 'Two', description: 'TwoDescription', value: 'TwoValue' },
        { id: 'three', name: 'Three', description: 'ThreeDescription', value: 'ThreeValue' },
      ],
      nullable: true,
      modelValue: [],
      'onUpdate:modelValue': (e) => wrapper.setProps({ modelValue: e }),
    },
    global: {
      stubs: ['router-link'],
    },
  });

  let items = wrapper.findAll('.lx-value-picker-default-item');
  expect(items.length).toBe(4);
  await wrapper.setProps({
    items: [{ id: 'one', name: 'One', description: 'OneDescription', value: 'OneValue' }],
  });
  items = wrapper.findAll('.lx-value-picker-default-item');
  expect(items.length).toBe(2);
  await wrapper.setProps({
    nullable: false,
  });
  items = wrapper.findAll('.lx-value-picker-default-item');
  expect(items.length).toBe(1);
});

/* hasSearch */
test('LxValuePicker default hasSearch', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'default',
      hasSearch: true,
    },
  });

  await flushPromises();
  expect(
    wrapper
      .find('.lx-value-picker-default-wrapper')
      .find('.lx-component-toolbar .lx-search-input')
      .exists()
  ).toBe(true);
});

test('LxValuePicker dropdown hasSearch', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'dropdown',

      hasSearch: true,
    },
    global: {
      stubs: ['router-link'],
    },
  });

  expect(wrapper.find('.lx-text-input').exists()).toBe(true);
});

test('LxValuePicker tags hasSearch', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tags',
      hasSearch: true,
    },
  });

  await vi.waitFor(() =>
    expect(wrapper.find('.lx-component-toolbar .lx-search-input').exists()).toBe(true)
  );
});

test('LxValuePicker tiles hasSearch', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tiles',
      hasSearch: true,
    },
  });

  await vi.waitFor(() =>
    expect(wrapper.find('.lx-component-toolbar .lx-search-input').exists()).toBe(true)
  );
});

/* Tooltip */
test('LxValuePicker default tooltip', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'default',
      tooltip: 'Tooltip text',
      items: [{ id: 'one', name: 'One' }],
    },
    global: {
      components: {
        LxValuePickerDefault,
      },
    },
  });
  expect(wrapper.find('.lx-value-picker-default-wrapper').attributes('data-lx-tooltip')).toBe(
    'Tooltip text'
  );
});

test('LxValuePicker dropdown tooltip', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'dropdown',
      tooltip: 'Tooltip text',
      items: [{ id: 'one', name: 'One' }],
      modelValue: 'one',
    },
    global: {
      components: {
        LxValuePickerDefault,
      },
    },
  });

  expect(wrapper.find('.lx-dropdown-default-panel').attributes('data-lx-tooltip')).toBe(
    'Tooltip text'
  );
});

test('LxValuePicker tags tooltip', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tags',
      tooltip: 'Tooltip text',
      items: [{ id: 'one', name: 'One' }],
    },
    global: {
      components: {
        LxValuePickerDefault,
      },
    },
  });

  expect(wrapper.find('.lx-tag-set').attributes('data-lx-tooltip')).toBe('Tooltip text');
});

test('LxValuePicker tiles tooltip', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tiles',
      tooltip: 'Tooltip text',
      items: [{ id: 'one', name: 'One' }],
    },
    global: {
      components: {
        LxValuePickerDefault,
      },
    },
  });

  expect(wrapper.find('.lx-value-picker-tile-wrapper').attributes('data-lx-tooltip')).toBe(
    'Tooltip text'
  );
});

/* readOnly */
test('LxValuePicker default readOnly', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'default',
      readOnly: true,
      items: [{ id: 'one', name: 'One' }],
      modelValue: 'one',
    },
  });

  expect(wrapper.find('.lx-data').text()).toBe('One');
});

test('LxValuePicker dropdown readOnly', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'dropdown',
      readOnly: true,
      items: [{ id: 'one', name: 'One' }],
      modelValue: 'one',
    },
  });

  expect(wrapper.find('.lx-data').text()).toBe('One');
});

test('LxValuePicker tags readOnly', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tags',
      readOnly: true,
      items: [{ id: 'one', name: 'One' }],
      modelValue: 'one',
    },
  });

  expect(wrapper.find('.lx-data').text()).toBe('One');
});

test('LxValuePicker tiles readOnly', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tiles',
      readOnly: true,
      items: [{ id: 'one', name: 'One' }],
      modelValue: 'one',
    },
  });

  expect(wrapper.find('.lx-data').text()).toBe('One');
});

/* disabled */
test('LxValuePicker default disabled', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'default',
      disabled: true,
      items: [{ id: 'one', name: 'One' }],
    },
  });

  expect(wrapper.find('.lx-value-picker-default-item').classes()).toContain(
    'lx-value-picker-item-disabled'
  );
});

test('LxValuePicker dropdown disabled', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'dropdown',
      disabled: true,
      items: [{ id: 'one', name: 'One' }],
      modelValue: 'one',
    },
  });

  expect(wrapper.find('.lx-dropdown-default').attributes('disabled')).toBe('true');
});

test('LxValuePicker tags disabled', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tags',
      disabled: true,
      items: [{ id: 'one', name: 'One' }],
    },
  });

  expect(wrapper.find('.lx-value-picker-tags').find('.lx-tag').attributes('disabled')).toBe('true');
});

test('LxValuePicker tiles disabled', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tiles',
      disabled: true,
      items: [{ id: 'one', name: 'One' }],
    },
  });

  expect(
    wrapper
      .find('.lx-value-picker-tile-wrapper')
      .find('.lx-value-picker-tile')
      .attributes('disabled')
  ).toBe('true');
});

/* invalid and invalidationMessage */
test('LxValuePicker default invalid', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      invalid: true,
      invalidationMessage: 'Invalid input',
      items: [{ id: 'one', name: 'One' }],
    },
  });

  expect(
    wrapper.find('.lx-value-picker-default-wrapper').find('.lx-invalidation-message').text()
  ).toBe('Invalid input');
});

test('LxValuePicker dropdown invalid', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'dropdown',
      invalid: true,
      invalidationMessage: 'Invalid input',
      items: [{ id: 'one', name: 'One' }],
      modelValue: 'one',
    },
  });

  expect(wrapper.find('.lx-dropdown-default-panel').classes()).toContain('lx-invalid');
  expect(wrapper.find('.lx-invalidation-message').text()).toBe('Invalid input');
});

test('LxValuePicker tags invalid', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tags',
      invalid: true,
      invalidationMessage: 'Invalid input',
      items: [{ id: 'one', name: 'One' }],
    },
  });

  expect(wrapper.find('.lx-invalidation-message').text()).toBe('Invalid input');
});

test('LxValuePicker tiles invalid', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tiles',
      invalid: true,
      invalidationMessage: 'Invalid input',
      items: [{ id: 'one', name: 'One' }],
    },
  });

  expect(wrapper.find('.lx-invalidation-message').text()).toBe('Invalid input');
});

// modelValue
test('LxValuePicker default modelValue', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'default',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
      ],
      modelValue: 'one',
    },
  });

  const items = wrapper.findAll('.lx-radio-button-input');
  expect(items[0].attributes('aria-checked')).toBe('true');
  expect(items[1].attributes('aria-checked')).toBe('false');
  await items[1].trigger('click');
  expect(items[0].attributes('aria-checked')).toBe('false');
  expect(items[1].attributes('aria-checked')).toBe('true');
});

test('LxValuePicker default modelValue 2', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'default',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
      ],
      modelValue: ['one'],
      alwaysAsArray: true,
      selectionKind: 'multiple',
      'onUpdate:modelValue': (e) => wrapper.setProps({ modelValue: e }),
    },
  });

  const items = wrapper.findAll('.lx-checkbox');
  expect(items[0].attributes('aria-checked')).toBe('true');
  expect(items[1].attributes('aria-checked')).toBe('false');
  await items[1].trigger('click');
  expect(items[0].attributes('aria-checked')).toBe('true');
  expect(items[1].attributes('aria-checked')).toBe('true');
  expect(wrapper.props('modelValue')).toStrictEqual(['one', 'two']);
});

test('LxValuePicker default modelValue 3', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'default',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
      ],
      modelValue: ['one'],
      selectionKind: 'multiple',
      'onUpdate:modelValue': (e) => wrapper.setProps({ modelValue: e }),
    },
  });

  const items = wrapper.findAll('.lx-checkbox');
  expect(items[0].attributes('aria-checked')).toBe('true');
  expect(items[1].attributes('aria-checked')).toBe('false');
  await items[0].trigger('click');
  await items[1].trigger('click');
  expect(items[0].attributes('aria-checked')).toBe('false');
  expect(items[1].attributes('aria-checked')).toBe('true');
  expect(wrapper.props('modelValue')).toStrictEqual(['two']);
});

test('LxValuePicker dropdown modelValue', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'dropdown',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
      ],
      modelValue: 'one',
      'onUpdate:modelValue': (e) => wrapper.setProps({ modelValue: e }),
      selectionKind: 'single',
    },
  });

  expect(wrapper.find('.lx-dropdown-default-data').text()).toBe('One');

  const trigger = wrapper.find('.lx-dropdown-default-panel');
  expect(trigger.exists()).toBe(true);

  await trigger.trigger('click');

  const dropDownContainer = document.body.querySelector('.lx-dropdown-default-content');
  expect(dropDownContainer).toBeTruthy();

  const items = dropDownContainer.querySelectorAll('.lx-value-picker-item');
  expect(items.length).toBeGreaterThan(0);

  items[1].dispatchEvent(new Event('click', { bubbles: true }));

  await wrapper.vm.$nextTick();

  expect(wrapper.find('.lx-dropdown-default-data').text()).toBe('Two');
});

test('LxValuePicker dropdown modelValue 2', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'dropdown',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
      ],
      modelValue: ['one'],
      'onUpdate:modelValue': (e) => wrapper.setProps({ modelValue: e }),
      selectionKind: 'multiple',
    },
    global: {
      stubs: ['router-link'],
    },
  });

  expect(wrapper.find('.lx-dropdown-default-data').text()).toBe('One');

  const trigger = wrapper.find('.lx-dropdown-default-panel');
  expect(trigger.exists()).toBe(true);

  await trigger.trigger('click');

  const dropDownContainer = document.body.querySelector('.lx-dropdown-default-content');
  expect(dropDownContainer).toBeTruthy();

  const items = dropDownContainer.querySelectorAll('.lx-value-picker-item');
  expect(items.length).toBeGreaterThan(0);

  items[1].dispatchEvent(new Event('click', { bubbles: true }));
  await wrapper.vm.$nextTick();
  expect(wrapper.find('.lx-dropdown-default-data').text()).toBe('One, Two');

  await wrapper.trigger('click');

  items[0].dispatchEvent(new Event('click', { bubbles: true }));
  await wrapper.vm.$nextTick();
  expect(wrapper.find('.lx-dropdown-default-data').text()).toBe('Two');
});

test('LxValuePicker tags modelValue', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tags',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
      ],
      modelValue: 'one',
      'onUpdate:modelValue': (e) => wrapper.setProps({ modelValue: e }),
      selectionKind: 'single',
    },
  });
  const items = wrapper.findAll('.lx-tag');
  expect(items[0].classes()).toContain('lx-tags-tile-selected');
  expect(items[1].classes()).not.toContain('lx-tags-tile-selected');
  await items[1].trigger('click');
  expect(items[0].classes()).not.toContain('lx-tags-tile-selected');
  expect(items[1].classes()).toContain('lx-tags-tile-selected');
});

test('LxValuePicker tags modelValue 2', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tags',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
      ],
      modelValue: ['one'],
      'onUpdate:modelValue': (e) => wrapper.setProps({ modelValue: e }),
      selectionKind: 'multiple',
    },
  });

  const items = wrapper.findAll('.lx-tag');
  expect(items[0].classes()).toContain('lx-tags-tile-selected');
  expect(items[1].classes()).not.toContain('lx-tags-tile-selected');
  await items[0].trigger('click');
  await items[1].trigger('click');
  expect(items[0].classes()).not.toContain('lx-tags-tile-selected');
  expect(items[1].classes()).toContain('lx-tags-tile-selected');
});

test('LxValuePicker tiles modelValue', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tiles',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
      ],
      modelValue: 'one',
      'onUpdate:modelValue': (e) => wrapper.setProps({ modelValue: e }),
    },
  });

  const items = wrapper.findAll('.lx-value-picker-tile');
  expect(items[0].classes()).toContain('lx-value-picker-tile-selected');
  expect(items[1].classes()).not.toContain('lx-value-picker-tile-selected');
  await items[1].trigger('click');
  expect(items[0].classes()).not.toContain('lx-value-picker-tile-selected');
  expect(items[1].classes()).toContain('lx-value-picker-tile-selected');
});

test('LxValuePicker tiles modelValue 2', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tiles',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
      ],
      selectionKind: 'multiple',
      modelValue: ['one'],
      'onUpdate:modelValue': (e) => wrapper.setProps({ modelValue: e }),
    },
  });

  const items = wrapper.findAll('.lx-value-picker-tile');
  expect(items[0].classes()).toContain('lx-value-picker-tile-selected');
  expect(items[1].classes()).not.toContain('lx-value-picker-tile-selected');
  await items[0].trigger('click');
  await items[1].trigger('click');
  expect(items[0].classes()).not.toContain('lx-value-picker-tile-selected');
  expect(items[1].classes()).toContain('lx-value-picker-tile-selected');
});

// search
test('LxValuePicker default search', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'default',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
        { id: 'three', name: 'Three' },
      ],
      hasSearch: true,
    },
    global: {
      stubs: ['router-link'],
    },
  });

  await flushPromises(); // LxToolbar loads LxTextInput on demand
  const search = wrapper.get('.lx-component-toolbar .lx-search-input');
  const items = wrapper.findAll('.lx-value-picker-default-item');
  expect(items[0].classes()).not.toContain('lx-value-hidden');
  expect(items[1].classes()).not.toContain('lx-value-hidden');
  expect(items[2].classes()).not.toContain('lx-value-hidden');
  await search.setValue('one');
  expect(items[0].classes()).not.toContain('lx-value-hidden');
  expect(items[1].classes()).toContain('lx-value-hidden');
  expect(items[2].classes()).toContain('lx-value-hidden');
});

test('LxValuePicker default search matches words like the highlight, ignoring extra spaces', async () => {
  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'default',
      items: [
        { id: 'witcher', name: 'The Witcher 3: Wild Hunt' },
        { id: 'fallout', name: 'Fallout 4' },
      ],
      hasSearch: true,
    },
    global: {
      stubs: ['router-link'],
    },
  });

  await flushPromises(); // LxToolbar loads LxTextInput on demand
  const search = wrapper.get('.lx-component-toolbar .lx-search-input');
  const items = wrapper.findAll('.lx-value-picker-default-item');

  await search.setValue('wil ');
  expect(items[0].classes()).not.toContain('lx-value-hidden');
  expect(items[0].get('.lx-highlight').text()).toBe('Wil');
  expect(items[1].classes()).toContain('lx-value-hidden');

  await search.setValue('hunt wil');
  expect(items[0].classes()).not.toContain('lx-value-hidden');
  expect(items[1].classes()).toContain('lx-value-hidden');
});

test('LxValuePicker default search 2', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'default',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
        { id: 'three', name: 'Three' },
      ],
      hasSearch: true,
    },
    global: {
      stubs: ['router-link'],
    },
  });

  await flushPromises(); // LxToolbar loads LxTextInput on demand
  const search = wrapper.get('.lx-component-toolbar .lx-search-input');
  const items = wrapper.findAll('.lx-value-picker-default-item');
  expect(items[0].classes()).not.toContain('lx-value-hidden');
  expect(items[1].classes()).not.toContain('lx-value-hidden');
  expect(items[2].classes()).not.toContain('lx-value-hidden');
  await search.setValue('o');
  expect(items[0].classes()).not.toContain('lx-value-hidden');
  expect(items[1].classes()).not.toContain('lx-value-hidden');
  expect(items[2].classes()).toContain('lx-value-hidden');
});

test('LxValuePicker dropdown search', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'dropdown',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
        { id: 'three', name: 'Three' },
      ],
      hasSearch: true,
    },
    global: {
      stubs: ['router-link'],
    },
  });

  const trigger = wrapper.find('.lx-autocomplete');
  expect(trigger.exists()).toBe(true);

  await trigger.trigger('click');

  const dropDownContainer = document.body.querySelector('.lx-dropdown-default-content');
  expect(dropDownContainer).toBeTruthy();

  const search = wrapper.find('.lx-text-input');
  await search.setValue('o');

  const items = dropDownContainer.querySelectorAll('.lx-value-picker-item');
  expect(items.length).toBe(2);

  expect(items[0].textContent.trim()).toBe('One');
  expect(items[1].textContent.trim()).toBe('Two');
});

test('LxValuePicker tags search', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tags',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
        { id: 'three', name: 'Three' },
      ],
      hasSearch: true,
    },
    global: {
      stubs: ['router-link'],
    },
  });

  await flushPromises(); // LxToolbar loads LxTextInput on demand
  const search = wrapper.get('.lx-component-toolbar .lx-search-input');
  const items = wrapper.findAll('.lx-tag');
  expect(items[0].classes()).not.toContain('lx-value-hidden');
  expect(items[1].classes()).not.toContain('lx-value-hidden');
  expect(items[2].classes()).not.toContain('lx-value-hidden');
  await search.setValue('o');
  expect(items[0].classes()).not.toContain('lx-value-hidden');
  expect(items[1].classes()).not.toContain('lx-value-hidden');
  expect(items[2].classes()).toContain('lx-value-hidden');
});

test('LxValuePicker tiles search', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tiles',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
        { id: 'three', name: 'Three' },
      ],
      hasSearch: true,
    },
    global: {
      stubs: ['router-link'],
    },
  });

  await flushPromises(); // LxToolbar loads LxTextInput on demand
  const search = wrapper.get('.lx-component-toolbar .lx-search-input');
  let items = wrapper.findAll('.lx-value-picker-tile');
  expect(items.length).toBe(3);
  await search.setValue('o');
  items = wrapper.findAll('.lx-value-picker-tile');
  expect(items.length).toBe(2);
});

// searchAttributes
test('LxValuePicker default searchAttributes', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'default',
      items: [
        { id: 'one', name: 'One', description: 'OneDescription', value: 'OneValue' },
        { id: 'two', name: 'Two', description: 'TwoDescription', value: 'TwoValue' },
        { id: 'three', name: 'Three', description: 'ThreeDescription', value: 'ThreeValue' },
      ],
      hasSearch: true,
      searchAttributes: ['description', 'value'],
    },
    global: {
      stubs: ['router-link'],
    },
  });

  await flushPromises(); // LxToolbar loads LxTextInput on demand
  const search = wrapper.get('.lx-component-toolbar .lx-search-input');
  const items = wrapper.findAll('.lx-value-picker-default-item');
  expect(items[0].classes()).not.toContain('lx-value-hidden');
  expect(items[1].classes()).not.toContain('lx-value-hidden');
  expect(items[2].classes()).not.toContain('lx-value-hidden');
  await search.setValue('ThreeDescription');
  expect(items[0].classes()).toContain('lx-value-hidden');
  expect(items[1].classes()).toContain('lx-value-hidden');
  expect(items[2].classes()).not.toContain('lx-value-hidden');
  await search.setValue('TwoValue');
  expect(items[0].classes()).toContain('lx-value-hidden');
  expect(items[1].classes()).not.toContain('lx-value-hidden');
  expect(items[2].classes()).toContain('lx-value-hidden');
});

test('LxValuePicker tags searchAttributes', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tags',
      items: [
        { id: 'one', name: 'One', description: 'OneDescription', value: 'OneValue' },
        { id: 'two', name: 'Two', description: 'TwoDescription', value: 'TwoValue' },
        { id: 'three', name: 'Three', description: 'ThreeDescription', value: 'ThreeValue' },
      ],
      hasSearch: true,
      searchAttributes: ['description', 'value'],
    },
    global: {
      stubs: ['router-link'],
    },
  });
  await flushPromises(); // LxToolbar loads LxTextInput on demand
  const search = wrapper.get('.lx-component-toolbar .lx-search-input');
  const items = wrapper.findAll('.lx-tag');
  expect(items[0].classes()).not.toContain('lx-value-hidden');
  expect(items[1].classes()).not.toContain('lx-value-hidden');
  expect(items[2].classes()).not.toContain('lx-value-hidden');
  await search.setValue('ThreeDescription');
  expect(items[0].classes()).toContain('lx-value-hidden');
  expect(items[1].classes()).toContain('lx-value-hidden');
  expect(items[2].classes()).not.toContain('lx-value-hidden');
  await search.setValue('TwoValue');
  expect(items[0].classes()).toContain('lx-value-hidden');
  expect(items[1].classes()).not.toContain('lx-value-hidden');
  expect(items[2].classes()).toContain('lx-value-hidden');
});

test('LxValuePicker tiles searchAttributes', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'tiles',
      items: [
        { id: 'one', name: 'One', description: 'OneDescription', value: 'OneValue' },
        { id: 'two', name: 'Two', description: 'TwoDescription', value: 'TwoValue' },
        { id: 'three', name: 'Three', description: 'ThreeDescription', value: 'ThreeValue' },
      ],
      hasSearch: true,
      searchAttributes: ['description', 'value'],
    },
    global: {
      stubs: ['router-link'],
    },
  });

  await flushPromises(); // LxToolbar loads LxTextInput on demand
  const search = wrapper.get('.lx-component-toolbar .lx-search-input');
  let items = wrapper.findAll('.lx-value-picker-tile');
  expect(items.length).toBe(3);
  await search.setValue('ThreeDescription');
  items = wrapper.findAll('.lx-value-picker-tile');
  expect(items.length).toBe(1);
  expect(items[0].find('.lx-value-picker-tile-name').text()).toBe('Three');
  await search.setValue('TwoValue');
  items = wrapper.findAll('.lx-value-picker-tile');
  expect(items.length).toBe(1);
  expect(items[0].find('.lx-value-picker-tile-name').text()).toBe('Two');
});

test('LxValuePicker default hasSelectAll', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      items: [
        { id: 'one', name: 'One', description: 'OneDescription', value: 'OneValue' },
        { id: 'two', name: 'Two', description: 'TwoDescription', value: 'TwoValue' },
        { id: 'three', name: 'Three', description: 'ThreeDescription', value: 'ThreeValue' },
      ],
      selectionKind: 'multiple',
      hasSearch: true,
      hasSelectAll: true,
      modelValue: [],
      'onUpdate:modelValue': (e) => wrapper.setProps({ modelValue: e }),
    },
    global: {
      stubs: ['router-link'],
    },
  });

  expect(wrapper.find('.select-all').exists()).toBe(true);
  const selectAllButton = wrapper.find('.lx-button[id*="select-all"]');
  await selectAllButton.trigger('click');
  expect(wrapper.props('modelValue')).toStrictEqual(['one', 'two', 'three']);
  await selectAllButton.trigger('click');
  expect(wrapper.props('modelValue')).toStrictEqual([]);
});

test('LxValuePicker dropdown-custom does not render customItem slot in input when modelValue is null', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'dropdown-custom',
      selectionKind: 'single',
      placeholder: 'Pick one',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
      ],
      modelValue: null,
    },
    slots: {
      // Mimics a slot that always renders content (e.g. LxFlag with a fallback),
      // regardless of the bound item being empty.
      customItem: '<span class="test-custom-item">flag</span>',
    },
    global: {
      stubs: ['router-link'],
    },
  });

  // Nothing is selected: the input must show the placeholder, not the custom slot.
  expect(wrapper.find('.lx-dropdown-default-data .test-custom-item').exists()).toBe(false);
  expect(wrapper.find('.lx-placeholder').text()).toBe('Pick one');
});

test('LxValuePicker dropdown-custom renders customItem slot in input when a value is selected', () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'dropdown-custom',
      selectionKind: 'single',
      placeholder: 'Pick one',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
      ],
      modelValue: 'one',
    },
    slots: {
      customItem: '<span class="test-custom-item">flag</span>',
    },
    global: {
      stubs: ['router-link'],
    },
  });

  // A value is selected: the custom slot renders in the input, no placeholder.
  expect(wrapper.find('.lx-dropdown-default-data .test-custom-item').exists()).toBe(true);
  expect(wrapper.find('.lx-placeholder').exists()).toBe(false);
});

test('LxValuePicker indicator modelValue click selects and deselects', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'indicator',
      selectionKind: 'multiple',
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
      ],
      modelValue: ['one'],
      'onUpdate:modelValue': (e) => wrapper.setProps({ modelValue: e }),
    },
  });

  const items = wrapper.findAll('.lx-indicator');
  expect(items[0].attributes('aria-checked')).toBe('true');
  expect(items[1].attributes('aria-checked')).toBe('false');

  await items[1].trigger('click');
  expect(wrapper.props('modelValue')).toStrictEqual(['one', 'two']);

  await items[0].trigger('click');
  expect(wrapper.props('modelValue')).toStrictEqual(['two']);
});

test('LxValuePicker indicator click does nothing when disabled or readOnly', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'indicator',
      selectionKind: 'multiple',
      disabled: true,
      items: [{ id: 'one', name: 'One' }],
      modelValue: [],
      'onUpdate:modelValue': (e) => wrapper.setProps({ modelValue: e }),
    },
  });

  await wrapper.find('.lx-indicator').trigger('click');
  expect(wrapper.props('modelValue')).toStrictEqual([]);

  await wrapper.setProps({ disabled: false, readOnly: true });
  await wrapper.find('.lx-indicator').trigger('click');
  expect(wrapper.props('modelValue')).toStrictEqual([]);
});

test('LxValuePicker dropdown hasSelectAll', async () => {
  expect(LxValuePicker).toBeTruthy();

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'dropdown',
      items: [
        { id: 'one', name: 'One', description: 'OneDescription', value: 'OneValue' },
        { id: 'two', name: 'Two', description: 'TwoDescription', value: 'TwoValue' },
        { id: 'three', name: 'Three', description: 'ThreeDescription', value: 'ThreeValue' },
      ],
      selectionKind: 'multiple',
      hasSearch: true,
      hasSelectAll: true,
      modelValue: [],
      'onUpdate:modelValue': (e) => wrapper.setProps({ modelValue: e }),
    },
    global: {
      stubs: ['router-link'],
    },
  });

  const trigger = wrapper.find('.lx-autocomplete');
  expect(trigger.exists()).toBe(true);

  await trigger.trigger('click');

  const dropDownContainer = document.body.querySelector('.lx-dropdown-default-content');
  expect(dropDownContainer).toBeTruthy();

  const selectAll = dropDownContainer.querySelector('.lx-value-picker-item.select-all');
  expect(selectAll).toBeTruthy();

  selectAll.dispatchEvent(new Event('click', { bubbles: true }));
  await wrapper.vm.$nextTick();
  expect(wrapper.props('modelValue')).toStrictEqual(['one', 'two', 'three']);

  selectAll.dispatchEvent(new Event('click', { bubbles: true }));
  await wrapper.vm.$nextTick();
  expect(wrapper.props('modelValue')).toStrictEqual([]);
});

test('LxValuePicker aria-required on the radio group inside a required LxRow', () => {
  wrapper = mount(LxForm, {
    slots: {
      default: h(
        LxRow,
        { label: 'Choice', required: true },
        {
          default: () =>
            h(LxValuePicker, {
              variant: 'default',
              selectionKind: 'single',
              items: [
                { id: 'one', name: 'One' },
                { id: 'two', name: 'Two' },
              ],
            }),
        }
      ),
    },
  });

  const group = wrapper.find('.lx-value-picker-default-wrapper');
  expect(group.attributes('role')).toBe('radiogroup');
  expect(group.attributes('aria-required')).toBe('true');

  const radios = wrapper.findAll('input[type="radio"]');
  expect(radios.length).toBe(2);
  expect(radios.every((radio) => radio.attributes('aria-required') === undefined)).toBe(true);
});

test('LxValuePicker multi-select group gets no aria-required', () => {
  wrapper = mount(LxForm, {
    slots: {
      default: h(
        LxRow,
        { label: 'Choice', required: true },
        {
          default: () =>
            h(LxValuePicker, {
              variant: 'default',
              selectionKind: 'multiple',
              items: [
                { id: 'one', name: 'One' },
                { id: 'two', name: 'Two' },
              ],
            }),
        }
      ),
    },
  });

  const group = wrapper.find('.lx-value-picker-default-wrapper');
  expect(group.attributes('role')).toBe('group');
  expect(group.attributes('aria-required')).toBeUndefined();

  const checkboxes = wrapper.findAll('input[type="checkbox"]');
  expect(checkboxes.length).toBe(2);
  expect(checkboxes.every((box) => box.attributes('aria-required') === undefined)).toBe(true);
});

test('LxValuePicker required prop on the single-select radio group', () => {
  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'default',
      selectionKind: 'single',
      required: true,
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
      ],
    },
  });

  const group = wrapper.find('.lx-value-picker-default-wrapper');
  expect(group.attributes('aria-required')).toBe('true');

  const radios = wrapper.findAll('input[type="radio"]');
  expect(radios.every((radio) => radio.attributes('aria-required') === undefined)).toBe(true);
});

test('LxValuePicker required prop reaches every group variant', () => {
  const variants = [
    { variant: 'default', selector: '.lx-value-picker-default-wrapper' },
    { variant: 'tiles', selector: '.lx-value-picker-tile-wrapper' },
    { variant: 'tags', selector: '.lx-tag-set' },
    { variant: 'horizontal', selector: '.lx-value-picker-horizontal-wrapper' },
    { variant: 'indicator', selector: '.lx-value-picker-indicators' },
  ];

  variants.forEach(({ variant, selector }) => {
    const localWrapper = mount(LxValuePicker, {
      props: {
        variant,
        selectionKind: 'single',
        required: true,
        items: [
          { id: 'one', name: 'One' },
          { id: 'two', name: 'Two' },
        ],
      },
    });

    expect(localWrapper.find(selector).attributes('aria-required'), variant).toBe('true');
    localWrapper.unmount();
  });
});

test('LxValuePicker required prop without a row still omits it for multi-select', () => {
  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'default',
      selectionKind: 'multiple',
      required: true,
      items: [
        { id: 'one', name: 'One' },
        { id: 'two', name: 'Two' },
      ],
    },
  });

  expect(
    wrapper.find('.lx-value-picker-default-wrapper').attributes('aria-required')
  ).toBeUndefined();
});

/* dropdown states */
const dropDownItems = [
  { id: 'one', name: 'One' },
  { id: 'two', name: 'Two' },
];

function getListbox(id) {
  return document.body.querySelector(`[id="${id}-listbox"]`);
}

test('LxValuePicker dropdown single opens, selects and closes', async () => {
  wrapper = mount(LxValuePicker, {
    props: {
      id: 'dd',
      variant: 'dropdown',
      items: dropDownItems,
      modelValue: 'one',
      'onUpdate:modelValue': (e) => wrapper.setProps({ modelValue: e }),
    },
  });

  const combobox = wrapper.find('[role="combobox"]');
  expect(combobox.attributes('aria-expanded')).toBe('false');
  expect(wrapper.find('.lx-placeholder').exists()).toBe(false);

  await combobox.trigger('click');
  expect(combobox.attributes('aria-expanded')).toBe('true');

  const listbox = getListbox('dd');
  expect(listbox.querySelectorAll('[role="option"]').length).toBe(2);

  const selectedItem = listbox.querySelector('[id="dd-item-one"]');
  const otherItem = listbox.querySelector('[id="dd-item-two"]');
  expect(selectedItem.getAttribute('aria-selected')).toBe('true');
  expect(selectedItem.querySelector('.lx-popover-item-checkmark')).toBeTruthy();
  expect(otherItem.getAttribute('aria-selected')).toBe('false');
  expect(otherItem.querySelector('.lx-popover-item-checkmark')).toBeNull();

  otherItem.dispatchEvent(new Event('click', { bubbles: true }));
  await flushPromises();

  expect(wrapper.props('modelValue')).toBe('two');
  expect(combobox.attributes('aria-expanded')).toBe('false');
  expect(wrapper.find('.lx-dropdown-default-data').text()).toBe('Two');

  await combobox.trigger('click');
  expect(getListbox('dd').querySelector('[id="dd-item-two"]').getAttribute('aria-selected')).toBe(
    'true'
  );
});

test('LxValuePicker dropdown single nullable shows placeholder and not selected item', async () => {
  wrapper = mount(LxValuePicker, {
    props: {
      id: 'dd',
      variant: 'dropdown',
      nullable: true,
      placeholder: 'Pick one',
      items: dropDownItems,
      modelValue: null,
    },
  });

  expect(wrapper.find('.lx-placeholder').text()).toBe('Pick one');

  await wrapper.find('[role="combobox"]').trigger('click');

  const listbox = getListbox('dd');
  expect(listbox.querySelectorAll('[role="option"]').length).toBe(3);
  expect(listbox.querySelector('[id="dd-item-notSelected"]')).toBeTruthy();
});

test('LxValuePicker dropdown single nullable with empty items shows only not selected item', async () => {
  wrapper = mount(LxValuePicker, {
    props: {
      id: 'dd',
      variant: 'dropdown',
      nullable: true,
      items: [],
      modelValue: null,
    },
  });

  await wrapper.find('[role="combobox"]').trigger('click');

  const listbox = getListbox('dd');
  expect(listbox.querySelectorAll('[role="option"]').length).toBe(1);
  expect(listbox.querySelector('[id="dd-item-notSelected"]')).toBeTruthy();
  expect(listbox.querySelector('.lx-empty')).toBeNull();
});

test('LxValuePicker dropdown single invalid', () => {
  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'dropdown',
      invalid: true,
      invalidationMessage: 'Invalid input',
      items: dropDownItems,
      modelValue: 'one',
    },
  });

  expect(wrapper.find('[role="combobox"]').attributes('aria-invalid')).toBe('true');
  expect(wrapper.find('.lx-invalidation-icon-wrapper').exists()).toBe(true);
});

test('LxValuePicker dropdown single disabled does not open', async () => {
  wrapper = mount(LxValuePicker, {
    props: {
      id: 'dd',
      variant: 'dropdown',
      disabled: true,
      items: dropDownItems,
      modelValue: 'one',
    },
  });

  const combobox = wrapper.find('[role="combobox"]');
  expect(combobox.attributes('aria-disabled')).toBe('true');
  expect(wrapper.find('.lx-dropdown-default-panel').classes()).toContain('lx-disabled');

  await combobox.trigger('click');
  expect(combobox.attributes('aria-expanded')).toBe('false');
  expect(getListbox('dd')).toBeNull();
});

test('LxValuePicker dropdown multiple selects, counts and clears', async () => {
  wrapper = mount(LxValuePicker, {
    props: {
      id: 'ddm',
      variant: 'dropdown',
      selectionKind: 'multiple',
      placeholder: 'Pick some',
      items: dropDownItems,
      modelValue: [],
      'onUpdate:modelValue': (e) => wrapper.setProps({ modelValue: e }),
    },
    // A detached root treats panel clicks as outside clicks and closes the panel
    attachTo: document.body,
  });

  expect(wrapper.find('.lx-value-picker-placeholder.emptyModel').text()).toBe('Pick some');
  expect(wrapper.find('.lx-tag-label').exists()).toBe(false);

  const combobox = wrapper.find('[role="combobox"]');
  await combobox.trigger('click');

  const firstItem = getListbox('ddm').querySelector('[id="ddm-item-one"]');
  expect(firstItem.getAttribute('aria-selected')).toBe('false');
  expect(firstItem.querySelector('input[type="checkbox"]').checked).toBe(false);

  firstItem.dispatchEvent(new Event('click', { bubbles: true }));
  await flushPromises();

  // Panel stays open for multiple selection
  expect(combobox.attributes('aria-expanded')).toBe('true');
  expect(wrapper.props('modelValue')).toStrictEqual(['one']);
  expect(firstItem.getAttribute('aria-selected')).toBe('true');
  expect(firstItem.querySelector('input[type="checkbox"]').checked).toBe(true);
  expect(wrapper.find('.lx-tag-label').text()).toBe('1');
  expect(wrapper.find('.lx-value-picker-placeholder').text()).toBe('One');

  getListbox('ddm')
    .querySelector('[id="ddm-item-two"]')
    .dispatchEvent(new Event('click', { bubbles: true }));
  await flushPromises();

  expect(wrapper.props('modelValue')).toStrictEqual(['one', 'two']);
  expect(wrapper.find('.lx-tag-label').text()).toBe('2');
  expect(wrapper.find('.lx-value-picker-placeholder').text()).toBe('One, Two');

  await wrapper.find('[id="ddm-clear-button"]').trigger('click');

  expect(wrapper.find('.lx-tag-label').exists()).toBe(false);
  expect(wrapper.find('.lx-value-picker-placeholder.emptyModel').text()).toBe('Pick some');
});

test('LxValuePicker dropdown multiple select all without search', async () => {
  wrapper = mount(LxValuePicker, {
    props: {
      id: 'ddm',
      variant: 'dropdown',
      selectionKind: 'multiple',
      hasSelectAll: true,
      items: dropDownItems,
      modelValue: [],
      'onUpdate:modelValue': (e) => wrapper.setProps({ modelValue: e }),
    },
    attachTo: document.body,
  });

  await wrapper.find('[role="combobox"]').trigger('click');

  document.body
    .querySelector('[id="ddm-select-all"]')
    .dispatchEvent(new Event('click', { bubbles: true }));
  await flushPromises();

  expect(wrapper.props('modelValue')).toStrictEqual(['one', 'two']);
  expect(getListbox('ddm').querySelectorAll('[aria-selected="true"]').length).toBe(2);
  expect(wrapper.find('.lx-tag-label').text()).toBe('2');
});

test('LxValuePicker dropdown multiple invalid', () => {
  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'dropdown',
      selectionKind: 'multiple',
      invalid: true,
      invalidationMessage: 'Invalid input',
      items: dropDownItems,
      modelValue: [],
    },
  });

  expect(wrapper.find('[role="combobox"]').attributes('aria-invalid')).toBe('true');
  expect(wrapper.find('.lx-dropdown-default-panel').classes()).toContain('lx-invalid');
  expect(wrapper.find('.lx-invalidation-icon-wrapper').exists()).toBe(true);
  expect(wrapper.find('.lx-invalidation-message').text()).toBe('Invalid input');
});

/* rotator */
function getCurrentRotatorItem() {
  return wrapper.findAll('.lx-rotator-tag')[1];
}

function getRotatorMenu() {
  return document.body.querySelector('.lx-dropdown-panel-wrapper');
}

test('LxValuePicker rotator rotates and wraps around', async () => {
  wrapper = mount(LxValuePicker, {
    props: {
      id: 'rot',
      variant: 'rotator',
      items: dropDownItems,
      modelValue: 'one',
      'onUpdate:modelValue': (e) => wrapper.setProps({ modelValue: e }),
    },
  });

  const field = wrapper.find('.lx-rotator-dropdown-wrapper');
  expect(field.attributes('tabindex')).toBe('0');
  expect(field.attributes('aria-disabled')).toBe('false');
  // Previous, current and next items are rendered
  expect(wrapper.findAll('.lx-rotator-tag').length).toBe(3);
  expect(getCurrentRotatorItem().attributes('id')).toBe('rot-item-one');

  await field.trigger('click');
  expect(wrapper.props('modelValue')).toBe('two');
  expect(getCurrentRotatorItem().attributes('id')).toBe('rot-item-two');

  await field.trigger('click');
  expect(wrapper.props('modelValue')).toBe('one');
  expect(getCurrentRotatorItem().attributes('id')).toBe('rot-item-one');

  await field.trigger('keyup.space');
  expect(wrapper.props('modelValue')).toBe('two');

  await field.trigger('keyup.enter');
  expect(wrapper.props('modelValue')).toBe('one');
});

test('LxValuePicker rotator menu opens, selects and closes', async () => {
  wrapper = mount(LxValuePicker, {
    props: {
      id: 'rot',
      variant: 'rotator',
      items: dropDownItems,
      modelValue: 'one',
      'onUpdate:modelValue': (e) => wrapper.setProps({ modelValue: e }),
    },
  });

  const toggler = wrapper.find('.lx-dropdown-toggler');
  expect(toggler.attributes('aria-expanded')).toBe('false');

  await wrapper.find('.lx-rotator-dropdown-wrapper').trigger('contextmenu');
  await flushPromises();
  expect(toggler.attributes('aria-expanded')).toBe('true');

  const menu = getRotatorMenu();
  expect(menu.querySelectorAll('[data-component="lx-button"]').length).toBe(2);

  const selectedButton = menu.querySelector('[id$="-item-one-button"]');
  const otherButton = menu.querySelector('[id$="-item-two-button"]');
  expect(selectedButton.classList).toContain('lx-active');
  expect(otherButton.classList).not.toContain('lx-active');

  otherButton.dispatchEvent(new Event('click', { bubbles: true }));
  await flushPromises();

  // Selecting an item closes the menu
  expect(toggler.attributes('aria-expanded')).toBe('false');
  expect(wrapper.props('modelValue')).toBe('two');
  expect(getCurrentRotatorItem().attributes('id')).toBe('rot-item-two');

  await wrapper.find('.lx-rotator-dropdown-wrapper').trigger('contextmenu');
  await flushPromises();
  expect(getRotatorMenu().querySelector('[id$="-item-two-button"]').classList).toContain(
    'lx-active'
  );
});

test('LxValuePicker rotator menu opens with arrow keys', async () => {
  async function expectMenuOpensOn(key) {
    const localWrapper = mount(LxValuePicker, {
      props: {
        variant: 'rotator',
        items: dropDownItems,
        modelValue: 'one',
      },
    });

    await localWrapper.find('.lx-rotator-dropdown-wrapper').trigger(`keyup.${key}`);
    await flushPromises();
    expect(localWrapper.find('.lx-dropdown-toggler').attributes('aria-expanded'), key).toBe('true');
    localWrapper.unmount();
  }

  await expectMenuOpensOn('down');
  await expectMenuOpensOn('up');
});

test('LxValuePicker rotator nullable without value shows not selected item', async () => {
  wrapper = mount(LxValuePicker, {
    props: {
      id: 'rot',
      variant: 'rotator',
      nullable: true,
      items: dropDownItems,
      modelValue: null,
    },
  });

  expect(getCurrentRotatorItem().attributes('id')).toBe('rot-item-notSelected');

  await wrapper.find('.lx-rotator-dropdown-wrapper').trigger('contextmenu');
  await flushPromises();

  const menu = getRotatorMenu();
  expect(menu.querySelectorAll('[data-component="lx-button"]').length).toBe(3);
  expect(menu.querySelector('[id$="-item-notSelected-button"]')).toBeTruthy();
});

test('LxValuePicker rotator nullable with empty items shows only not selected item', async () => {
  wrapper = mount(LxValuePicker, {
    props: {
      id: 'rot',
      variant: 'rotator',
      nullable: true,
      items: [],
      modelValue: null,
    },
  });

  expect(getCurrentRotatorItem().attributes('id')).toBe('rot-item-notSelected');

  await wrapper.find('.lx-rotator-dropdown-wrapper').trigger('contextmenu');
  await flushPromises();

  const menu = getRotatorMenu();
  expect(menu.querySelectorAll('[data-component="lx-button"]').length).toBe(1);
  expect(menu.querySelector('[id$="-item-notSelected-button"]')).toBeTruthy();
});

test('LxValuePicker rotator invalid', () => {
  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'rotator',
      invalid: true,
      invalidationMessage: 'Invalid input',
      items: dropDownItems,
      modelValue: 'one',
    },
  });

  const field = wrapper.find('.lx-rotator-dropdown-wrapper');
  expect(wrapper.find('.lx-rotator').classes()).toContain('lx-invalid');
  expect(field.classes()).toContain('lx-invalid');
  expect(field.attributes('aria-invalid')).toBe('true');
  expect(wrapper.find('.lx-invalidation-message').text()).toBe('Invalid input');
});

test('LxValuePicker rotator disabled does not rotate or open', async () => {
  wrapper = mount(LxValuePicker, {
    props: {
      id: 'rot',
      variant: 'rotator',
      disabled: true,
      items: dropDownItems,
      modelValue: 'one',
      'onUpdate:modelValue': (e) => wrapper.setProps({ modelValue: e }),
    },
  });

  const field = wrapper.find('.lx-rotator-dropdown-wrapper');
  expect(field.classes()).toContain('lx-disabled');
  expect(field.attributes('aria-disabled')).toBe('true');
  expect(field.attributes('tabindex')).toBe('-1');

  await field.trigger('click');
  expect(wrapper.props('modelValue')).toBe('one');
  expect(getCurrentRotatorItem().attributes('id')).toBe('rot-item-one');

  await field.trigger('contextmenu');
  await flushPromises();
  expect(getRotatorMenu()).toBeNull();
});

/* shared elements */
const allVariants = [
  'default',
  'default-custom',
  'dropdown',
  'dropdown-custom',
  'tiles',
  'tiles-custom',
  'tags',
  'tags-custom',
  'indicator',
  'horizontal',
  'horizontal-custom',
  'rotator',
  'rotator-custom',
];

test('LxValuePicker invalidation message is rendered for every variant', () => {
  allVariants.forEach((variant) => {
    const localWrapper = mount(LxValuePicker, {
      props: {
        variant,
        invalid: true,
        invalidationMessage: 'Invalid input',
        items: dropDownItems,
        modelValue: 'one',
      },
    });

    expect(localWrapper.find('.lx-invalidation-message').text(), variant).toBe('Invalid input');
    localWrapper.unmount();
  });

  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'default',
      items: dropDownItems,
      modelValue: 'one',
    },
  });

  expect(wrapper.find('.lx-invalidation-message').exists()).toBe(false);
});

test('LxValuePicker helperTextKind label and icon for every variant', () => {
  allVariants.forEach((variant) => {
    const labelWrapper = mount(LxValuePicker, {
      props: {
        variant,
        helperText: 'Helper',
        helperTextKind: 'label',
        items: dropDownItems,
        modelValue: 'one',
      },
    });

    expect(labelWrapper.find('.lx-helper-text').text(), variant).toBe('Helper');
    expect(labelWrapper.find('.lx-helper-icon').exists(), variant).toBe(false);
    labelWrapper.unmount();

    const iconWrapper = mount(LxValuePicker, {
      props: {
        variant,
        helperText: 'Helper',
        helperTextKind: 'icon',
        items: dropDownItems,
        modelValue: 'one',
      },
    });

    expect(iconWrapper.find('.lx-helper-icon').exists(), variant).toBe(true);
    expect(iconWrapper.find('.lx-helper-text').exists(), variant).toBe(false);
    iconWrapper.unmount();
  });
});

test('LxValuePicker default item description', () => {
  wrapper = mount(LxValuePicker, {
    props: {
      variant: 'default',
      items: [{ id: 'one', name: 'One', description: 'OneDescription' }],
    },
  });

  expect(wrapper.find('.lx-value-picker-default-item-description').text()).toBe('OneDescription');
});
