import { describe, test, expect } from 'vitest';
import {
  resolveDisplayType,
  getDisplayTypeColor,
  isTransitionalDisplayType,
  isOutlinedDisplayType,
  getCategoryClass,
} from '@/utils/displayTypeUtils';
import { getPlaceholderTypeClass } from '@/components/markdownExtensions/PlaceholderData';

describe('resolveDisplayType', () => {
  test.each([
    ['editing', 'editing'],
    ['signed', 'signed'],
    ['red-full', 'red'],
    ['teal-full', 'teal'],
    [undefined, 'default'],
    ['unknown', 'default'],
  ])('%s → %s', (input, expected) => {
    expect(resolveDisplayType(input)).toBe(expected);
  });
});

describe('getDisplayTypeColor', () => {
  test.each([
    ['draft', 'blue'],
    ['new', 'blue'],
    ['incomplete', 'blue'],
    ['editing', 'orange'],
    ['ongoing', 'orange'],
    ['finished', 'green'],
    ['signed', 'purple'],
    ['error', 'red'],
    ['good', 'green'],
    ['bad', 'red'],
    ['waiting', 'grey'],
    ['deleted', 'grey'],
    ['black-full', 'black'],
    ['teal', 'teal'],
    ['nonsense', 'grey'],
  ])('%s → %s', (input, expected) => {
    expect(getDisplayTypeColor(input)).toBe(expected);
  });
});

describe('isTransitionalDisplayType', () => {
  test('only in-progress states are transitional', () => {
    expect(isTransitionalDisplayType('editing')).toBe(true);
    expect(isTransitionalDisplayType('draft')).toBe(true);
    expect(isTransitionalDisplayType('edited')).toBe(false);
    expect(isTransitionalDisplayType('red-full')).toBe(false);
  });
});

describe('getPlaceholderTypeClass', () => {
  test.each([
    ['new', 'placeholder-blue'],
    ['editing', 'placeholder-orange'],
    ['inactive', 'placeholder-label'],
    ['black', 'placeholder-label'],
    ['signed', 'placeholder-purple'],
    ['teal-full', 'placeholder-teal'],
    [undefined, 'placeholder-label'],
  ])('%s → %s', (input, expected) => {
    expect(getPlaceholderTypeClass(input)).toBe(expected);
  });
});

describe('isOutlinedDisplayType', () => {
  test.each([
    ['editing', true],
    ['draft', true],
    ['red', true],
    ['teal', true],
    ['red-full', false],
    ['teal-full', false],
    ['edited', false],
    ['new', false],
    ['default', false],
    ['unknown', false],
    [undefined, false],
  ])('%s → %s', (input, expected) => {
    expect(isOutlinedDisplayType(input)).toBe(expected);
  });
});

describe('getCategoryClass', () => {
  test.each([
    ['red', 'lx-category-red'],
    ['red-full', 'lx-category-red'],
    ['good', 'lx-category-good'],
    ['bad', 'lx-category-bad'],
    ['new', 'lx-category-new'],
    ['draft', 'lx-category-draft'],
    ['editing', 'lx-category-edited'],
    ['finishing', 'lx-category-finished'],
    ['black', 'lx-category-black'],
    ['default', null],
    ['unknown', null],
    [null, null],
  ])('%s → %s', (input, expected) => {
    expect(getCategoryClass(input)).toBe(expected);
  });
});
