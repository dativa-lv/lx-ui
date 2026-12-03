import { describe, test, expect } from 'vitest';
import {
  standardHotkeys,
  resolveHotkeyKeys,
  getHotkeyLabels,
  formatHotkey,
  getAriaKeyShortcuts,
  getEventSignature,
  getHotkeySignature,
} from '@/utils/hotkeyUtils';

describe('hotkeyUtils', () => {
  test('standard hotkeys are frozen', () => {
    expect(Object.isFrozen(standardHotkeys)).toBe(true);
    expect(Object.isFrozen(standardHotkeys.save.keys)).toBe(true);
  });

  test('resolves a standard name or a keys array', () => {
    expect(resolveHotkeyKeys('save')).toEqual(['mod', 's']);
    expect(resolveHotkeyKeys(['alt', 'n'])).toEqual(['alt', 'n']);
    expect(resolveHotkeyKeys('unknown')).toEqual([]);
    expect(resolveHotkeyKeys(null)).toEqual([]);
  });

  test('labels follow the platform', () => {
    expect(getHotkeyLabels('globalSearch', { apple: true })).toEqual(['⌘', 'K']);
    expect(getHotkeyLabels('globalSearch', { apple: false })).toEqual(['Ctrl', 'K']);
    expect(getHotkeyLabels(['shift', 'alt', 'arrowUp'], { apple: true })).toEqual(['⇧', '⌥', '↑']);
    expect(getHotkeyLabels('help', { apple: true })).toEqual(['F1']);
  });

  test('formats a combination', () => {
    expect(formatHotkey('save', { apple: true })).toBe('⌘ + S');
    expect(formatHotkey('save', { apple: false })).toBe('Ctrl + S');
    expect(getHotkeyLabels(['mod', 'backspace'], { apple: true })).toEqual(['⌘', '⌫']);
    expect(getHotkeyLabels(['mod', 'backspace'], { apple: false })).toEqual(['Ctrl', 'Backspace']);
    expect(formatHotkey('unknown')).toBe('');
  });

  test('matches the slash key by its code', () => {
    const event = { key: '?', code: 'Slash', metaKey: true, shiftKey: true };
    expect(getEventSignature(event)).toBe('shift+meta+/');
    expect(getHotkeySignature('hotkeyList', { apple: true })).toBe('meta+/');
  });

  test('builds aria-keyshortcuts', () => {
    expect(getAriaKeyShortcuts('save', { apple: true })).toBe('Meta+S');
    expect(getAriaKeyShortcuts('save', { apple: false })).toBe('Control+S');
    expect(getAriaKeyShortcuts(['ctrl', 'escape'])).toBe('Control+Escape');
    expect(getAriaKeyShortcuts('unknown')).toBe(null);
  });
});
