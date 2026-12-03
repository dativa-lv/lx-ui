# Hotkeys

Keyboard shortcuts with one shared vocabulary, so apps do not invent their own.

## Standard hotkeys

`lxHotkeyUtils.standardHotkeys`. `mod` is ⌘ on Apple devices and Ctrl elsewhere.

| Name           | Keys      |
| -------------- | --------- |
| `save`         | `mod` `S` |
| `help`         | `F1`      |
| `edit`         | `F2`      |
| `search`       | `F3`      |
| `globalSearch` | `mod` `K` |
| `hotkeyList`   | `mod` `/` |

## Using hotkeys

### Standard hotkey

Pass its name – no registration or keys needed.

```vue
<!-- Button: the hotkey clicks it, so @click runs -->
<LxButton label="Save" icon="save" hotkey="save" @click="save" />
```

```js
// Action definitions (LxDropDownMenu, LxActionButton); works while the menu is closed
const actions = [
  { id: 'save', name: 'Save', icon: 'save', hotkey: 'save' },
  { id: 'edit', name: 'Edit', icon: 'edit', hotkey: 'edit' },
];

// No button behind it
const hotkeys = useLxHotkeys();
hotkeys.register('help');
hotkeys.on('help', () => openHelp());
```

Everything else is handled: ⌘ on Apple and Ctrl elsewhere, the key tip in the tooltip or menu item,
`aria-keyshortcuts`, the entry in the hotkey list, and skipping the hotkey while the component is
disabled, busy, hidden, behind a modal, or hotkeys are switched off.

### Custom combination

Give it a unique `name` and the `keys`. A button or action registers it by itself, the same as a
standard hotkey.

```vue
<LxButton
  label="Archive"
  icon="archive"
  :hotkey="{ name: 'archive', keys: ['alt', 'a'] }"
  @click="archive"
/>
```

```js
// Action definition
{ id: 'archive', name: 'Archive', icon: 'archive', hotkey: { name: 'archive', keys: ['alt', 'a'] } }
```

Only without a button or action do you register it yourself; `label` names it in the hotkey list.

```js
hotkeys.register({ name: 'archive', keys: ['alt', 'a'], label: 'Archive' });
hotkeys.on('archive', () => archive());
```

While `archive` is registered, other places can refer to it by name alone (`hotkey="archive"`).

Keys:

- Modifiers: `mod` (⌘ on Apple, Ctrl elsewhere), `ctrl`, `alt`, `shift`, `meta`. Prefer `mod`, so
  the hotkey feels native on both platforms.
- Main key: a letter or digit, `F1`–`F12`, `enter`, `escape`, `backspace`, `delete`, `tab`,
  `space`, arrows (`arrowup`…), `/`.
- A custom hotkey needs at least one modifier and exactly one main key – `['a']` or
  `['ctrl', 'a', 'b']` is not registered.
- To work while typing in a field, use `mod`, `ctrl` or `alt`, or an F-key; `shift` alone is
  ignored there.
- Avoid combinations the browser or OS keeps for itself (⌘W, ⌘T, ⌘Q, Ctrl+Tab) – they never reach
  the page.

## `useLxHotkeys`

Registers the hotkeys available in the current view. The shell, a view and any component can
register; whatever is mounted right now is what is available.

```js
import { useLxHotkeys } from '@dativa-lv/lx-ui';

const hotkeys = useLxHotkeys();

hotkeys.register('save');
hotkeys.register({ name: 'archive', keys: ['alt', 'a'] }); // custom, valid only while registered
hotkeys.register(['help', 'edit']);

hotkeys.on('save', () => saveForm());
```

Registrations and `on` handlers made during a component's setup are released when it unmounts.
Outside a component, call the function `register` / `on` returns, or `unregister(name)`.

