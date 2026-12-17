// See docs/Hotkeys.md
import { reactive } from 'vue';

function standard(...combos) {
  const frozen = Object.freeze(combos.map((combo) => Object.freeze(combo)));
  return Object.freeze({ keys: frozen.length === 1 ? frozen[0] : frozen });
}

// `mod` is ⌘ on Apple, Ctrl elsewhere. `keys` is one combination, or a list of them
export const standardHotkeys = Object.freeze({
  save: standard(['mod', 's']),
  help: standard(['F1'], ['alt', 'h']),
  edit: standard(['F2']),
  search: standard(['F3']),
  copy: standard(['mod', 'c']),
  paste: standard(['mod', 'v']),
  cut: standard(['mod', 'x']),
  undo: standard(['mod', 'z']),
  redo: standard(['mod', 'y']),
  export: standard(['alt', 'shift', 'e']),
  import: standard(['alt', 'shift', 'i']),
  alerts: standard(['alt', 'shift', 'n']),
  megaMenu: standard(['alt', 'shift', 'm']),
  accessibilitySettings: standard(['alt', '0']),
  globalSearch: standard(['mod', 'k']),
  hotkeyList: standard(['mod', '/']),
});

// Left to the browser in text fields and while text is selected
export const nativeEditingHotkeys = Object.freeze(['copy', 'paste', 'cut', 'undo', 'redo']);

const MODIFIERS = new Set(['mod', 'ctrl', 'alt', 'shift', 'meta']);
const MODIFIER_ORDER = ['ctrl', 'alt', 'shift', 'meta'];
const EVENT_MODIFIER_KEYS = new Set(['control', 'alt', 'shift', 'meta', 'os', 'altgraph']);

const KEY_ALIASES = {
  esc: 'escape',
  ' ': 'space',
  spacebar: 'space',
  del: 'delete',
  up: 'arrowup',
  down: 'arrowdown',
  left: 'arrowleft',
  right: 'arrowright',
};

// name -> combinations, added through useLxHotkeys
const customHotkeys = reactive(new Map());

const APPLE_LABELS = {
  mod: '⌘',
  meta: '⌘',
  ctrl: '⌃',
  alt: '⌥',
  shift: '⇧',
};

const DEFAULT_LABELS = {
  mod: 'Ctrl',
  meta: 'Win',
  ctrl: 'Ctrl',
  alt: 'Alt',
  shift: 'Shift',
};

const COMMON_LABELS = {
  escape: 'Esc',
  esc: 'Esc',
  enter: 'Enter',
  space: 'Space',
  ' ': 'Space',
  tab: 'Tab',
  backspace: 'Backspace',
  delete: 'Del',
  arrowup: '↑',
  arrowdown: '↓',
  arrowleft: '←',
  arrowright: '→',
};

// Names from https://www.w3.org/TR/wai-aria-1.2/#aria-keyshortcuts
const ARIA_NAMES = {
  ctrl: 'Control',
  alt: 'Alt',
  shift: 'Shift',
  meta: 'Meta',
  escape: 'Escape',
  esc: 'Escape',
  enter: 'Enter',
  space: 'Space',
  ' ': 'Space',
  tab: 'Tab',
  backspace: 'Backspace',
  delete: 'Delete',
  arrowup: 'ArrowUp',
  arrowdown: 'ArrowDown',
  arrowleft: 'ArrowLeft',
  arrowright: 'ArrowRight',
};

let applePlatform = null;

export function isApplePlatform() {
  if (applePlatform !== null) return applePlatform;
  const nav = globalThis.navigator;
  if (!nav) return false;
  const platform = nav.userAgentData?.platform || nav.platform || nav.userAgent || '';
  applePlatform = /mac|iphone|ipad|ipod/i.test(platform);
  return applePlatform;
}

function cleanCombo(combo) {
  return Array.isArray(combo) ? combo.filter((key) => typeof key === 'string' && key) : [];
}

export const MAX_HOTKEY_COMBOS = 2;

export function getNavHotkeyName(index) {
  return `navItem${index}`;
}

/**
 * @param {string | { name?: string, keys?: string[] | string[][], displayOnly?: boolean } | null} hotkey
 * @returns {boolean} whether only the key tip is shown and something else runs the hotkey
 */
export function isHotkeyDisplayOnly(hotkey) {
  return Boolean(hotkey && typeof hotkey === 'object' && hotkey.displayOnly);
}

/**
 * @param {string | { name?: string, keys?: string[] | string[][], displayOnly?: boolean } | null} hotkey
 * @returns {{ name?: string, keys?: string[] | string[][], displayOnly: true } | null} the same hotkey, only shown
 */
export function toDisplayOnlyHotkey(hotkey) {
  if (!hotkey) return null;
  return { ...(typeof hotkey === 'string' ? { name: hotkey } : hotkey), displayOnly: true };
}

/**
 * @param {string[] | string[][]} keys one combination, or a list of them
 * @param {{ limit?: number }} [options]
 * @returns {string[][]} at most `limit` combinations
 */
export function toHotkeyCombos(keys, { limit = MAX_HOTKEY_COMBOS } = {}) {
  if (!Array.isArray(keys)) return [];
  const combos = keys.some(Array.isArray) ? keys.map(cleanCombo) : [cleanCombo(keys)];
  return combos.filter((combo) => combo.length).slice(0, limit);
}

/**
 * @param {string | string[] | string[][] | { name?: string, keys?: string[] | string[][] }} value
 * @returns {string[][]} up to two combinations, the first is the one shown
 */
