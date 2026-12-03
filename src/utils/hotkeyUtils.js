// See docs/Hotkeys.md
import { reactive } from 'vue';

// `mod` is ⌘ on Apple, Ctrl elsewhere
export const standardHotkeys = Object.freeze({
  save: Object.freeze({ keys: Object.freeze(['mod', 's']) }),
  help: Object.freeze({ keys: Object.freeze(['F1']) }),
  edit: Object.freeze({ keys: Object.freeze(['F2']) }),
  search: Object.freeze({ keys: Object.freeze(['F3']) }),
  globalSearch: Object.freeze({ keys: Object.freeze(['mod', 'k']) }),
  hotkeyList: Object.freeze({ keys: Object.freeze(['mod', '/']) }),
});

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

// name -> keys, added through useLxHotkeys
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

/**
 * @param {string | string[] | { name?: string, keys?: string[] }} value
 * @returns {string[]}
 */
export function resolveHotkeyKeys(value) {
  if (Array.isArray(value)) return value.filter((key) => typeof key === 'string' && key);
  if (value && typeof value === 'object') {
    return Array.isArray(value.keys)
      ? resolveHotkeyKeys(value.keys)
      : resolveHotkeyKeys(value.name);
  }
  if (typeof value !== 'string' || !value) return [];
  if (standardHotkeys[value]) return [...standardHotkeys[value].keys];
  return customHotkeys.has(value) ? [...customHotkeys.get(value)] : [];
}

export function isStandardHotkey(name) {
  return Object.hasOwn(standardHotkeys, name);
}

export function getCustomHotkeyKeys(name) {
  return customHotkeys.get(name) ?? null;
}

export function setCustomHotkey(name, keys) {
  customHotkeys.set(name, Object.freeze([...keys]));
}

export function deleteCustomHotkey(name) {
  customHotkeys.delete(name);
}

function normalizeKey(key) {
  const lower = key.toLowerCase();
  return KEY_ALIASES[lower] ?? lower;
}

/**
 * @param {string | string[]} value
 * @param {{ apple?: boolean }} [options]
 * @returns {string | null} e.g. `ctrl+shift+s`, null without a main key
 */
export function getHotkeySignature(value, { apple = isApplePlatform() } = {}) {
  const modifiers = new Set();
  let main = null;
  resolveHotkeyKeys(value).forEach((key) => {
    const lower = key.toLowerCase();
    if (lower === 'mod') modifiers.add(apple ? 'meta' : 'ctrl');
    else if (MODIFIERS.has(lower)) modifiers.add(lower);
    else main = normalizeKey(key);
  });
  if (!main) return null;
  return [...MODIFIER_ORDER.filter((m) => modifiers.has(m)), main].join('+');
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
 * @param {string | string[]} value
 * @param {{ apple?: boolean }} [options]
 * @returns {string[]}
 */
export function getHotkeyLabels(value, { apple = isApplePlatform() } = {}) {
  return resolveHotkeyKeys(value).map((key) => keyLabel(key, apple));
}

/**
 * @param {string | string[]} value
 * @param {{ apple?: boolean, separator?: string }} [options]
 * @returns {string}
 */
export function formatHotkey(value, { apple = isApplePlatform(), separator = ' + ' } = {}) {
  return getHotkeyLabels(value, { apple }).join(separator);
}

/**
 * @param {string | string[]} value
 * @param {{ apple?: boolean }} [options]
 * @returns {string | null}
 */
export function getAriaKeyShortcuts(value, { apple = isApplePlatform() } = {}) {
  const keys = resolveHotkeyKeys(value);
  if (!keys.length) return null;
  return keys
    .map((key) => {
      const lower = key.toLowerCase();
      if (lower === 'mod') return apple ? 'Meta' : 'Control';
      if (ARIA_NAMES[lower]) return ARIA_NAMES[lower];
      return key.length === 1 ? key.toUpperCase() : key;
    })
    .join('+');
}
