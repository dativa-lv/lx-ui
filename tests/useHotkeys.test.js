import { describe, test, expect, afterEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick } from 'vue';
import useHotkeys from '@/hooks/useHotkeys';
import { getHotkeyLabels, getEventSignature, getHotkeySignature } from '@/utils/hotkeyUtils';
import * as devUtils from '@/utils/devUtils';

const cleanups = [];

afterEach(() => {
  cleanups.splice(0).forEach((fn) => fn());
  document.body.innerHTML = '';
});

function press(init, target = document.body) {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

function capture(...names) {
  const pressed = [];
  const hotkeys = useHotkeys();
  names.forEach((name) => cleanups.push(hotkeys.on(name, (detail) => pressed.push(detail.name))));
  return pressed;
}

function use() {
  const hotkeys = useHotkeys();
  cleanups.push(() => {
    hotkeys.available.value.forEach(({ name }) => hotkeys.unregister(name));
    hotkeys.enabled.value = true;
  });
  return hotkeys;
}

describe('hotkey signatures', () => {
  test('mod follows the platform', () => {
    expect(getHotkeySignature('save', { apple: true })).toBe('meta+s');
    expect(getHotkeySignature('save', { apple: false })).toBe('ctrl+s');
    expect(getHotkeySignature(['shift', 'alt', 'Esc'])).toBe('alt+shift+escape');
    expect(getHotkeySignature(['shift'])).toBe(null);
  });

  test('events use the physical letter', () => {
    expect(getEventSignature({ key: '˜', code: 'KeyN', altKey: true })).toBe('alt+n');
    expect(getEventSignature({ key: '!', code: 'Digit1', shiftKey: true })).toBe('shift+1');
    expect(getEventSignature({ key: 'F1', code: 'F1' })).toBe('f1');
    expect(getEventSignature({ key: 'Shift', code: 'ShiftLeft', shiftKey: true })).toBe(null);
  });
});

describe('useHotkeys', () => {
  test('a registered hotkey calls its handlers and blocks the browser default', () => {
    const names = capture('help');
    use().register('help');
    const event = press({ key: 'F1', code: 'F1' });
    expect(names).toEqual(['help']);
    expect(event.defaultPrevented).toBe(true);
  });

  test('handlers run in the order they were added, an error in one does not stop the others', () => {
    const logError = vi.spyOn(devUtils, 'logError').mockImplementation(() => {});
    cleanups.push(() => logError.mockRestore());
    const order = [];
    const hotkeys = use();
    hotkeys.register('help');
    cleanups.push(
      hotkeys.on('help', () => {
        order.push('first');
        throw new Error('broken');
      }),
      hotkeys.on('help', (detail) => order.push(detail.name))
    );
    press({ key: 'F1', code: 'F1' });
    expect(order).toEqual(['first', 'help']);
    expect(logError).toHaveBeenCalledTimes(1);
  });

  test('nothing is dispatched on window', () => {
    const onWindow = vi.fn();
    window.addEventListener('lxHotkeyActionClick', onWindow);
    cleanups.push(() => window.removeEventListener('lxHotkeyActionClick', onWindow));
    use().register('help');
    press({ key: 'F1', code: 'F1' });
    expect(onWindow).not.toHaveBeenCalled();
  });

  test('unregistered keys are left alone', () => {
    const names = capture('help');
    use().register('help');
    const event = press({ key: 'F2', code: 'F2' });
    expect(names).toEqual([]);
    expect(event.defaultPrevented).toBe(false);
  });

  test('custom hotkeys need keys and resolve by name afterwards', () => {
    const names = capture('archive');
    const hotkeys = use();
    hotkeys.register({ name: 'archive', keys: ['alt', 'a'] });
    expect(getHotkeyLabels('archive', { apple: false })).toEqual(['Alt', 'A']);
    press({ key: 'å', code: 'KeyA', altKey: true });
    expect(names).toEqual(['archive']);

    hotkeys.unregister('archive');
    expect(getHotkeyLabels('archive')).toEqual([]);
  });

  test('custom hotkeys need a modifier and exactly one main key', () => {
    const hotkeys = use();
    hotkeys.register([
      { name: 'plain', keys: ['a'] },
      { name: 'chord', keys: ['ctrl', 'a', 'b'] },
      { name: 'modifiers', keys: ['ctrl', 'shift'] },
    ]);
    expect(hotkeys.available.value).toEqual([]);
  });

  test('a custom name cannot be reused with other keys, nor a standard one redefined', () => {
    const hotkeys = use();
    hotkeys.register({ name: 'archive', keys: ['alt', 'a'] });
    hotkeys.register({ name: 'archive', keys: ['alt', 'b'] });
    hotkeys.register({ name: 'help', keys: ['alt', 'h'] });
    const byName = Object.fromEntries(hotkeys.available.value.map((e) => [e.name, e.keys]));
    expect(byName).toEqual({ archive: ['alt', 'a'], help: ['F1'] });
  });

  test('unknown names are not registered', () => {
    const hotkeys = use();
    hotkeys.register('doesNotExist');
    expect(hotkeys.available.value).toEqual([]);
  });

  test('the same hotkey from two owners stays until both release it', () => {
    const first = use();
    const second = use();
    const releaseFirst = first.register('save');
    second.register('save');
    releaseFirst();
    expect(first.isRegistered('save')).toBe(true);
    second.unregister('save');
    expect(first.isRegistered('save')).toBe(false);
  });

  test('a label is dropped when its owner releases the hotkey', () => {
    const shell = use();
    const button = use();
    shell.register('hotkeyList');
    const release = button.register({ name: 'hotkeyList', label: 'Download game' });
    expect(shell.available.value[0].label).toBe('Download game');
    release();
    expect(shell.available.value[0].label).toBe(null);
  });

  test('a hotkey is usable while one of its targets can be reached', () => {
    const hotkeys = use();
    const inside = document.createElement('button');
    const host = document.createElement('div');
    host.inert = true;
    host.appendChild(inside);
    document.body.appendChild(host);
    const release = hotkeys.register({ name: 'help', target: () => inside });
    expect(hotkeys.isUsable('help')).toBe(false);

    hotkeys.register('help');
    expect(hotkeys.isUsable('help')).toBe(true);
    hotkeys.unregister('help');
    release();
    expect(hotkeys.isUsable('help')).toBe(false);
  });

  test('warns once when two reachable owners share a hotkey', () => {
    const warnSpy = vi.spyOn(devUtils, 'logWarn').mockImplementation(() => {});
    const hotkeys = use();
    const [first, second] = [document.createElement('button'), document.createElement('button')];
    const host = document.createElement('div');
    host.inert = true;
    host.appendChild(second);
    document.body.append(first, host);
    hotkeys.register([
      { name: 'shared', keys: ['alt', 'q'], target: () => first },
      { name: 'shared', keys: ['alt', 'q'], target: () => second },
    ]);
    const pressAltQ = () => press({ key: 'œ', code: 'KeyQ', altKey: true });
    const sharedWarnings = () =>
      warnSpy.mock.calls.filter(([m]) => m.includes('"shared" is used by'));

    pressAltQ();
    expect(sharedWarnings()).toHaveLength(0);

    host.inert = false;
    pressAltQ();
    pressAltQ();
    expect(sharedWarnings()).toHaveLength(1);
    warnSpy.mockRestore();
  });

  test('registrations from a component are released on unmount', async () => {
    const Child = defineComponent({
      setup() {
        useHotkeys().register(['edit', { name: 'duplicate', keys: ['mod', 'd'] }]);
        return () => h('div');
      },
    });
    const hotkeys = use();
    const wrapper = mount(Child);
    await nextTick();
    expect(hotkeys.available.value.map((e) => e.name)).toEqual(['edit', 'duplicate']);
    wrapper.unmount();
    expect(hotkeys.available.value).toEqual([]);
  });

  test('on() handles one name and is removed with its owner', async () => {
    const handler = vi.fn();
    const Child = defineComponent({
      setup() {
        const hotkeys = useHotkeys();
        hotkeys.register(['help', 'edit']);
        hotkeys.on('help', handler);
        return () => h('div');
      },
    });
    const wrapper = mount(Child);
    press({ key: 'F2', code: 'F2' });
    press({ key: 'F1', code: 'F1' });
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler.mock.calls[0][0].name).toBe('help');

    wrapper.unmount();
    use().register('help');
    press({ key: 'F1', code: 'F1' });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  test('Shift combinations do not fire while typing, F-keys and other modifiers do', () => {
    const names = capture('next', 'help', 'dup');
    use().register([
      { name: 'next', keys: ['shift', 'n'] },
      'help',
      { name: 'dup', keys: ['ctrl', 'd'] },
    ]);
    const input = document.createElement('input');
    document.body.appendChild(input);

    press({ key: 'N', code: 'KeyN', shiftKey: true }, input);
    press({ key: 'F1', code: 'F1' }, input);
    press({ key: 'd', code: 'KeyD', ctrlKey: true }, input);
    press({ key: 'N', code: 'KeyN', shiftKey: true });
    expect(names).toEqual(['help', 'dup', 'next']);
  });

  test('repeats and already handled events are ignored', () => {
    const names = capture('help');
    use().register('help');
    press({ key: 'F1', code: 'F1', repeat: true });
    const handled = new KeyboardEvent('keydown', { key: 'F1', code: 'F1', cancelable: true });
    handled.preventDefault();
    window.dispatchEvent(handled);
    expect(names).toEqual([]);
  });

  test('can be switched off globally', () => {
    const names = capture('help');
    const hotkeys = use();
    hotkeys.register('help');
    hotkeys.enabled.value = false;
    press({ key: 'F1', code: 'F1' });
    expect(names).toEqual([]);
    hotkeys.enabled.value = true;
    press({ key: 'F1', code: 'F1' });
    expect(names).toEqual(['help']);
  });
});

describe('several combinations', () => {
  test('help runs on F1 and Alt+H, the detail names the pressed keys', () => {
    const details = [];
    const hotkeys = use();
    cleanups.push(hotkeys.on('help', (detail) => details.push(detail.keys.join('+'))));
    hotkeys.register('help');
    press({ key: 'F1', code: 'F1' });
    press({ key: 'h', code: 'KeyH', altKey: true });
    expect(details).toEqual(['F1', 'alt+h']);
    const help = hotkeys.available.value.find((hk) => hk.name === 'help');
    expect(help.keys).toEqual(['F1']);
    expect(help.combos).toEqual([['F1'], ['alt', 'h']]);
    expect(help.keyLabel).toBe('F1');
  });

  test('a custom hotkey can have several combinations, each with a modifier', () => {
    const names = capture('archive');
    const hotkeys = use();
    hotkeys.register({
      name: 'archive',
      keys: [
        ['alt', 'a'],
        ['ctrl', 'shift', 'a'],
      ],
    });
    press({ key: 'a', code: 'KeyA', altKey: true });
    press({ key: 'A', code: 'KeyA', ctrlKey: true, shiftKey: true });
    expect(names).toEqual(['archive', 'archive']);

    const warn = vi.spyOn(devUtils, 'logWarn').mockImplementation(() => {});
    cleanups.push(() => warn.mockRestore());
    hotkeys.register({ name: 'broken', keys: [['alt', 'b'], ['b']] });
    expect(hotkeys.isRegistered('broken')).toBe(false);

    hotkeys.register({
      name: 'many',
      keys: [
        ['alt', '1'],
        ['alt', '2'],
        ['alt', '3'],
      ],
    });
    expect(warn.mock.calls.some(([message]) => message.includes('more than 2'))).toBe(true);
    expect(hotkeys.available.value.find((hk) => hk.name === 'many').combos).toEqual([
      ['alt', '1'],
      ['alt', '2'],
    ]);
    names.length = 0;
    press({ key: '3', code: 'Digit3', altKey: true });
    expect(names).toEqual([]);
  });

  test('copy, paste, cut, undo and redo are left to the browser in fields and on selected text', () => {
    const names = capture('copy', 'undo');
    use().register(['copy', 'undo']);
    const input = document.createElement('input');
    const text = document.createElement('p');
    text.textContent = 'Some text';
    document.body.append(input, text);

    const inField = press({ key: 'c', code: 'KeyC', ctrlKey: true }, input);
    expect(inField.defaultPrevented).toBe(false);

    window.getSelection().selectAllChildren(text);
    const onSelection = press({ key: 'z', code: 'KeyZ', ctrlKey: true });
    expect(onSelection.defaultPrevented).toBe(false);
    window.getSelection().removeAllRanges();

    const elsewhere = press({ key: 'c', code: 'KeyC', ctrlKey: true });
    expect(elsewhere.defaultPrevented).toBe(true);
    expect(names).toEqual(['copy']);
  });
});
