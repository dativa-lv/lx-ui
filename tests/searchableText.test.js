import { mount } from '@vue/test-utils';
import { describe, expect, test } from 'vitest';
import LxSearchableText from '@/components/SearchableText.vue';

const marks = (props) =>
  mount(LxSearchableText, { props })
    .findAll('.lx-highlight')
    .map((m) => m.text());

describe('LxSearchableText', () => {
  test('default mode highlights the whole phrase only', () => {
    expect(marks({ value: 'Forms (Anatomy)', searchString: 'form' })).toEqual(['Form']);
    expect(marks({ value: 'Forms (Anatomy)', searchString: 'form anat' })).toEqual([]);
    expect(marks({ value: 'Līdzekļi', searchString: 'lidz' })).toEqual(['Līdz']);
  });

  test('default mode keeps the text unchanged', () => {
    const wrapper = mount(LxSearchableText, {
      props: { value: 'Forms (Anatomy)', searchString: 'anat' },
    });
    expect(wrapper.text()).toBe('Forms (Anatomy)');
  });

  test('words mode highlights each query word', () => {
    expect(marks({ value: 'Forms (Anatomy)', searchString: 'anat form', mode: 'words' })).toEqual([
      'Form',
      'Anat',
    ]);
  });

  test('no search string shows plain text', () => {
    const wrapper = mount(LxSearchableText, { props: { value: 'Forms' } });
    expect(wrapper.find('.lx-highlight').exists()).toBe(false);
    expect(wrapper.text()).toBe('Forms');
  });
});
