# Hotkeys

Keyboard shortcuts with one shared vocabulary, so apps do not invent their own.

## Standard hotkeys

`lxHotkeyUtils.standardHotkeys`. `mod` is ⌘ on Apple devices and Ctrl elsewhere. A hotkey can have
two combinations; either one runs it. Key tips and tooltips show the first one (`F1`), the
hotkey list shows both as separate key tips.

| Name                    | Keys                  |
| ----------------------- | --------------------- |
| `save`                  | `mod` `S`             |
| `help`                  | `F1`, `alt` `H`       |
| `edit`                  | `F2`                  |
| `search`                | `F3`                  |
| `copy`                  | `mod` `C`             |
| `paste`                 | `mod` `V`             |
| `cut`                   | `mod` `X`             |
| `undo`                  | `mod` `Z`             |
| `redo`                  | `mod` `Y`             |
| `export`                | `alt` `shift` `E`     |
| `import`                | `alt` `shift` `I`     |
| `alerts`                | `alt` `shift` `N`     |
| `megaMenu`              | `alt` `shift` `M`     |
| `accessibilitySettings` | `alt` `0`             |
| `globalSearch`          | `mod` `K`             |
| `hotkeyList`            | `mod` `/`             |
| nav items (`LxShell`)   | `alt` `1` … `alt` `9` |

`copy`, `paste`, `cut`, `undo` and `redo` stay the browser's own in text fields and while text is
selected; elsewhere a registered one runs instead.

## Using hotkeys

### Standard hotkey

Pass its name – no registration or keys needed.

```vue
<!-- Button: the hotkey clicks it, so @click runs -->
<LxButton label="Save" icon="save" hotkey="save" @click="save" />
```

```js
// Action definitions of any component (LxToolbar, LxForm, LxDataGrid, LxDropDownMenu…);
// also work while the action sits in a closed menu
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

Two combinations are a list of key lists. The first one is shown in key tips and tooltips, the
hotkey list shows both. Combinations past the second are ignored with a warning:

```js
{ name: 'archive', keys: [['alt', 'a'], ['mod', 'shift', 'a']] }
```

Keys:

- Modifiers: `mod` (⌘ on Apple, Ctrl elsewhere), `ctrl`, `alt`, `shift`, `meta`. Prefer `mod`, so
  the hotkey feels native on both platforms.
- Main key: a letter or digit, `F1`–`F12`, `enter`, `escape`, `backspace`, `delete`, `tab`,
  `space`, arrows (`arrowup`…), `/`.
- Each combination of a custom hotkey needs at least one modifier and exactly one main key –
  `['a']` or `['ctrl', 'a', 'b']` is not registered. Single character keys are never hotkeys
  ([WCAG 2.1.4](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html)).
- To work while typing in a field, use `mod`, `ctrl` or an F-key. `alt` works there too, except on
  Apple devices, where ⌥ types characters (⌥ A is ā on the Latvian layout); `shift` alone is
  ignored.
- Avoid combinations the browser or OS keeps for itself (⌘W, ⌘T, ⌘Q, Ctrl+Tab) – they never reach
  the page. On Linux some browsers switch tabs with Alt + 1…9.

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

| Member               | Description                                                            |
| -------------------- | ---------------------------------------------------------------------- |
| `register(value)`    | Name, `{ name, keys?, label? }`, or a list. Returns a release function |
| `isUsable(name)`     | Whether an owner of `name` can act now (visible, not `inert`)          |
| `unregister(name)`   | Releases this caller's registrations of `name`                         |
| `on(name, handler)`  | Calls `handler(detail)` when `name` is pressed, see the event below    |
| `isRegistered(name)` | Whether anyone has `name` registered                                   |
| `available`          | Computed list of `{ name, keys, combos, custom, label, keyLabel }` now |
| `enabled`            | Writable computed; `false` switches all hotkeys off globally           |

Rules:

- Names are unique. A standard name cannot be given other keys, and a custom name cannot be
  registered again with different keys – both log a warning and keep the first keys.
- The same name may be registered by several owners; it stays until the last one releases it.
- Two names on the same keys log a warning; both are triggered.
- In text fields only F-keys and combinations with Ctrl, ⌘ or (not on Apple) Alt work, so typing is
  not hijacked.
- Key repeats and events a component already handled (`preventDefault`) are ignored.

## `lxHotkeyActionClick`

Every registered hotkey that is pressed dispatches a `CustomEvent` on `window` and prevents the
browser's own action (Ctrl+S, F1, F3…).

```js
import { LX_HOTKEY_EVENT } from '@dativa-lv/lx-ui'; // 'lxHotkeyActionClick'