export function resolveHotkeyCombos(value) {
  if (Array.isArray(value)) return toHotkeyCombos(value);
  if (value && typeof value === 'object') {
    return Array.isArray(value.keys) ? toHotkeyCombos(value.keys) : resolveHotkeyCombos(value.name);
  }
  if (typeof value !== 'string' || !value) return [];
  if (standardHotkeys[value]) return toHotkeyCombos(standardHotkeys[value].keys);
  return customHotkeys.has(value) ? customHotkeys.get(value).map((combo) => [...combo]) : [];
}

/**
 * @param {string | string[] | string[][] | { name?: string, keys?: string[] | string[][] }} value
 * @returns {string[]} the first combination
 */
export function resolveHotkeyKeys(value) {
  return resolveHotkeyCombos(value)[0] ?? [];
}

export function isStandardHotkey(name) {
  return Object.hasOwn(standardHotkeys, name);
}

export function getCustomHotkeyKeys(name) {
  return customHotkeys.get(name) ?? null;
}

export function setCustomHotkey(name, keys) {
  customHotkeys.set(name, Object.freeze(toHotkeyCombos(keys).map((combo) => Object.freeze(combo))));
}

export function deleteCustomHotkey(name) {
  customHotkeys.delete(name);
}

function normalizeKey(key) {
  const lower = key.toLowerCase();
  return KEY_ALIASES[lower] ?? lower;
}

function comboSignature(combo, apple) {
  const modifiers = new Set();
  let main = null;
  combo.forEach((key) => {
    const lower = key.toLowerCase();
    if (lower === 'mod') modifiers.add(apple ? 'meta' : 'ctrl');
    else if (MODIFIERS.has(lower)) modifiers.add(lower);
    else main = normalizeKey(key);
  });
  if (!main) return null;
  return [...MODIFIER_ORDER.filter((m) => modifiers.has(m)), main].join('+');
}

/**
 * @param {string | string[] | string[][]} value
 * @param {{ apple?: boolean }} [options]
 * @returns {string | null} of the first combination, e.g. `ctrl+shift+s`, null without a main key
 */
export function getHotkeySignature(value, { apple = isApplePlatform() } = {}) {
  return comboSignature(resolveHotkeyKeys(value), apple);
}

/**
 * @param {string | string[] | string[][]} value
 * @param {{ apple?: boolean }} [options]
 * @returns {string[]} one per combination
 */
export function getHotkeySignatures(value, { apple = isApplePlatform() } = {}) {
  return resolveHotkeyCombos(value)
    .map((combo) => comboSignature(combo, apple))
    .filter(Boolean);
}

/**
 * @param {string} key
 * @returns {boolean}
 */
export function isModifierKey(key) {
  return MODIFIERS.has(String(key).toLowerCase());
}

/**
 * @param {KeyboardEvent} event
 * @returns {string | null}
 */
export function getEventSignature(event) {
  const key = event?.key;
  if (!key || EVENT_MODIFIER_KEYS.has(key.toLowerCase())) return null;

  // Code ignores the layout and Alt characters (⌥ N gives "˜" on a Mac)
  let main;
  const code = event.code || '';
  if (/^Key[A-Z]$/.test(code)) main = code.slice(3).toLowerCase();
  else if (/^Digit\d$/.test(code)) main = code.slice(5);
  else if (code === 'Slash') main = '/';
  else main = normalizeKey(key);

  const modifiers = {
    ctrl: event.ctrlKey,
    alt: event.altKey,
    shift: event.shiftKey,
    meta: event.metaKey,
  };
  return [...MODIFIER_ORDER.filter((m) => modifiers[m]), main].join('+');
}

function keyLabel(key, apple) {
  const lower = key.toLowerCase();
  if (MODIFIERS.has(lower)) return (apple ? APPLE_LABELS : DEFAULT_LABELS)[lower];
  if (apple && lower === 'backspace') return '⌫';
  if (COMMON_LABELS[lower]) return COMMON_LABELS[lower];
  return key.length === 1 ? key.toUpperCase() : key;
}

/**
 * @param {string | string[] | string[][]} value
 * @param {{ apple?: boolean }} [options]
 * @returns {string[]} of the first combination
 */
export function getHotkeyLabels(value, { apple = isApplePlatform() } = {}) {
  return resolveHotkeyKeys(value).map((key) => keyLabel(key, apple));
}

/**
 * @param {string | string[] | string[][]} value
 * @param {{ apple?: boolean }} [options]
 * @returns {string[][]} one list of labels per combination
 */
export function getHotkeyComboLabels(value, { apple = isApplePlatform() } = {}) {
  return resolveHotkeyCombos(value).map((combo) => combo.map((key) => keyLabel(key, apple)));
}

/**
 * @param {string | string[] | string[][]} value
 * @param {{ apple?: boolean, separator?: string, comboSeparator?: string }} [options]
 * @returns {string} e.g. `F1 / Alt + H`
 */
export function formatHotkey(
  value,
  { apple = isApplePlatform(), separator = ' + ', comboSeparator = ' / ' } = {}
) {
  return getHotkeyComboLabels(value, { apple })
    .map((labels) => labels.join(separator))
    .join(comboSeparator);
}

function ariaCombo(combo, apple) {
  return combo
    .map((key) => {
      const lower = key.toLowerCase();
      if (lower === 'mod') return apple ? 'Meta' : 'Control';
      if (ARIA_NAMES[lower]) return ARIA_NAMES[lower];
      return key.length === 1 ? key.toUpperCase() : key;
    })
    .join('+');
}

/**
 * @param {string | string[] | string[][]} value
 * @param {{ apple?: boolean }} [options]
 * @returns {string | null} combinations separated by a space, as `aria-keyshortcuts` takes them
 */
export function getAriaKeyShortcuts(value, { apple = isApplePlatform() } = {}) {
  const combos = resolveHotkeyCombos(value);
  if (!combos.length) return null;
  return combos.map((combo) => ariaCombo(combo, apple)).join(' ');
}