| Member               | Description                                                               |
| -------------------- | ------------------------------------------------------------------------- |
| `register(value)`    | Name, `{ name, keys?, label? }`, or a list. Returns a release function    |
| `unregister(name)`   | Releases this caller's registrations of `name`                            |
| `on(name, handler)`  | Calls `handler(detail)` when `name` is pressed, see the event below       |
| `isRegistered(name)` | Whether anyone has `name` registered                                      |
| `available`          | Computed list of `{ name, keys, custom, label, keyLabel }` registered now |
| `enabled`            | Writable computed; `false` switches all hotkeys off globally              |

Rules:

- Names are unique. A standard name cannot be given other keys, and a custom name cannot be
  registered again with different keys – both log a warning and keep the first keys.
- The same name may be registered by several owners; it stays until the last one releases it.
- Two names on the same keys log a warning; both are triggered.
- In text fields only F-keys and combinations with Ctrl, ⌘ or Alt work, so typing is not hijacked.
- Key repeats and events a component already handled (`preventDefault`) are ignored.

## `lxHotkeyActionClick`

Every registered hotkey that is pressed dispatches a `CustomEvent` on `window` and prevents the
browser's own action (Ctrl+S, F1, F3…).

```js
import { LX_HOTKEY_EVENT } from '@dativa-lv/lx-ui'; // 'lxHotkeyActionClick'

window.addEventListener(LX_HOTKEY_EVENT, (e) => {
  // handled: a component already acted on it (listeners added before it see false)
  const { name, keys, originalEvent, handled } = e.detail;
});
```

## Components

`hotkey` takes a hotkey name, or `{ name, keys }` for a custom one.

- `LxButton` – `hotkey` registers the hotkey and clicks the button when it is pressed. The key tip is
  shown in the tooltip (inside the item for `kind="menuitem"`) and `aria-keyshortcuts` is set.
- Action definitions – `hotkey` field. `LxActionButton` passes it to `LxButton`; `LxDropDownMenu`
  runs its actions' hotkeys while the menu is closed, with the confirmation dialog for
  `requiresConfirmation`. Toggles, tag groups and `href` / `to` actions are not run by hotkey.
- `LxKeyTip` – `<LxKeyTip value="save" />` renders `⌘ S` as nested `<kbd>` elements, without a `+`
  between them.
- `v-tooltip` – `{ value, hotkey }` shows the key tip on its own line under the text, without
  registering anything.

A component does nothing on its hotkey while it is disabled, busy or loading, hidden, or `inert`
(behind an open modal – the shell marks the background `inert`). When several components share a
hotkey, the first one able to act sets `detail.handled`, and the others skip it. First means first
registered, so a shell hotkey such as `globalSearch` wins over a page button that reuses it. The
first time a press finds more than one of them able to act, a warning names the hotkey.

## Accessibility settings

- The shell's accessibility menu has a "Keyboard shortcuts" toggle that switches hotkeys off globally
  (`enabled`), and a "Keyboard shortcut list" item that opens
  `LxHotkeyList` in a modal over the view.
- `LxAccessibilitySettings` has a "Keyboard shortcuts" block under interactions with the same switch
  and, expanded, `LxHotkeyList`. On its own route it lists only that route's hotkeys.
- `LxShell` registers `hotkeyList` (`mod` `/`), which opens the same modal.
- `LxShell` remembers the switch in `localStorage` (`<systemId>-hotkeys`).

`LxHotkeyList` lists `available` in a two-column `LxList`, with its search (`hasSearch`) that matches
the label or the keys ("⌘S", "ctrl s"). Each hotkey is shown by `label`: `LxButton` and
`LxDropDownMenu` pass their own label, standard hotkeys fall back to the `hotkeySave`,
`hotkeyHelp`… texts, anything else to its name. Its texts (`empty`, `disabled`, `searchPlaceholder`, `search`, `clear`, `overflowMenu`, `notFound`, `hotkey…`) are set globally with
`setLxComponentTexts({ LxHotkeyList })`.
