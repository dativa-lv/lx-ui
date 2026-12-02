import { describe, expect, test, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { ref } from 'vue';
import LxValuePicker from '@/components/ValuePicker.vue';

vi.mock('@/hooks/usePrintMode', () => ({ default: () => ref(true) }));

const items = [
  { id: 1, name: 'First' },
  { id: 2, name: 'Second' },
  { id: 3, name: 'Third' },
];

function printedNames(props) {
  const wrapper = mount(LxValuePicker, { props });
  return wrapper.findAll('.lx-value-picker-print-wrapper li').map((li) => li.text());
}

describe('LxValuePicker in print', () => {
  test('lists only the selected items, matching numeric values', () => {
    expect(printedNames({ items, modelValue: [1, 3], selectionKind: 'multiple' })).toEqual([
      'First',
      'Third',
    ]);
  });

  test('lists every item when nothing is selected', () => {
    expect(printedNames({ items, modelValue: null })).toEqual(['First', 'Second', 'Third']);
  });

  test('a dropdown with nothing selected prints an empty value, like other inputs', () => {
    const wrapper = mount(LxValuePicker, {
      props: { items, modelValue: null, variant: 'dropdown' },
    });
    expect(wrapper.findAll('.lx-value-picker-print-wrapper li')).toHaveLength(0);
    expect(wrapper.find('.lx-value-picker-print-wrapper .lx-data').text()).toContain('—');
  });

  test('a dropdown lists its selected items', () => {
    expect(printedNames({ items, modelValue: 2, variant: 'dropdown' })).toEqual(['Second']);
  });

  test('tiles print the selected item description, tags do not', () => {
    const described = [{ id: 1, name: 'Dark', description: 'Light text on a dark background' }];
    const print = (variant) =>
      mount(LxValuePicker, { props: { items: described, modelValue: 1, variant } }).find(
        '.lx-value-picker-print-wrapper .lx-description'
      );
    expect(print('tiles').text()).toBe('Light text on a dark background');
    expect(print('tags').exists()).toBe(false);
  });

  test('prints nothing without items', () => {
    expect(printedNames({ items: null, modelValue: null })).toEqual([]);
  });
});