window.addEventListener(LX_HOTKEY_EVENT, (e) => {
  // keys: the combination pressed. handled: a component already acted on it
  // (listeners added before it see false)
  const { name, keys, originalEvent, handled } = e.detail;
});
```

## Components

`hotkey` takes a hotkey name, or `{ name, keys }` for a custom one.

- `LxButton` – `hotkey` registers the hotkey and clicks the button when it is pressed. The key tip is
  shown in the tooltip (inside the item for `kind="menuitem"`) and `aria-keyshortcuts` is set.
  `hotkeyDisplayOnly` shows the key tip without registering or running it, for a hotkey that is
  handled elsewhere (the shell's "View keyboard shortcuts" item shows `hotkeyList` this way).
- `LxConfirmButton` – `hotkey` the same as `LxButton`; pressing it opens the confirmation.
- Action definitions – `hotkey` field, in every component that takes them: `actionDefinitions`,
  `toolbarActionDefinitions`, `selectionActionDefinitions`, `emptyStateActionDefinitions` and
  `typingActionDefinitions` (LxToolbar, LxForm, LxModal, LxDialog, LxDataGrid, LxList, LxWidget,
  LxExpander…). The hotkey runs the action like a click, so the component emits its usual event
  (`actionClick`, `toolbarActionClick`, `selectionActionClick`…), also when the action is in a
  closed overflow or "more" menu. The key tip is shown next to the menu item or in the button's
  tooltip. `requiresConfirmation` opens the confirmation dialog first. Toggles, tag groups and
  `href` / `to` actions are not run by hotkey. `hotkeyDisplayOnly: true` only shows the key tip, the
  same as on `LxButton`.
- `LxKeyTip` – `<LxKeyTip value="save" />` renders `⌘ S` as nested `<kbd>` elements, without a `+`
  between them.
- `v-tooltip` – `{ value, hotkey }` shows the key tip on its own line under the text, without
  registering anything.

A component does nothing on its hotkey while it is disabled, busy or loading, hidden, or `inert`
(behind an open modal – the shell marks the background `inert`). When several components share a
hotkey, the first one able to act sets `detail.handled`, and the others skip it. First means first
registered, so a shell hotkey such as `globalSearch` wins over a page button that reuses it. The
first time a press finds more than one of them able to act, a warning names the hotkey.

## `LxShell`

The shell registers hotkeys for what it shows, so apps get them without code:

- `help` clicks the help button (`hasHelp`), or emits `helpClick` when the button is not shown.
- `alerts` opens the alerts menu or clicks the alerts button (`hasAlerts`).
- `megaMenu` opens the applications menu (`hasMegaMenu`).
- `accessibilitySettings` opens the accessibility settings view, as "Customize settings" does: it
  emits `settingsClick`, or opens the settings modal in `full-screen` mode (`hasThemePicker`).
- `hotkeyList` opens the hotkey list.
- `alt` `1` … `alt` `9` run the nav items in order, primary items first, then secondary ones – if
  there are four primary items, `alt` `5` is the first secondary one. An item with nested items
  opens them and focuses the first one. No nav hotkeys while `hideNavBar` is set.

When the nav is closed (small screens), a hotkey for something inside it opens the nav first; a
nested item in a collapsed nav opens the nav too. The header buttons and nav items show these as key tips and `aria-keyshortcuts`. The shell registers before the page, so it wins over a
page button with the same hotkey (see above). Nothing runs while `headerNavDisable` is set or a modal is open.

## Accessibility settings

- The shell's accessibility menu has a "Keyboard shortcuts" toggle that switches hotkeys off globally
  (`enabled`), and a "View keyboard shortcuts" item (with the `hotkeyList` key tip) that opens
  `LxHotkeyList` in a modal over the view.
- `LxAccessibilitySettings` has a "Keyboard shortcuts" block under interactions with the same switch
  and, expanded, `LxHotkeyList`. On its own route it lists only that route's hotkeys.
- `LxShell` registers `hotkeyList` (`mod` `/`), which opens the same modal.
- `LxShell` remembers the switch in `localStorage` (`<systemId>-hotkeys`).

`LxHotkeyList` lists `available` in a two-column `LxList`, with its search (`hasSearch`) that matches
the label or the keys ("⌘S", "ctrl s"). Each hotkey is shown by `label`: `LxButton` and
`LxDropDownMenu` pass their own label, the shell passes the nav item's label, standard hotkeys fall
back to the `hotkeySave`, `hotkeyHelp`… texts, anything else to its name. The shell's nav item
hotkeys (`alt` `1`…`9`) get their own `navigation` group below the rest, which stay ungrouped. Its texts (`empty`, `disabled`, `searchPlaceholder`, `search`, `clear`, `overflowMenu`, `notFound`, `navigation`, `hotkey…`) are set globally with
`setLxComponentTexts({ LxHotkeyList })`.
