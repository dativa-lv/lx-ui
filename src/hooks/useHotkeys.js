// See docs/Hotkeys.md
import { computed, getCurrentScope, onScopeDispose, reactive, ref } from 'vue';
import { isClient } from '@vueuse/core';
import useLx from '@/hooks/useLx';
import { logError, logWarn } from '@/utils/devUtils';
import {
  deleteCustomHotkey,
  formatHotkey,
  getCustomHotkeyKeys,
  getEventSignature,
  getHotkeySignatures,
  isApplePlatform,
  MAX_HOTKEY_COMBOS,
  isModifierKey,
  isStandardHotkey,
  nativeEditingHotkeys,
  resolveHotkeyCombos,
  setCustomHotkey,
  toHotkeyCombos,
} from '@/utils/hotkeyUtils';

const registry = reactive(new Map());
// { name, handler } in the order they were added, so the first able owner acts
const handlers = new Set();
const enabled = ref(true);
let listenerBound = false;

const EDITABLE_INPUT_TYPES = new Set([
  'text',
  'search',
  'email',
  'password',
  'tel',
  'url',
  'number',
  'date',
  'datetime-local',
  'month',
  'time',
  'week',
]);

function warn(message) {
  logWarn(`useLxHotkeys: ${message}`, useLx().getGlobals()?.environment);
}

