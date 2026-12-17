import { describe, expect, test } from 'vitest';

import { splitByQuery, wordSearch } from '@/utils/stringUtils';

describe('wordSearch', () => {
  test('finds every query word in any order, ignoring case and diacritics', () => {
    expect(wordSearch('form anat', 'Forms (Anatomy)')).toBe(true);
    expect(wordSearch('anat form', 'Forms (Anatomy)')).toBe(true);
    expect(wordSearch('lietotaji', 'Lietotāji')).toBe(true);
    expect(wordSearch('form grid', 'Forms (Anatomy)')).toBe(false);
  });

  test('an empty query matches anything', () => {
    expect(wordSearch('  ', 'Forms')).toBe(true);
    expect(wordSearch(null, null)).toBe(true);
  });
});

describe('splitByQuery', () => {
  test('marks the parts matching each query word', () => {
    expect(splitByQuery('form anat', 'Forms (Anatomy)')).toEqual([
      { text: 'Form', match: true },
      { text: 's (', match: false },
      { text: 'Anat', match: true },
      { text: 'omy)', match: false },
    ]);
  });

  test('keeps the original letters when matching folded text', () => {
    expect(splitByQuery('lieto', 'Lietotāji')).toEqual([
      { text: 'Lieto', match: true },
      { text: 'tāji', match: false },
    ]);
    expect(splitByQuery('taj', 'Lietotāji')).toEqual([
      { text: 'Lieto', match: false },
      { text: 'tāj', match: true },
      { text: 'i', match: false },
    ]);
  });

  test('marks every occurrence and merges overlapping words', () => {
    expect(splitByQuery('ab bc', 'abc abc')).toEqual([
      { text: 'abc', match: true },
      { text: ' ', match: false },
      { text: 'abc', match: true },
    ]);
  });

  test('marks the whole query where it occurs, spaces included', () => {
    expect(splitByQuery('Paraugs Paraudziņš', 'Paraugs Paraudziņš')).toEqual([
      { text: 'Paraugs Paraudziņš', match: true },
    ]);
    expect(splitByQuery('paraugs paraudzins', 'Paraugs  Paraudziņš!')).toEqual([
      { text: 'Paraugs  Paraudziņš', match: true },
      { text: '!', match: false },
    ]);
  });

  test('agrees with wordSearch on Cyrillic, which transliterates by context', () => {
    [
      ['lena', 'Елена'],
      ['Елена', 'Елена'],
      ['dmitrii', 'Дмитрий'],
      ['dmitriy', 'Дмитрий'],
      ['щука', 'Щука большая'],
    ].forEach(([query, text]) => {
      const marked = splitByQuery(query, text).some((part) => part.match);
      expect(marked).toBe(wordSearch(query, text));
    });
    expect(splitByQuery('lena', 'Елена')).toEqual([
      { text: 'Е', match: false },
      { text: 'лена', match: true },
    ]);
    expect(splitByQuery('Дмитрий', 'Дмитрий')).toEqual([{ text: 'Дмитрий', match: true }]);
  });

  test('without a query the text is one unmarked part', () => {
    expect(splitByQuery('', 'Forms')).toEqual([{ text: 'Forms', match: false }]);
    expect(splitByQuery('a', '')).toEqual([]);
  });
});