function isEditableTarget(event) {
  const target = event.composedPath?.()[0] ?? event.target;
  if (!(target instanceof Element)) return false;
  if (target.isContentEditable) return true;
  if (target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return true;
  return (
    target.tagName === 'INPUT' && EDITABLE_INPUT_TYPES.has((target.type || 'text').toLowerCase())
  );
}

// ⌥ types characters on Apple (⌥ A is ā on the Latvian layout), so there Alt alone is not enough
function worksWhileTyping(signature) {
  const parts = signature.split('+');
  const main = parts.at(-1);
  if (/^f\d{1,2}$/.test(main) || parts.includes('ctrl') || parts.includes('meta')) return true;
  return parts.includes('alt') && !isApplePlatform();
}

const NATIVE_EDITING = new Set(nativeEditingHotkeys);

function hasTextSelection() {
  const selection = globalThis.getSelection?.();
  return Boolean(selection && !selection.isCollapsed && selection.toString());
}

/**
 * @param {Element | null | undefined} el
 */
export function isHotkeyTarget(el) {
  if (!(el instanceof Element) || !el.isConnected) return false;
  if (el.closest('[inert]')) return false;
  return typeof el.checkVisibility === 'function'
    ? el.checkVisibility({ visibilityProperty: true })
    : true;
}

const warnedShared = new Set();

// The first registered owner acts, so a second one that is reachable at the same time never runs
function warnIfShared(entry) {
  if (warnedShared.has(entry.name)) return;
  const reachable = entry.owners.filter(({ target }) => !target || isHotkeyTarget(target()));
  if (reachable.length < 2) return;
  warnedShared.add(entry.name);
  warn(
    `"${entry.name}" is used by ${reachable.length} components at once; only the first registered one acts.`
  );
}

function onKeydown(event) {
  if (!enabled.value || event.defaultPrevented || event.repeat || event.isComposing) return;

  const signature = getEventSignature(event);
  if (!signature) return;

  const editable = isEditableTarget(event);
  if (editable && !worksWhileTyping(signature)) return;
  const leaveToBrowser = editable || hasTextSelection();
  const matches = [...registry.values()].filter(
    (entry) =>
      getHotkeySignatures(entry.combos).includes(signature) &&
      !(leaveToBrowser && NATIVE_EDITING.has(entry.name))
  );
  if (!matches.length) return;

  // Blocks the browser's own Ctrl+S, F1, F3…
  event.preventDefault();
  matches.forEach(warnIfShared);
  matches.forEach((entry) => {
    const detail = {
      name: entry.name,
      keys: [...entry.combos.find((combo) => getHotkeySignatures(combo).includes(signature))],
      originalEvent: event,
      handled: false,
    };
    [...handlers]
      .filter((item) => item.name === entry.name)
      .forEach(({ handler }) => {
        try {
          handler(detail);
        } catch (error) {
          logError(error, useLx().getGlobals()?.environment);
        }
      });
  });
}

function syncListener() {
  const needed = registry.size > 0;
  if (needed && !listenerBound) globalThis.addEventListener('keydown', onKeydown);
  if (!needed && listenerBound) globalThis.removeEventListener('keydown', onKeydown);
  listenerBound = needed;
}

function sameKeys(a, b) {
  const first = getHotkeySignatures(a);
  const second = getHotkeySignatures(b);
  return first.length === second.length && first.every((sig) => second.includes(sig));
}

function isValidCombo(combo) {
  const mainKeys = combo.filter((key) => !isModifierKey(key));
  return mainKeys.length === 1 && mainKeys.length < combo.length;
}

function resolveCustomDefinition(name, keys, label, target) {
  const existing = getCustomHotkeyKeys(name);
  if (!keys) {
    if (existing) return { name, combos: resolveHotkeyCombos(name), custom: true, label, target };
    warn(`"${name}" is not a standard hotkey. Custom hotkeys need { name, keys }.`);
    return null;
  }
  if (existing && !sameKeys(keys, existing)) {
    warn(`"${name}" is already registered with other keys. Hotkey names must be unique.`);
    return null;
  }
  if (!keys.length || !keys.every(isValidCombo)) {
    warn(`"${name}" needs at least one modifier and exactly one other key in each combination.`);
    return null;
  }
  return { name, combos: keys, custom: true, label, target };
}

function resolveDefinition(value) {
  const name = typeof value === 'string' ? value : value?.name;
  let keys =
    typeof value === 'object' && Array.isArray(value?.keys)
      ? toHotkeyCombos(value.keys, { limit: Infinity })
      : null;
  const label = typeof value?.label === 'string' && value.label.trim() ? value.label : null;
  const target = typeof value?.target === 'function' ? value.target : null;

  if (typeof name !== 'string' || !name) {
    warn('a hotkey needs a name.');
    return null;
  }
  if (keys?.length > MAX_HOTKEY_COMBOS) {
    warn(
      `"${name}" has more than ${MAX_HOTKEY_COMBOS} key combinations, only the first ${MAX_HOTKEY_COMBOS} are used.`
    );
    keys = keys.slice(0, MAX_HOTKEY_COMBOS);
  }

  if (isStandardHotkey(name)) {
    if (keys && !sameKeys(keys, name)) {
      warn(
        `"${name}" is a standard hotkey and cannot be redefined. Give the custom one its own name.`
      );
    }
    return { name, combos: resolveHotkeyCombos(name), custom: false, label, target };
  }

  return resolveCustomDefinition(name, keys, label, target);
}

function acquire(definition) {
  const owner = { label: definition.label, target: definition.target };
  const entry = registry.get(definition.name);
  if (entry) {
    entry.owners.push(owner);
  } else {
    const signatures = getHotkeySignatures(definition.combos);
    const clash = [...registry.values()].find((e) =>
      getHotkeySignatures(e.combos).some((sig) => signatures.includes(sig))
    );
    if (clash) {
      warn(`"${definition.name}" uses the same keys as "${clash.name}", both will be triggered.`);
    }
    if (definition.custom) setCustomHotkey(definition.name, definition.combos);
    registry.set(definition.name, {
      name: definition.name,
      combos: definition.combos,
      custom: definition.custom,
      // One per registration, so a label leaves with its owner
      owners: [owner],
    });
    syncListener();
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    const current = registry.get(definition.name);
    if (!current) return;
    current.owners.splice(current.owners.indexOf(owner), 1);
    if (current.owners.length) return;
    registry.delete(definition.name);
    if (current.custom) deleteCustomHotkey(definition.name);
    syncListener();
  };
}

function isRegistered(name) {
  return registry.has(name);
}

// Not reactive: inert and visibility are read from the DOM at call time
function isUsable(name) {
  const owners = registry.get(name)?.owners ?? [];
  return owners.some(({ target }) => !target || isHotkeyTarget(target()));
}

export default function useHotkeys() {
  // name -> release functions of this caller's registrations
  const own = new Map();
  const ownHandlers = new Set();

  function registerOne(value) {
    if (!isClient) return () => {};
    const definition = resolveDefinition(value);
    if (!definition) return () => {};
    const release = acquire(definition);
    if (!own.has(definition.name)) own.set(definition.name, new Set());
    own.get(definition.name).add(release);
    return () => {
      release();
      own.get(definition.name)?.delete(release);
    };
  }

  /**
   * @param {string | { name: string, keys?: string[] | string[][], label?: string, target?: () => Element | null } | Array<string | { name: string, keys?: string[] | string[][], label?: string, target?: () => Element | null }>} value
   * @returns {() => void}
   */
  function register(value) {
    const releases = (Array.isArray(value) ? value : [value]).map(registerOne);
    return () => releases.forEach((release) => release());
  }

  function unregister(name) {
    own.get(name)?.forEach((release) => release());
    own.delete(name);
  }

  /**
   * @param {string} name
   * @param {(detail: { name: string, keys: string[], originalEvent: KeyboardEvent }) => void} handler
   * @returns {() => void}
   */
  function on(name, handler) {
    if (!isClient) return () => {};
    const item = { name, handler };
    handlers.add(item);
    ownHandlers.add(item);
    return () => {
      handlers.delete(item);
      ownHandlers.delete(item);
    };
  }

  function dispose() {
    [...own.keys()].forEach(unregister);
    ownHandlers.forEach((item) => handlers.delete(item));
    ownHandlers.clear();
  }

  if (getCurrentScope()) onScopeDispose(dispose);

  const available = computed(() =>
    [...registry.values()].map(({ name, combos, custom, owners }) => ({
      name,
      keys: [...combos[0]],
      combos: combos.map((combo) => [...combo]),
      custom,
      label: owners.find((owner) => owner.label)?.label ?? null,
      keyLabel: formatHotkey(combos[0]),
    }))
  );

  const isEnabled = computed({
    get: () => enabled.value,
    set: (value) => {
      enabled.value = Boolean(value);
    },
  });

  return { register, unregister, on, isRegistered, isUsable, available, enabled: isEnabled };
}
