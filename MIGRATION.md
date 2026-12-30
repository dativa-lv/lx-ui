# LX/UI Migration Guide

As LX/UI evolves, some features are refined, simplified, or replaced by better alternatives. This guide documents all breaking changes and recommended migration paths between releases.

Our goal is to make upgrading predictable, transparent, and worth the effort.

## 2.3.18 → 2.4

### Breaking changes

These changes are available as opt-in in 2.3.18. In 2.4 the old behaviour is removed.

#### LxAutoComplete: object-based `mode="new"`

> **Warning:** LxAutoComplete has a new implementation that works with objects instead of ids. It is
> opt-in for now via `mode="new"`; `mode="legacy"` (the default) will be deprecated and removed in a
> future release, together with `preloadedItems` and function `items`.

The `mode` prop picks the implementation:

- `legacy` (default) — the current component, unchanged.
- `new` — `v-model` holds the selected object (or an array of objects for `selectionKind="multiple"`),
  not its id.

```js
// legacy
model.value = 'mt';
// new
model.value = { id: 'mt', name: 'Dishonored' };
```

What changes in `mode="new"`:

- **`v-model` and `items` hold objects.** The selected value carries its own name, so it is shown even
  when it is not in `items`.
- **Plain strings (and numbers) work too.** A string is shown as `{ id: value, name: value }` and
  returned as the same string, so a simple string list needs no mapping. A string `v-model` value is
  matched against object `items` by id to find its name.
- **`preloadedItems` is gone.** Pass the items to show before typing through `items`.
- **`items` must be an array.** Functions are not accepted; for async search, use
  `useLxAutoCompleteSearch` (see below).
- **Predefined items or your own search, decided by `@search` (kind `default`).** Without a `@search`
  listener, `items` are filtered by the query. With one, you do the searching: `items` are shown as
  given (your results) and `search` is emitted while typing (debounced by `queryDebounce`) so you can
  load them. As in legacy, `queryMinLength` applies only when you search; predefined items are always
  listed. Before a search (no text, or shorter than `queryMinLength`) the list also shows the selected
  values first, so they can be seen and deselected when the list is reopened. Listening to `@search`
  only to log it also stops the local filtering.
- **One `customItem` template renders both the selected value and the list items.** Its slot props
  are `{ item, context, selected, searchString }`, where `context` is `'value'` or `'item'`. Legacy
  templates received the item fields spread (`#customItem="{ name }"`); in the new mode use
  `#customItem="{ item }"` and `item.name`.
- **New `kind` prop.** `default` picks a value from `items`. `search` is a search field that also
  accepts typed text (see below).
- **New `iconAttribute` prop** (default `'icon'`) shows an icon next to the item name: in the list
  with the popover item icon tokens, and in the selected value with `--color-data`, like its text. Pass
  `null` to turn it off.
- **New `valueSeparator` prop** chooses the separator between the selected names with
  `selectionKind="multiple"`: `comma` (default, `a, b`), `slash` (`a / b`), `arrow` (`a › b`),
  `dash` (`a - b`), `dot` (`a · b`) or `pipe` (`a | b`). Other values fall back to `comma`.
- While `loading` is true the list is hidden and the value cannot change: `Enter` does nothing and, in
  kind `search` with `searchTrigger="input"`, typed text is committed only once loading ends.
- **The clear button uses the `clear` icon** (legacy used `close`). **With `hasDetails`, the details
  button stays when a value is selected**, and the clear button appears to its left (legacy replaced
  the details button with the clear button). For this `--input-grid-areas` and
  `--input-grid-template-columns` get an extra `button-details` area, which other inputs leave empty.
- `idAttribute`, `nameAttribute` and all other props keep working. `hasSelectAll` is ignored with
  a `@search` listener.
- `v-model:searchString` still sets and reports the typed text: `update:searchString` is emitted on
  every change (also when the text is cleared), with or without `@search`. `search` is only for loading
  results: debounced, and skipped for queries shorter than `queryMinLength`. With a `@search` listener
  (in kind `search` only with `searchTrigger="input"`), an initial `searchString` is searched for right
  away, as legacy did with function `items`.

**Usage**

```vue
<LxAutoComplete mode="new" v-model="game" :items="games" />
```

**Async search**

```vue
<script setup>
import { useLxAutoCompleteSearch } from '@dativa-lv/lx-ui';

const { items, loading, search } = useLxAutoCompleteSearch((query) => api.searchGames(query), {
  queryMinLength: 2,
});
</script>

<template>
  <LxAutoComplete
    mode="new"
    v-model="game"
    :items="items"
    :loading="loading"
    :queryMinLength="2"
    @search="search"
  />
</template>
```

`useLxAutoCompleteSearch` loads items on each `search` event and ignores responses that arrive after a
newer request. Options: `queryMinLength`, `initialItems` (shown for shorter queries; both can be refs or
getters) and `immediate` (fetch once for an empty query; on by default when `queryMinLength` is `0` and
no `searchString` is given).

Pass `searchString` (a value or a ref, e.g. restored from the URL) to start with that text: it is shown
and searched for, and a ref follows what the user types. The helper returns it as `searchString` too.

The helper is optional: any `items` array works together with `@search`. It also returns `bindings`, an
optional shortcut for the props and listeners above, including `v-model:searchString`
(`v-bind="gameSearch.bindings"`, where `gameSearch` is the helper's return value).

**Search kind**

`kind="search"` is a search field that also accepts text that is not in `items`. It is single
selection only (`selectionKind="multiple"` is ignored), and the input gets `enterkeyhint="search"`
(override it with the new `enterKeyHint` prop).

- The value is shown as text in the input. With `customItem` or an item icon, the value is shown like
  in kind `default` until the field is focused. Typed text that is not in `items` becomes a new item
  `{ [idAttribute]: text, [nameAttribute]: text }` (a plain string when `items` are strings); text
  that matches an item's name becomes that item.
- `search` runs the search: `items` are suggestions and are always filtered locally by the typed text.
- `searchTrigger` (kind `search` only) chooses how it works:
  - `confirm` (default): typing filters the suggestions in the list, which ends with a
    `Search for "…"` row (`texts.searchFor`), styled like "Select all" (with a divider when other items
    are listed). `Enter`, picking an item or that row sets `v-model`, emits `search` (with the item's
    name when an item is picked) and closes the list. Typing does not change `v-model`, and `Enter` on
    an empty field only opens or closes the list.
  - `input`: a plain search field without a list. While typing, after `queryDebounce`, `v-model` is set
    to the text and `search` is emitted; `Enter` does both right away. Deleting the text sets `null`.
- Once a value is selected, the clear button replaces the search icon. Clearing empties the text and,
  if something was searched, emits `search` with an empty query.
- The search icon uses `--color-input-icon`, and the field has the `lx-autocomplete-search` class.

```vue
<LxAutoComplete mode="new" kind="search" v-model="query" :items="suggestions" @search="runSearch" />
```

**Builders**

`mode="new"` is not registered in the builder registry yet; `builderOptions` only applies to
`mode="legacy"`, which registers as before. Registration moves to the new implementation when legacy
is removed.

**LxValuePicker**

The `dropdown` and `dropdown-custom` variants with `hasSearch` now use `mode="new"` internally.
LxValuePicker's own API does not change: `v-model` still holds ids (passed to LxAutoComplete as
strings and matched against `items`) and `customItem` still receives the item fields spread. An id that
is missing from `items` is now shown as the id instead of an empty field.

**How to prepare**

- Keep whole objects in your model instead of reducing selections to ids.
- Don't add new usages of `preloadedItems` or function `items`.
- Update `customItem` templates to the `{ item, context }` slot props when switching to `mode="new"`.

#### Material theme: color files

The Material colors now live in `lx-ut-material-light.css`, `lx-ut-material-dark.css` and `lx-ut-material-contrast.css`. `lx-pt-material.css` no longer needs `lx-pt-carbon.css`.

Update the imports:

```js
// Before
import '@dativa-lv/lx-ui/dist/styles/lx-pt-carbon.css';
import '@dativa-lv/lx-ui/dist/styles/lx-ut-carbon-light.css';
import '@dativa-lv/lx-ui/dist/styles/lx-ut-carbon-dark.css';
import '@dativa-lv/lx-ui/dist/styles/lx-ut-carbon-contrast.css';
import '@dativa-lv/lx-ui/dist/styles/lx-pt-material.css';

// After
import '@dativa-lv/lx-ui/dist/styles/lx-pt-material.css';
import '@dativa-lv/lx-ui/dist/styles/lx-ut-material-light.css';
import '@dativa-lv/lx-ui/dist/styles/lx-ut-material-dark.css';
import '@dativa-lv/lx-ui/dist/styles/lx-ut-material-contrast.css';
```

## 2.3.18 → 2.4

### Breaking changes

#### Action click events: `(id, context)` in every component

All action click events now have the same payload: the action `id` and a `context` object. Event names
are unchanged. `context` is always an object and contains only the fields the component has:

| Field                 | Meaning                                                                        |
| --------------------- | ------------------------------------------------------------------------------ |
| `value`               | New value of a toggle or tags action, or the value of a selection action       |
| `itemId`              | Id of the row, item or message the action belongs to (for `LxRow`, the row id) |
| `selectedIds`         | Ids of the selected items (selection actions)                                  |
| `additionalParameter` | `LxDataGrid` `actionAdditionalParameter`                                       |
| `itemKey`             | `LxAppendableList` internal key of the item (only when bound with `v-model`)   |

| Component and event                                                     | Before                               | After                                   |
| ----------------------------------------------------------------------- | ------------------------------------ | --------------------------------------- |
| `LxToolbar`, `LxDropDownMenu`, toolbar-based components\* `actionClick` | `(id, value)`                        | `(id, { value })`                       |
| `LxList`, `LxTreeList` `actionClick`                                    | `(id, rowCode)`                      | `(id, { itemId })`                      |
| `LxDataGrid` `actionClick`                                              | `(id, rowCode, additionalParameter)` | `(id, { itemId, additionalParameter })` |
| `LxList`, `LxDataGrid` `selectionActionClick`                           | `(id, value, selectedIds)`           | `(id, { value, selectedIds })`          |
| `LxList`, `LxDataGrid`, `LxAppendableList` `toolbarActionClick`         | `(id, value)`                        | `(id, { value })`                       |
| `LxAppendableList` `actionClick`                                        | `(id, itemId, itemKey)`              | `(id, { itemId, itemKey })`             |
| `LxRow` `actionClick`                                                   | `(rowId, id, value)`                 | `(id, { itemId: rowId, value })`        |
| `LxDataBlock`, `LxInfoBox` `actionClick`                                | `(id, blockId)`                      | `(id, { itemId })`                      |
| `LxChat` `messageActionClick`                                           | `({ id, messageId })`                | `(id, { itemId })`                      |
| `LxChat` `typingActionClick`                                            | `({ id })`                           | `(id, {})`                              |
| Other components\*\* and `emptyStateActionClick`                        | `(id)`                               | `(id, {})`                              |

\* `LxCamera`, `LxDrawPad`, `LxMap`, `LxQrScanner`, `LxMarkdownTextArea`, `LxFileViewer`.

\*\* `LxForm`, `LxSection`, `LxModal`, `LxModalForm`, `LxDialog`, `LxExpander`, `LxWidget`, `LxEmptyState`,
`LxErrorPage`, `LxViewLayout`.

Handlers that only use the `id` keep working. Update handlers that read the other arguments:

```js
// before
function onRowAction(id, rowCode) { open(rowCode); }
function onRowAction(rowId, id, value) { ... } // LxRow
// after
function onRowAction(id, { itemId }) { open(itemId); }
function onRowAction(id, { itemId, value }) { ... } // LxRow
```

Toggles and tags inside the `⋮` menus of `LxWidget`, `LxExpander`, `LxSection`, `LxRow`, `LxDataBlock`, `LxInfoBox` and `LxEmptyState`, and tags in the `⋮` menu of the `LxForm` header, now also pass their `value` in `context`; before, it was dropped.

#### Renamed props and values

| Component        | Before                | After                    |
| ---------------- | --------------------- | ------------------------ |
| `LxMap`          | `showSearch`          | `hasSearch`              |
| `LxFileViewer`   | `zoomLevel`           | `zoom`                   |
| `LxDataGrid`     | column `type: 'icon'` | column `type: 'badge'`   |
| `LxDropDownMenu` | `groupDefinitions`    | `actionGroupDefinitions` |
| `LxHotkeyList`   | `names`               | `ids`                    |

#### LxDropDownMenu

**`groupDefinitions` removed**

`actionGroupDefinitions` takes the same groups (`id`, `name`, `kind`), so renaming the prop is enough:

```vue
<!-- Before -->
<LxDropDownMenu :actionDefinitions="actions" :groupDefinitions="groups" />
<!-- After -->
<LxDropDownMenu :actionDefinitions="actions" :actionGroupDefinitions="groups" />
```

`groupDefinitions` only gave the groups titles and kinds. `actionGroupDefinitions` also sets their
order: actions are shown in the order of their groups, and actions without a defined group go last.
The mega menu of `LxShell` follows the same order; its `megaMenuGroupDefinitions` prop is unchanged.

#### Nested actions: `nestedGroupId` removed

Groups are defined only in `actionGroupDefinitions` (and `toolbarActionGroupDefinitions`,
`selectionActionGroupDefinitions` and the other matching props). An action with `nestedGroupId` is now a
regular action. Move it to the group definitions, with `nested: true` and the group id as `id`:

**Before:**

```js
const actionDefinitions = [
  { id: 'save', name: 'Save', icon: 'save', groupId: 'main' },
  { id: 'shareMenu', name: 'Share', icon: 'share', groupId: 'main', nestedGroupId: 'share' },
  { id: 'shareLink', name: 'Copy link', icon: 'link', groupId: 'share' },
];
```

**After:**

```js
const actionDefinitions = [
  { id: 'save', name: 'Save', icon: 'save', groupId: 'main' },
  { id: 'shareLink', name: 'Copy link', icon: 'link', groupId: 'share' },
];
const actionGroupDefinitions = [
  { id: 'main' },
  { id: 'share', groupId: 'main', nested: true, name: 'Share', icon: 'share' },
];
```

- The menu button gets the id of the group, so its DOM id can change (`…-action-share` instead of
  `…-action-shareMenu`).
- The button takes the place of the first action of its group. Before 2.4, nested groups went after the
  other actions of the parent group.
- Actions without a defined group go last.
- A nested group without actions is not shown.

#### Action groups must be defined

`groupId` groups actions only when `actionGroupDefinitions` has a group with this id. Before, any
`groupId` split the actions of `LxToolbar` and dropdown menus into groups. Now actions with an undefined
group are shown together with the actions that have no group.

**Before:**

```vue
<LxToolbar :actionDefinitions="actions" />
```

**After:**

```vue
<LxToolbar
  :actionDefinitions="actions"
  :actionGroupDefinitions="[{ id: 'edit' }, { id: 'share' }]"
/>
```

The mega menu of `LxShell` works the same way: `group` of its items needs a definition in
`megaMenuGroupDefinitions`.

#### Hotkeys

**`name` is now `id`**

Hotkeys are identified by `id`, like actions. The ids themselves (`save`, `help`…) are the same.

```vue
<!-- Before -->
<LxButton label="Archive" :hotkey="{ name: 'archive', keys: ['alt', 'a'] }" />
<!-- After -->
<LxButton label="Archive" :hotkey="{ id: 'archive', keys: ['alt', 'a'] }" />
```

```js
// Before
register({ name: 'archive', keys: ['alt', 'a'], label: 'Archive' });
on('archive', ({ name }) => {});
available.value.map((hotkey) => hotkey.name);
// After
register({ id: 'archive', keys: ['alt', 'a'], label: 'Archive' });
on('archive', ({ id }) => {});
available.value.map((hotkey) => hotkey.id);
```

| Where                                            | Before                | After               |
| ------------------------------------------------ | --------------------- | ------------------- |
| `hotkey` prop and `hotkey` of action definitions | `name`                | `id`                |
| `useLxHotkeys()`: `register`, `on`, `available`  | `name`                | `id`                |
| `hotkeyToggle` event                             | `name`                | `hotkeyId`          |
| `lxHotkeyUtils`                                  | `getNavHotkeyName(1)` | `getNavHotkeyId(1)` |

In the `hotkeyToggle` event, `id` is still the id of the action or toggle.

#### LxList, LxDataGrid and LxAppendableList: DOM ids

Element ids now start with the id of their list or grid, so several of them on one page no longer
have duplicate ids. Only selectors that use these ids are affected (tests, `getElementById`, CSS).
Events, slots and models still use the plain item, row and action ids.

| `LxList`                  | Before                          | After                                          |
| ------------------------- | ------------------------------- | ---------------------------------------------- |
| Item                      | `{itemId}`                      | `{listId}-item-{itemId}`                       |
| Item action, menu         | `{itemId}-action-{actionId}`, … | `{listId}-item-{itemId}-action-{actionId}`, …  |
| Drag handle               | `handleId-{itemId}`             | `{listId}-handle-{itemId}`                     |
| Draggable list            | `draggable-list-{listId}`       | `{listId}-draggable-list`                      |
| Draggable list in a group | `draggable-list-{listId}`       | `{listId}-{groupId}-draggable-list`            |
| Group expander            | `{groupId}`                     | `{listId}-{groupId}-group`                     |
| Group select button       | `selectGroup`                   | `{listId}-{groupId}-group-action-select-group` |
| Selection action          | `{actionId}`                    | `{listId}-selection-action-{actionId}`         |

| `LxDataGrid`                      | Before                               | After                                           |
| --------------------------------- | ------------------------------------ | ----------------------------------------------- |
| Row                               | `row-{rowId}`                        | `{gridId}-row-{rowId}`                          |
| Selection action                  | `{actionId}`                         | `{gridId}-selection-action-{actionId}`          |
| Header badge                      | `{badgeId}`                          | `{gridId}-badge-{badgeId}`                      |
| Row selection, narrow view        | `select-{gridId}-{rowId}`            | `select-{gridId}-{rowId}-responsive`            |
| Person column action, narrow view | `{gridId}-{rowId}-action-{actionId}` | `{gridId}-{rowId}-action-{actionId}-responsive` |

`LxAppendableList` changed the same way, as the narrow view of `LxDataGrid` uses it: the data block of
an item is `{listId}-item-{itemId}` (was `{itemId}`), and the remove button is
`{listId}-item-{itemId}-remove-button` (was `{itemId}-remove-button`).

#### Other components: DOM ids

The ids of actions, items and other inner elements also start with the id of their component now.
Actions in a menu start with the id of the menu, for example `{id}-actions-menu-action-{actionId}`.
Events, slots and models still use the plain ids.

| Component                                                          | Element                   | Before                          | After                                        |
| ------------------------------------------------------------------ | ------------------------- | ------------------------------- | -------------------------------------------- |
| `LxDropDownMenu`                                                   | Action, toggle            | `{actionId}`                    | `{menuId}-action-{actionId}`                 |
|                                                                    | Main button               | `{actionId}`                    | `{menuId}-main-button`                       |
|                                                                    | Group title               | `{groupId}-group`               | `{menuId}-{groupId}-group`                   |
|                                                                    | Group with `kind: 'tags'` | `{groupId}`                     | `{menuId}-{groupId}`                         |
| `LxDataBlock`, `LxExpander`, `LxInfoBox`, `LxAppendableList` items | Single action             | `{actionId}`                    | `{id}-action-{actionId}`                     |
| `LxEmptyState`, `LxViewLayout`                                     | Action                    | `{actionId}`                    | `{id}-action-{actionId}`                     |
| `LxSection`                                                        | Single action             | `{actionId}`                    | `{formId}-{sectionId}-action-{actionId}`     |
| `LxTabControl` (`LxForm` with tabs)                                | Single section action     | `{actionId}`                    | `{id}-tab-{tabId}-action-{actionId}`         |
|                                                                    | The same, narrow view     | `{actionId}`                    | `{id}-dropdown-action-{actionId}`            |
| `LxMasterDetail`                                                   | Item                      | `{itemId}`                      | `{id}-item-{itemId}`                         |
| `LxFileUploader`                                                   | File                      | `{fileId}`                      | `{id}-file-{fileId}`                         |
|                                                                    | File buttons              | `{fileId}-info-button`, …       | `{id}-file-{fileId}-info-button`, …          |
| `LxValuePicker`, `rotator` variants                                | Menu item                 | `{itemId}-item-button`          | `{id}-item-{itemId}-button`                  |
|                                                                    | Previous, next item       | `{id}-item-{itemId}`            | `{id}-item-{itemId}-previous`, `…-next`      |
| `LxMarkdownTextArea`                                               | Loader                    | `test-id-loader`                | `{id}-loader`                                |
|                                                                    | Text with `readOnly`      | `{id}`                          | `{id}-display`                               |
| `LxIcon`                                                           | Gradients                 | `gradient`, `gradient-vertical` | `{id}-gradient`, `{id}-gradient-vertical`    |
| `LxShell`                                                          | Theme menu item           | `theme-item-{theme}`            | `lx-shell-theme-menu-theme-item-{theme}`     |
|                                                                    | Language menu item        | `{languageId}`                  | `lx-shell-language-menu-action-{languageId}` |
|                                                                    | Alert in the header menu  | `{alertId}`                     | `lx-shell-alert-menu-{alertId}`              |
| `LxShell`, digives modes                                           | Alert on the page         | `{alertId}`                     | `lx-shell-alert-{alertId}`                   |
| `LxShell`, latvijalv mode                                          | Alert close button        | `{alertId}-close`               | `lx-shell-alert-{alertId}-close`             |
| `LxShell`, digives-lite mode                                       | Nav bar button            | `lx-shell-{name}-button`        | `lx-shell-nav-{name}-button`                 |
|                                                                    | Alert in the nav bar menu | `{alertId}`                     | `lx-shell-nav-alert-menu-{alertId}`          |

If `LxSpotlight` items point to one of these elements, update their `elementId`.

#### LxAppendableList

**`hideRemoveAttribute` removed**

Use `removeVisibleByAttribute` instead. Its meaning is inverted: the remove action is hidden for items
where the attribute is `false`:

```vue
<!-- Before: item.hideRemove = true hides the remove action -->
<LxAppendableList v-model="items" hideRemoveAttribute="hideRemove" />
<!-- After: item.canRemove = false hides the remove action -->
<LxAppendableList v-model="items" removeVisibleByAttribute="canRemove" />
```

With `expandable`, `hideRemoveAttribute` only turned off removing with the `Delete` key;
`removeVisibleByAttribute` also hides the remove action.

Items whose remove action is hidden by `removeVisibleByAttribute` or disabled by
`removeEnableByAttribute` can no longer be removed with the `Delete` key.

**Unset remove attributes count as `true`**

`removeVisibleByAttribute` and `removeEnableByAttribute` now block removing only when the item value is
`false`. Before, any falsy value did, so newly added items (their attributes are `null`) could not be
removed. If you relied on a missing value, set it to `false`.

#### LxFlag, LxStateDisplay

The root element with `id` and `data-component` is now always rendered. Without a value,
`LxEmptyValue` is inside it (id `{id}-empty-value`) instead of replacing it.

#### LxSteps

Steps are matched by `idAttribute` everywhere. Items no longer need a `code` attribute.

#### LxTextInput maxlength in decimal mask

For `mask="decimal"`, `maxlength` now limits the total number of digits instead of the formatted
input's character count. Fractional digits count toward the limit; the sign, decimal separator and
thousands separators do not.

For example, with `maxlength="5"` and `scale="2"`, both `100.25` and `12300` are allowed: each
contains five digits, regardless of how the value is formatted for display.

#### LxTabControl, LxForm

**Token renames**

- `--color-form-header-info-icon` → `--color-form-header-icon-info`

**Token removals**

- `--tab-border` (`--border-width-4` `solid` `transparent`; use `--form-tab-border-width` and `--color-form-tab-border` instead)
- `--padding-tab-body` (`--space-1000` `--space-2000`)
- `--color-tab-selected` (`transparent`)
- `--color-tab-selected-background` (`transparent`; use `--color-form-tab-background-selected` instead)
- `--color-tab-selected-foreground` (`--color-data`; use `--color-form-tab-text-selected` and `--color-form-tab-icon-selected` instead)
- `--padding-form` (`--space-3000` `--space-2000`)

#### Styles

**`lx-tabs.css` removed**

`LxTabControl` is meant to be used with `LxForm`, so its styles are now in `lx-forms-grid.css`. Remove
the `lx-tabs.css` import. If you use `LxTabControl` without `LxForm`, you need to import
`lx-forms-grid.css`:

```js
// Before
import '@dativa-lv/lx-ui/dist/styles/lx-tabs.css';
// After
import '@dativa-lv/lx-ui/dist/styles/lx-forms-grid.css';
```

**`lx-form-region` styles removed**

The class has not been used by LX/UI components. If your portal still uses it, use `LxForm` or
`LxSection` instead, or keep the styles in the portal.

**`*-light` status color tokens removed**

Use the `*-subtle` tokens:

| Before                                                                 | After                |
| ---------------------------------------------------------------------- | -------------------- |
| `--color-{green, red, orange, purple, blue, teal, yellow, grey}-light` | `--color-{…}-subtle` |

### Other changes

- `LxSearchView` accepts `actionGroupDefinitions`.
- `LxChat` messages with a form accept `actionGroupDefinitions` next to `actionDefinitions`.

## 2.3.17 → 2.3.18

### Breaking changes

#### Hotkeys

**`hotkeyDisplayOnly` removed**

The `hotkeyDisplayOnly` prop of `LxButton` and `LxConfirmButton`, and the `hotkeyDisplayOnly` field
of action definitions, are gone. Put `displayOnly: true` in `hotkey` instead:

```vue
<!-- Before -->
<LxButton label="Help" hotkey="help" hotkeyDisplayOnly />
<!-- After -->
<LxButton label="Help" :hotkey="{ name: 'help', displayOnly: true }" />
```

```js
// Before
{ id: 'archive', name: 'Archive', hotkey: { name: 'archive', keys: ['alt', 'a'] }, hotkeyDisplayOnly: true }
// After
{ id: 'archive', name: 'Archive', hotkey: { name: 'archive', keys: ['alt', 'a'], displayOnly: true } }
```

**`lxHotkeyActionClick` window event and `LX_HOTKEY_EVENT` removed**

Hotkeys no longer dispatch an event on `window`. Listen to a hotkey with `useLxHotkeys().on`, which
gets the same `detail`:

```js
// Before
window.addEventListener(LX_HOTKEY_EVENT, (e) => {
  if (e.detail.name === 'save') saveForm();
});
// After
useLxHotkeys().on('save', () => saveForm());
```

**`lxHotkeyUtils.isNavHotkey` removed**

It is no longer used. To recognise the shell's nav item hotkeys, compare the name with
`lxHotkeyUtils.getNavHotkeyName(1)` … `getNavHotkeyName(9)` (`navItem1` … `navItem9`).

**LxHotkeyList: no navigation group**

Nav item hotkeys are listed together with the rest, so the `navigation` text is no longer used and
can be removed from `setLxComponentTexts({ LxHotkeyList })`.

## 2.3.16 → 2.3.17

### Breaking changes

#### LxPersonDisplay

LxPersonDisplay's styles have moved into their own file -
`lx-person-displays.css`. If you import style files one by one instead of a bundle, add it:

```js
import '@dativa-lv/lx-ui/dist/styles/lx-person-displays.css';
```

#### LxForm

**Token renames**

- `--form-section-padding` → `--form-section-padding-l`
- `--form-header-footer-divider-display` → `--form-header-divider-display` and
  `--form-footer-divider-display`
- `--form-footer-button-min-width` → `--form-footer-button-primary-min-width`,
  `--form-footer-button-secondary-min-width` and `--form-footer-button-tertiary-min-width`

**Token removals**

- `--padding-form-negative` (`calc(var(--space-2000) * -1)`)
- `--gap-form` (`--space-2000`)
- `--gap-form-small-side`  (`--space-1000`)
- `--gap-form-small` (`--space-2000` `--space-1000` `--space-1000`)

**Markup change**

The header, body and footer are now wrapped in `.lx-form-grid-content`. Selectors using
`.lx-form-grid >` to reach them no longer match:

```css
/* Before */
.lx-form-grid > .lx-main { … }

/* After */
.lx-form-grid-content > .lx-main { … }
```

#### LxModal

**Token removals**

These tokens weren't used anywhere:
- `--modal-margin-top` (`--space-3000`)
- `--modal-margin-bottom` (`--space-3000`)
- `--modal-margin-right` (`--space-3000`)
- `--modal-margin-left` (`--space-3000`)

## 2.3.15 → 2.3.16

### Breaking changes

#### Icon and text alignment

Icons and elements are now automatically vertically aligned with the first line of the text next to them in the following components:
- `LxBadge`
- `LxStateDisplay`
- `LxInfoBox`
- `LxNotification`
- `LxFlag`
- `LxPersonDisplay`
- `LxToggle`
- `LxRadioButton` and `LxCheckbox`, including their use in `LxValuePicker` and `LxAutocomplete`
- `LxSteps`
- `LxLoader` (size `s` with a label)

The paddings previously used to achieve this alignment are no longer needed and thus the following tokens have been removed:
- `--selecting-block-text-padding`
- `--toggle-text-padding`
- `--notification-content-padding`
- `--info-box-content-padding`

#### LxLoader

**Token renames**

- `--loader-width-s`, `--loader-height-s` → `--loader-size-s`
- `--loader-width-l`, `--loader-height-l` → `--loader-size-l`

**Token removals**

The state icon (success or error) is now centered in a box the size of the loader, so its margins are no longer needed:
- `--loader-state-indicator-margin-l`
- `--loader-state-indicator-margin-s`

#### LxFlag

LxFlag's styles have moved into their own file, `lx-flags.css`. If you import style files one by one
instead of a bundle, add it:

```js
import '@dativa-lv/lx-ui/dist/styles/lx-flags.css';
```

## 2.3.13 → 2.3.14

### Breaking changes

#### Popovers

The `--popover-item-icon-size-s` token has been renamed to `--popover-item-icon-size`, which is now used in both touch and non-touch modes. The `--popover-item-icon-size-l` (`--icon-size-m`) token is no longer used.

## 2.3.12 → 2.3.13

### Breaking changes

#### LxToolbar, LxDataGrid, LxFileViewer

**Class renames**

Update custom CSS selectors that use the renamed classes:

- `lx-grid-sticky` → `lx-grid-has-sticky-header`
- `lx-grid-sticky-toolbar` → `lx-grid-has-sticky-toolbar`
- `lx-toolbar-sticky` → `lx-component-toolbar-sticky`

The `lx-sticky-toolbar-list-wrapper` and `lx-file-viewer-toolbar` classes have been removed.
Remove or replace selectors that depend on them.

#### Scroll shadows

Scroll shadows (the fade under sticky headers, toolbars and footers, and at the edges of scrollable
areas) now come from one shared file, `lx-shadows.css`. If you import style files one by one instead
of a bundle, import it right after the theme files:

```js
import '@dativa-lv/lx-ui/dist/styles/lx-shadows.css';
```

To add a shadow to your own element, give it `lx-shadow-top`, `lx-shadow-bottom`, `lx-shadow-left` or
`lx-shadow-right` (the edge it is drawn beyond), plus `lx-shadow-inset` to draw it inside that edge.
Top and left shadows use `::before`, bottom and right use `::after`. Optional per-host tokens:

| Token                        | Default | Purpose                              |
|------------------------------|---------|--------------------------------------|
| `--lx-shadow-{edge}-opacity` | `1`     | Fade in/out, e.g. by scroll distance |
| `--lx-shadow-{edge}-size`    | `3rem`  | Shadow height (or width)             |
| `--lx-shadow-{edge}-offset`  | edge    | Moves the shadow away from the edge  |

The fade color follows the surface the shadow sits on: `--color-background` outside regions,
`--color-region` inside `.lx-region` and `.lx-region-component`, and
`--color-region-2` in a region component nested in a region. Set `--lx-shadow-color` on an element to
override it for everything inside.

**Visual changes**

Shadows inside regions now fade to the region color instead of the page background, so they no longer
show as a grey band on a white surface:

- LxModal and LxModalForm header and footer shadows.
- LxForm, LxDataGrid, LxToolbar, LxTabControl, LxWizard and LxChat shadows when the component is inside
  a region, LxCard or modal.
- LxDatePicker mobile sheet shadows (the sheet is a region component).

Shadows outside regions are unchanged.

**Token removals**

These internal tokens were replaced by `--lx-shadow-{edge}-opacity`: `--toolbar-top-shadow-opacity`,
`--lx-chat-top-shadow-opacity`, `--lx-chat-footer-shadow-opacity`, `--info-wrapper-top-shadow-opacity`,
`--info-wrapper-bottom-shadow-opacity`, `--date-picker-wrapper-top-shadow-opacity`,
`--date-picker-wrapper-bottom-shadow-opacity`.

## 2.3.11 → 2.3.12

### Other changes

#### Recovery after lost network

Before, if a page or lazy component failed to load (for example, while offline), the app kept failing
to load it even after the connection came back, until the page was reloaded. LX/UI now recovers from
this:

- While offline, the navigation is cancelled and the user stays on the current page with an error
  notification. After the connection returns, the next click works again.
- If loading failed on an unstable network, the user also stays on the current page with an error
  notification. The next navigation then opens the target page with a full browser page load
  instead of in-app routing, since the browser keeps failed modules cached until a new page load.
  As with any page load, state kept only in memory (e.g. stores) is lost.

**What to do**

Install `createLx` **after** the router, so it can find it:

```js
myApp.use(router);
myApp.use(createLx, { ... });
```

If `createLx` is installed first, it logs a warning and the recovery is not active.

Errors are shown as LxShell notifications, alongside the ones in your notify store. Latvian texts are
built in; for other languages, pass them through `texts` (or `setLxComponentTexts` on locale change):

```js
texts: {
  LxDynamicImport: {
    offline: 'No internet connection. Check your connection and try again.',
    loadFailed: 'Failed to load page content. Please try again.',
  },
},
```

Routes added later with `router.addRoute` are not covered.

## 2.3.9 → 2.3.10

### Breaking changes

#### Links

**Token renames**

The `--text-decoration-link` (previous value: `underline`) token has been split into four tokens to support two types of links:

- Inline links use `--link-inline-text-decoration` and `--link-inline-text-decoration-hover`. They appear within or between text elements, such as in LxMarkdownTextArea or LxRichTextDisplay.
- Standalone links use `--link-standalone-text-decoration` and `--link-standalone-text-decoration-hover`. They appear independently, where their placement and styling make them recognizable as links, such as in breadcrumbs or a site map.

#### LxDataGrid

Columns with `type: 'icon'` now render LxBadge instead of LxIcon. The data format does not
change: a string renders a badge with only an icon, and `{ icon, iconSet, label, title, category }`
renders a badge with an icon, text, or both.

**Class changes**

If you override the icon column styles or target it in tests, update the selectors.

| Removed                                     | Use instead                                    |
|---------------------------------------------|------------------------------------------------|
| `svg.lx-grid-column-icon`                   | `.lx-grid-column-icon .lx-badge-icon`          |
| `.lx-grid-icon-text`                        | `.lx-grid-column-icon .lx-badge-text`          |
| `.lx-grid-icon-wrapper.only-icon`           | `.lx-grid-icon-wrapper .lx-badge-icon-only`    |
| `.lx-grid-icon-wrapper.lx-icon-has-tooltip` | none (the tooltip is handled by LxInfoWrapper) |

## 2.3.8 → 2.3.9

### Breaking changes

#### LxFileUploader

The drag-and-drop area (`draggable`) is now an LxButton (kind `tertiary`, dashed border) instead of a
custom `<div role="button">`. It uses the tertiary button tokens and states (hover, focus, active,
disabled). The component API does not change.

**Class changes**

If you override the upload button styles or target it in tests, update the selectors. In both default and
`draggable` modes, the upload button is now wrapped in `.lx-draggable-drop-zone`.

| Removed                                                   | Use instead                                                      |
|-----------------------------------------------------------|------------------------------------------------------------------|
| `.lx-draggable-upload-wrapper`                            | `.lx-draggable-upload-button`                                    |
| `.lx-draggable-upload-wrapper > p`                        | `.lx-draggable-upload-button .lx-button-label`                   |
| `.lx-draggable-upload-wrapper > svg`                      | `.lx-draggable-upload-button .lx-button-icon`                    |
| `.lx-draggable-upload-wrapper > svg.lx-invalidation-icon` | `.lx-draggable-upload-button .lx-button-icon` (icon `invalid`)   |
| `.lx-draggable-upload-wrapper > .lx-loader-wrapper`       | `.lx-draggable-upload-button .lx-loader-container`               |
| `.lx-draggable-upload-wrapper.lx-dragging`                | `.lx-draggable-upload-button.lx-dragging`                        |
| `.lx-draggable-upload-wrapper.lx-disabled`                | `.lx-draggable-upload-button.lx-disabled`                        |
| `.lx-draggable-upload-wrapper.lx-invalid`                 | `.lx-file-upload-wrapper.lx-invalid .lx-draggable-upload-button` |
| `.lx-draggable-wrapper > .lx-button:first-child`          | `.lx-draggable-wrapper > .lx-draggable-drop-zone > .lx-button`   |

#### LxTabControl

**`level` prop removed**

The `level` prop has been removed. It only added corresponding CSS classes to the component ('lx-sticky', 'lx-sticky-2'), without providing meaningful built-in styling or behavior.

If you were passing `level` to `LxTabControl`, remove the prop. If your custom styles or selectors relied on the classes generated by it, update them accordingly.

#### LxTextInput: no `mask="currency"` with `kind="search"`

`kind="search"` now renders the LxAutoComplete search field (`mode="new"`, `kind="search"`,
`searchTrigger="input"`), so all search fields share one component. All masks except `currency`
keep working as before: the field shows the masked text and `v-model` gets the unmasked value.

`mask="currency"` is no longer supported with `kind="search"`. It is ignored (the field accepts any
text) and a warning is logged in development environments. Use `kind="default"` for amount fields, or
another mask (e.g. `decimal`) if the field must stay a search field.

**Before:**

```vue
<LxTextInput v-model="amount" kind="search" mask="currency" />
```

**After:**

```vue
<LxTextInput v-model="amount" kind="default" mask="currency" />
<!-- or, as a search field -->
<LxTextInput v-model="amount" kind="search" mask="decimal" />
```

### Other changes

#### Router guard must return `lxFlowUtils.beforeEach`

Since 2.3, `lxFlowUtils.beforeEach` returns the redirect (`notAuthorized`, `forbidden`, `error`)
instead of calling `next`. If your guard only awaits it, the redirect is lost and protected routes
open for users without a session or scope. Return the result:

**Before:**

```js
router.beforeEach(async (to, from) => {
  await lxFlowUtils.beforeEach(to, from, appStore, authStore, routeCheckCallback);
});
```

**After:**

```js
router.beforeEach(async (to, from) => {
  return lxFlowUtils.beforeEach(to, from, appStore, authStore, routeCheckCallback);
});
```

The redirects now also keep the current route params, so they work when the error routes are nested
under a parent with a required param (e.g. `/:lang`). Workarounds that add those params to the
returned redirect can be removed.

## 2.3.7 → 2.3.8

### Breaking changes

#### LxFileUploader

Uploaded file items now reuse the LxListItem structure and the LxList tokens (layout, text, icons,
action buttons, hover and disabled colors) instead of their own styles. Both modes (default and compact)
share one template.

**Class changes**

If you override the file item styles, update the selectors:

| Removed                                     | Use instead                                                   |
|---------------------------------------------|---------------------------------------------------------------|
| `.compact-wrapper`                          | `.lx-file-upload-wrapper.compact .lx-file-wrapper`            |
| `.lx-file-name-main-data-wrapper`           | `.lx-file-main-part > .lx-list-item > header`                 |
| `.lx-file-name`                             | `.lx-file-name-wrapper > .lx-primary`                         |
| `.lx-file-main-additional-info`             | `.lx-file-main-part > .lx-list-item > header > .lx-secondary` |
| `.lx-download-icon`                         | `.lx-file-main-part .lx-list-icon-wrapper`                    |
| `.lx-upload-buttons`                        | `.lx-file-main-part > .lx-list-item-actions`                  |
| `.lx-file-indicators .lx-invalidation-icon` | `.lx-file-main-part .lx-invalidation-icon-wrapper`            |

## 2.3.6 → 2.3.7

### Breaking changes

#### LxNumberInput

**Token renames**

- `--input-divider-height` → `--input-stepper-divider-height`
- `--input-divider-border` → `--input-stepper-divider-border`
- `--number-input-track-max-width` → `--input-slider-max-width`
- `--number-input-track-min-width` → `--input-slider-min-width`

## 2.3.5 → 2.3.6

### New state color tokens

New `-subtle` tokens have been added (e.g. `--color-blue-subtle`), matching the same values as their `-light` counterparts (e.g. `--color-blue-light`). It is heavily advised to use the `-subtle` tokens instead of `-light`, as the `-light` tokens will eventually be deprecated.

### Breaking changes

#### LxNotification & more

**Token renames**

- `--notification-size` → `--notification-width`
- `--notification-border` → `--notification-border-width`

**Token removals**

The `--region-border-transparent` token has been removed. It's previous default value was
`2px solid transparent` and it became visible using `--color-chrome` only when transparency was disabled.
It was used by floating elements such as dropdowns and notifications to improve contrast and
visibility in no-transparency mode.

The token is no longer needed because the new component-specific border tokens handle these states
directly. Remove any overrides or usages of this token.

## 2.3.2 → 2.3.3

### Breaking changes

#### LxStateDisplay

LxStateDisplay is now built on LxBadge's structure and tokens: it is a pill with a tinted
background, its layout tokens (`--state-display-*`) default to the matching `--badge-*` values, and
the status shapes are drawn as icons instead of CSS shapes.

Its styles also moved out of `lx-forms.css` into their own `lx-state-displays.css`. Bundles pick
this up automatically; portals that import individual stylesheets instead of a bundle have to add
`lx-state-displays.css` next to `lx-forms.css`.

- The `.lx-state-indicator` element is gone. Circle and diamond shapes now render as
  `status-circle-filled` / `status-circle-outline` / `status-diamond-filled` /
  `status-diamond-outline` icons, so style `svg.lx-state-icon` instead.
- `.lx-state` no longer carries `lx-aligned-row` / `lx-aligned-row-*` classes — it is its own grid.
- The label is now `<div class="lx-state-text">` instead of `<p class="lx-primary">`. Style
  `.lx-state-text` instead of `.lx-state > .lx-primary`. It deliberately does not carry `lx-data`
  (unlike LxBadge's `lx-data lx-badge-text`): containers such as info wrapper panels, tooltips,
  modal regions and form rows restyle `.lx-data`, which would override the pill's own label colour,
  size and weight.
- `teal` and `teal-full` were added as `displayType` values.
- A dictionary entry without a `displayName` now renders as a round icon-only pill (matching an
  icon-only LxBadge) instead of an empty-looking one with a stray label element.
- LxValuePicker and LxAutoComplete no longer nudge a state display placed in their
  item slots: the `margin-left` on `.lx-state-icon` and the vertical padding override on `.lx-state`
  were compensating for the old flex layout and made the pill lopsided. If a portal relied on that
  offset, drop it — the icon is a centered grid cell now.

Per-state colors moved to `--color-state-<state>-foreground` and `--color-state-<state>-background`.
To give every status one look (for example an always-white background), set the component-level
`--color-state-display-background`, `--color-state-display-text` or `--color-state-display-icon`
instead of redefining the base semantic colors. See
[LxStateDisplay tokens](docs/tokens/StateDisplayTokens.md).

**Token removals**

- `--color-state-new`, `--color-state-edited`, `--color-state-finished`, `--color-state-deleted`
  (use the semantic `--color-new`, `--color-edited`, `--color-finished`, `--color-deleted`, or the
  new `--color-state-*-foreground` tokens)
- `--color-state-new-20`, `--color-state-edited-20`, `--color-state-deleted-20`,
  `--color-state-finished-20` (use `--color-blue-20`, `--color-orange-20`, `--color-label-20`,
  `--color-green-20`)

**Base color changes**

Every base color gained a `-light` variant for component backgrounds
(`--color-green-light`, `--color-red-light`, `--color-blue-light`, …), and `--color-red`,
`--color-orange`, `--color-blue`, `--color-teal`, `--color-green` (dark), `--color-purple` (dark),
`--color-yellow` (dark) and `--color-grey` (dark) were adjusted. See
[Base tokens](docs/tokens/BaseTokens.md).

#### LxBadge

`.lx-badge` no longer carries the `lx-aligned-row` class — it defines its own grid, and
`lx-aligned-row` only competed with it. Nothing else changes visually.

The badge label is also now excluded from the `.lx .lx-form .lx-row .lx-data` rules, which
previously forced `min-height: 2.5rem` and a top padding onto it and stretched the pill from 24px to
48px inside any form row.

#### LxButton

**`title` now renders an LX tooltip instead of the native browser one**

`LxButton` no longer sets a `title` attribute on its `<button>` / `<a>` element. The `title` prop is
rendered by the new [`v-tooltip` directive](docs/Directives.md), which produces the same panel as
`LxTooltip` — the prop itself is unchanged, and so is the button's HTML structure.

This affects code that reached for the rendered attribute rather than the prop. Active triggers
carry the text in `data-lx-tooltip`, so selectors and assertions migrate one-to-one:

| Old                                     | New                                              |
| --------------------------------------- | ------------------------------------------------ |
| `.lx-button[title="Notīrīt"]`           | `.lx-button[data-lx-tooltip="Notīrīt"]`          |
| `button.attributes('title')`            | `button.attributes('data-lx-tooltip')`           |
| `buttonElement.getAttribute('title')`   | `buttonElement.getAttribute('data-lx-tooltip')`  |

Two behavioural notes:

- The tooltip opens after 300 ms of pointer dwell and is suppressed on touch devices, matching
  `LxTooltip`. The native `title` had browser-dependent timing and always appeared.
- `Escape` now dismisses it (WCAG 1.4.13), which the native `title` never supported.

#### LxNumberInput

`modelValue` no longer coerces an unspecified value to `0` — `null`, `undefined` and a cleared input stay `null`, since an unspecified value is semantically different from zero. If you relied on the old coercion to guarantee a number, the value can now be `null`.

`min` and `max` are now enforced on mount too, so a value handed in out of range is clamped and emitted during mount instead of being displayed as-is. Watch out if your form marks itself dirty on every `update:modelValue` — an out-of-range initial value will now mark it dirty on load. A `min` above `max` settles at `max` instead of oscillating between the bounds.

Nil `min`, `max`, `step` and `stepMultiplier` now fall back to their defaults (`0`, `9999`, `1`, `5`) instead of becoming `0` — previously `max: null` clamped every value to `0`. Note that `min: null` still means `0`, not "no lower bound".

New `texts.emptyValue` key (default `'Nav norādīts'`), shown in `readOnly` mode when no value is specified. Editable variants render blank.

## 2.3 → 2.3.1

### Breaking changes

#### LxToolbar, LxShell

**Token removals**

- `--nav-header-divider-margin` (use `--nav-header-divider-height` to control the divider's height instead)
- `--toolbar-gap-bottom` (the token has been split into `--list-toolbar-gap-bottom`, `--data-grid-toolbar-gap-bottom`, `--appendable-list-toolbar-gap-bottom` and `--value-picker-toolbar-gap-bottom`, scoped to each toolbar variant)

## 2.2.15 → 2.3

### Breaking changes

#### Migrating from next() to return-based guards

`beforeEach`/`afterEach` no longer accept or call a `next` callback. Instead, the guard functions must return a value, and vue router's `beforeEach` resolves navigation based on that return value.

- Remove the `next` parameter from all custom guards and callbacks.
- Replace every `next(...)` call with an equivalent `return` statement.
- Return the result of `lxFlowUtils.beforeEach` from your `router.beforeEach` guard (see 2.3.8 → 2.3.9).

| Old (`next()`)            | New (return-based)          |
|---------------------------|-----------------------------|
| `next()`                  | `return true;`              |
| `next(false)`             | `return false;`             |
| `next({ name: 'login' })` | `return { name: 'login' };` |
| `next('/some/path')`      | `return '/some/path';`      |
| `next(error)`             | `throw error;`              |

#### `sanitizeToPlainText` moved to `lxSanitizeUtils`

`lxFormatUtils.sanitizeToPlainText` has moved to its own namespace, `lxSanitizeUtils`. It is the
only member of `lxFormatUtils` that needs DOMPurify, so it now lives on its own.

**Before:**

```js
import { lxFormatUtils } from '@dativa-lv/lx-ui';

const plain = lxFormatUtils.sanitizeToPlainText(value);
```

**After:**

```js
import { lxSanitizeUtils } from '@dativa-lv/lx-ui';

const plain = lxSanitizeUtils.sanitizeToPlainText(value);
```

The function itself is unchanged — same signature.

#### LxDayInput renamed to LxDurationInput

`LxDayInput` has been renamed to `LxDurationInput` to match its internal naming. Update your imports/usages accordingly.

Its stylesheet was renamed with it, and pluralised to match every other component stylesheet (`lx-buttons.css`, `lx-inputs.css`, `lx-lists.css`):

- `dist/styles/lx-day-input.css` → `dist/styles/lx-duration-inputs.css`

If you import component stylesheets individually rather than using a bundle, update that import:

```js
// Before
import '@dativa-lv/lx-ui/dist/styles/lx-day-input.css';

// After
import '@dativa-lv/lx-ui/dist/styles/lx-duration-inputs.css';
```

Bundles under `dist/bundles/` already include it, so bundle consumers need no change.

The CSS class names inside the stylesheet (`.lx-duration-input-wrapper` and friends) are unchanged in
this release — they were renamed from `.lx-day-input-*` in an earlier version.

> **If you select these components in tests, check your locators.** 

#### LxNumberSlider renamed to LxNumberInput

`LxNumberSlider` has been renamed to `LxNumberInput`.

**CSS class renames**

- `.lx-number-slider` → `.lx-number-input`
- `.lx-number-slider-helper-wrapper` → `.lx-number-input-helper-wrapper`


**`data-component` rename**

- `data-component="lx-number-slider"` → `data-component="lx-number-input"`

The same test-locator warning as for `LxDurationInput` applies here — and for this component the CSS
class names changed too, so overrides and selectors both need updating.

#### LxShell

The `descriptionMinutes`, `descriptionMinutesSmall`, and `idleDescription` `texts` keys used a `{count}` placeholder, inconsistent with the rest of the library's `{0}`-style numbered placeholders. If you've overridden any of these `texts` keys, replace `{count}` with `{0}` in your custom strings.

#### lx-pseudo-grid removed

The `.lx-pseudo-grid` CSS (and its `.lx-cell-*`/`.lx-labels`/`.lx-row` helper classes) has been removed. It was unused internally and only served hand-rolled grid-like layouts in consumer apps.

#### LxFileUploader

The `uploaderDescription` `texts` key has been removed — it's superseded by the `helperText` prop. If you were using `texts.uploaderDescription` to show a description under the uploader, pass that string as `helperText` instead.

#### LxList, LxDataGrid

The `selectionActionClick` event's parameter order has changed to match the `(actionName, actionValue, ...)` convention used elsewhere (e.g. `toolbarActionClick`):

- Old: `(actionName, selectedItemsIds, actionValue)`
- New: `(actionName, actionValue, selectedItemsIds)`

If you handle `@selectionActionClick`, swap the 2nd and 3rd parameters.

#### LxExpander

Props `hasSelectButton` and `selectStatus` (and the `selectAll` event) have been removed. Use `actionDefinitions` instead — add an action object with the icon/label/disabled state you want, and handle it through `actionClick`.

#### LxList, LxMap, LxLoaderView

`texts.labelDone` renamed to `texts.loadingEnd` on `LxList` and `LxMap`, matching `LxDataGrid`'s naming for the same "loading finished" announcement text.

`LxLoaderView`'s `labelDone` prop has been removed. Use `texts.loadingEnd` instead — pass `{ loadingEnd: '...' }` via the `texts` prop.

`LxList`'s per-group select button (in grouped views) is now disabled instead of hidden while a search is active, matching the toolbar's `selectAll` checkbox behavior.

#### Base font tokens renamed to a property-first convention

A handful of base tokens named the modifier before the CSS property they configure, inconsistent with every other token scale (`--font-weight-*`, `--border-width-*`, `--space-*`, etc.). They've been renamed to put the property first:

- `--small-font-size` → `--font-size-small`
- `--label-font-size` → `--font-size-label`
- `--h1-font-size` → `--font-size-h1`
- `--h2-font-size` → `--font-size-h2`
- `--h3-font-size` → `--font-size-h3`
- `--h1-font-weight` → `--font-weight-h1`
- `--h2-font-weight` → `--font-weight-h2`
- `--h3-font-weight` → `--font-weight-h3`
- `--description-font-weight` → `--font-weight-description`

#### Typography tokens, LxList, LxDataBlock, LxTile

**Token renames**

- `--font-size` → `--font-size-m`
- `--font-size-small` → `--font-size-s`
- `--font-weight` → `--font-weight-regular`
- `--nav-tile-mini-text-margin` → `--nav-tile-mini-text-padding`

**Token removals**

- `--font-weight-interactive` (use `--font-weight-regular` instead)
- `--font-weight-description` (use `--font-weight-regular` instead)
- `--letter-spacing-1` (use `--letter-spacing-default` instead)
- `--letter-spacing-2` (use `--letter-spacing-default` instead)
- `--list-header-min-height`
- `--list-text-primary-margin` (use `--list-text-primary-padding` for text placement instead)
- `--list-text-secondary-margin` (use `--list-text-secondary-padding` for text placement instead)
- `--data-block-text-primary-margin` (use `--data-block-text-primary-padding` for text placement instead)
- `--data-block-text-secondary-margin` (use `--data-block-text-secondary-padding` for text placement instead)
- `--nav-tile-text-primary-margin` (use `--nav-tile-text-primary-padding` for text placement instead)
- `--nav-tile-text-secondary-margin` (use `--nav-tile-text-secondary-padding` for text placement instead)

#### LxRadioButton, LxCheckbox, LxValuePicker, LxTile, LxToggle, popovers

`LxRadioButton`, `LxCheckbox` and some `LxValuePicker` variant (`default`, `horizontal`, `indicator`, `tags`, `tiles` and their respective custom counterparts) styles have been moved to a separate file - `lx-value-pickers.css`. Import this file in your project to ensure correct component appearance and behavior.

**Token renames**

- `--indicator-size` → `--indicator-height`, `--indicator-width`
- `--tile-mini-text-primary-margin` → `--nav-tile-mini-text-margin`
- `--color-selected-dropdown` (use `--color-popover-item-text-selected` or `--color-popover-item-icon-selected` instead)
- `--color-selected-dropdown-background` (use `--color-popover-item-background-selected` instead)
- `--color-selected-dropdown-border` (use `--color-popover-item-border-selected` instead)
- `--selected-dropdown-border` (use a combination of `--popover-item-border-width`, `--popover-item-border-style` and `--color-popover-item-border-selected` instead)
- `--toggle-border-s` (use a combination of `--toggle-border-width-s`, `--toggle-border-style` and `--color-toggle-border-off/-on` instead)
- `--toggle-border-m` (use a combination of `--toggle-border-width-m`, `--toggle-border-style` and `--color-toggle-border-off/-on` instead)
- `--color-nav-item-border-left-selected` (`--color-brand`, merged into `--color-nav-item-border-selected`, which defines the full selected border)
- `--number-slider-track-min-width` → `--number-input-track-min-width`
- `--number-slider-track-max-width` → `--number-input-track-max-width`

LxTile and LxValuePicker `variant="tile"` tokens have been separated. LxTile tokens still use the previously defined `--tile-*` tokens, but they are now called `--nav-tile-*` and `--color-nav-tile-*`. LxValuePicker `variant="tile"` tokens use the new `--tile-*` tokens.

**Token removals**

- `--tile-width-x2-size` (`calc(var(--tile-width) * 2 + 1rem)`)
- `--data-weight` (use `--font-weight-data` instead)

## 2.2.13 → 2.2.14

### Breaking changes

#### LxDataGrid, LxList

**Token renames**

- `--padding-cell` → `--data-grid-cell-padding`
- `--color-grid-header` → `--color-data-grid-column-header-background`
- `--color-grid-hover-foreground` → `--color-data-grid-foreground-hover`
- `--color-grid-hover-background` → `--color-data-grid-background-hover`
- `--color-grid-header-hover-background` → `--color-data-grid-column-header-background-hover`

**Token removals**

- `--grid-primary-button-size` (12rem)
- `--padding-grid-header` (1rem)
- `--color-list-text-selected-disabled` (`--color-disabled` or `--contrast-background` in contrast mode)

## 2.2.12 → 2.2.13

### Breaking changes

#### LxInfoWrapper, LxTooltip

`LxInfoWrapper` and `LxTooltip` styles have been moved to a separate file - `lx-info-wrappers.css`. Import this file in your project to ensure correct LxInfoWrapper and LxTooltip appearance and behavior.

**Token renames**

- `--color-info-wrapper-close-hover-background` → `--color-sheet-button-background-hover`
- `--color-tooltip-foreground` → `--color-tooltip-text-primary`
- `--color-tooltip-foreground-data` → `--color-tooltip-text-primary`
- `--color-tooltip-foreground-label` → `--color-tooltip-text-secondary`

> Note: `--color-tooltip-foreground` and `--color-tooltip-foreground-data` are merged into one token — they held an identical value in every theme.

## 2.2.11 → 2.2.12

### Breaking changes

#### LxChat

`messageGrouping` has been repurposed.

- Old behavior: `messageGrouping` controlled grouping interval (minutes).
- New behavior: `messageGrouping` is now a boolean value that controls grouping mode (`true` = grouped, `false` = no grouping and person header shown on every message).
- The old `messageGrouping` interval value has been moved to `messageGroupingInterval`.

If you previously passed a numeric value to `messageGrouping`, move that value to `messageGroupingInterval` and set `messageGrouping` to `true`.

## 2.2.10 → 2.2.11

### Breaking changes

#### LxList, LxTile, LxDataBlock

**Token renames**

- `--color-list-primary` → `--color-list-text-primary`
- `--color-list-secondary` → `--color-list-text-secondary`
- `--color-list-background` → `--color-list-item-background`
- `--color-list-hover-background` → `--color-list-item-background-hover`
- `--color-list-disabled-selected-text` → `--color-list-text-selected-disabled`
- `--color-list-hover-text-primary` → `--color-list-text-primary-hover`
- `--color-list-hover-text-secondary` → `--color-list-text-secondary-hover`
- `--color-data-block-background-hover` → `--color-data-block-background-hover`
- `--color-tile-primary` → `--color-tile-text-primary`
- `--color-tile-secondary` → `--color-tile-text-secondary`
- `--color-tile-hover-background` → `--color-tile-background-hover`
- `--color-tile-hover-text-primary` → `--color-tile-text-secondary-primary`
- `--color-tile-hover-text-secondary` → `--color-tile-text-secondary-hover`
- `--data-block-border-radius-inner` → `--data-block-header-border-radius`
- `--data-block-border-radius-inner-expanded` → `--data-block-header-border-radius-expanded`
- `--data-block-border-primary` → `--color-data-block-text-primary`
- `--data-block-border-secondary` → `--color-data-block-text-secondary`
- `--data-block-chevron-height` + `--data-block-chevron-width` → `--data-block-chevron-size`
- `--data-block-right-indent-m` -> `--data-block-indent-right-m`
- `--data-block-right-indent-l` -> `--data-block-indent-right-l`
- `--data-block-left-indent-m` -> `--data-block-indent-left-m`
- `--data-block-left-indent-l` -> `--data-block-indent-left-l`

**Token removals**

- `--color-list-category-contrast` (transparent)
- `--color-list-disabled-foreground` (`--color-disabled`)
- `--color-tile-disabled-foreground` (`--color-disabled`)
- `--color-tile-foreground` (`--color-data`)
- `--color-tile-hover-foreground` (`--color-data`)
- `--color-data-block-disabled-foreground` (`--color-disabled-foreground`)
- `--color-data-block-hover-foreground` (`--color-region-hover-foreground`) — split into `--color-data-block-text-primary-hover` and `--color-data-block-text-secondary-hover`
- `--list-item-border` (`--border-width-2` solid transparent) — split into `--list-item-border-width`, `--list-item-border-style`, and `--color-list-item-border`
- `--list-item-border-radius` (`--border-radius-0`) — split into `--list-item-inner-border-radius` and `--list-item-outer-border-radius`; `--list-item-border-radius-inner` split into `--list-item-header-inner-border-radius` and `--list-item-header-outer-border-radius`

> Note: the same border split applies to `--tile-border` → `--tile-border-width`, `--tile-border-style`, `--color-tile-border` and `--data-block-border` → `--data-block-border-width`, `--data-block-border-style`, `--color-data-block-border`.

#### LxModal footer spacing moved from margin to padding (latvijalv theme only)

The latvijalv theme modal footer now applies its spacing with **padding** instead of margin.

If you set a custom `--modal-footer-margin: 1rem 0` or `margin: 1rem 0` for the latvijalv footer, remove it — the theme now applies the equivalent padding for you.

#### LxInfoBox

`LxInfoBox` styles have been moved to a separate file - `lx-info-boxes.css`. Import this file in your project to ensure correct LxInfoBox appearance and behavior.

## 2.2.7 → 2.2.8

### Breaking changes

#### `lxLogoUtils.getLogo` is now async

Logos are now loaded on demand instead of being bundled eagerly, so `lxLogoUtils.getLogo()` returns a `Promise<string>` (the resolved image URL) rather than the URL string directly.

If you only use the `LxLogoDisplay` component, **no changes are needed** — it resolves logos internally.

If you call `getLogo()` directly, `await` the result. Because templates cannot `await`, resolve it into a ref outside the template.

**Before:**
```js
const src = lxLogoUtils.getLogo('swedbank', 'square', 'm', 'light');
```

**After:**
```js
import { ref, watch } from 'vue';

const logoName = ref('swedbank');
const src = ref('');
watch(
  logoName,
  async (name) => {
    src.value = await lxLogoUtils.getLogo(name, 'square', 'm', 'light');
  },
  { immediate: true }
);
```

`lxLogoUtils.getAltText()` and `lxLogoUtils.getAvailableLogos()` are unchanged (still synchronous).

**Minor behavior change:** when a requested logo does not exist, `getLogo()` now resolves to an empty string (`''`), instead of the literal string `'dativa'` it returned previously.

## 2.2.5 → 2.2.6

### Breaking changes

#### LxToolbar

`LxToolbar` styles have been moved to a separate file - `lx-toolbars.css`. Import this file in your project to ensure correct toolbar appearance and behavior.

#### Inputs

**Token removals**
- `--input-icon-invalid-size` (use `--input-icon-size` instead)

#### LxList, LxDataBlock

**Token removals**
- `--color-list-region-background` (use `--color-region-2` instead)
- `--color-data-block-region-background` (use `--color-region-2` instead)

#### LxDayInput

`LxDayInput` no longer accepts string values in `modelValue`. Convert them to numbers before passing them to the component (this does not apply to `unit` parameter when `modelValue` is object; `unit` remains a string).

## 2.2.3 → 2.2.4

### Breaking changes

#### LxNumberSlider

**Decimal support removed**

`LxNumberSlider` now only supports whole numbers. Decimal `modelValue`, `step`, and `stepMultiplier` values are no longer accepted. Values are silently rounded to the nearest integer at runtime, and a warning is logged in development environments.

If your project passes decimal values to any of these props, round them before passing.

## 2.1.12 → 2.2

### Breaking changes

#### LxDropDown Component Removed

The `LxDropDown` component has been removed. Use `LxValuePicker` with `variant="dropdown"` instead.

**Before:**
```js
<LxDropDown 
  v-model="selectedValue" 
  :items="items" 
  :placeholder="placeholder"
/>
```

**After:**
```js
<LxValuePicker 
  v-model="selectedValue" 
  variant="dropdown"
  :items="items" 
  :placeholder="placeholder"
/>
```

#### CSS File Renames

Several CSS files have been renamed:

- `lx-modal.css` → `lx-modals.css`
- `lx-shell-grid-digimaks-lite.css` → `lx-shell-grid-digimaks.css`
- `lx-shell-grid-digimaks.css` → `lx-shell-grid-nobid.css`

If you are importing these files directly in your project, update your imports accordingly.

#### LxFileUploader

Removed `changeState` exposed function to change item states. Use emitted `v-model:itemsStates` instead.

#### LxFileViewer

Prop `stickyHeader` renamed and now it's `stickyToolbar`.

#### Popovers

**Token renames**
- `--padding-dropdown` -> `--popover-padding` (value changed from `--space-0500` to `--space-0125`)

**Token removals**
- `--popover-item-width` (100%)
- `--popover-item-min-width` (`--row-size`)

### Other changes

#### Builders moved to @dativa-lv/lx-builders 

The following builders have been moved out of the core package into a dedicated repository:
- LxFormBuilder
- LxViewBuilder
- LxFilterBuilder

They are now maintained in the `@dativa-lv/lx-builders` package.

If your project uses any of the builders listed above, you must install the new package:

pnpm example:
```bash
pnpm i @dativa-lv/lx-builders
```

Update your imports to reference `@dativa-lv/lx-builders` instead of `@dativa-lv/lx-ui`.

You must now explicitly register the builders plugin in your application, similar to how `createLX` is registered in `src/main.js`.

Example:
```js
myApp.use(createLxBuilders, {
  environment: 'local',
});
```

#### Package manager switch: pnpm → Bun

We have migrated from **pnpm** to **[Bun](https://bun.sh/) 1.3.14** as the package manager for LX/UI library. The `pnpm-lock.yaml` has been replaced with `bun.lock`.

If you are contributing to this project, refer to the [Development Guide](DEVELOPMENT.md) for updated install steps.

### Breaking changes

## 2.1.10 → 2.1.11

### Breaking changes

#### Inputs

**Token renames**

- `--color-input` → `--color-input-text`
- `--color-input-disabled` → `--color-input-text-disabled`
- `--color-input-disabled-background` → `--color-input-background-disabled`
- `--color-input-disabled-icon` → `--color-input-icon-disabled`
- `--color-input-selected-range-background` → `--color-input-background-selected`
- `--input-container-height` → `--input-height`
- `--input-container-width` → `--input-width-m`
- `--input-container-width-small` → `--input-width-s`
- `--input-container-width-large` → `--input-width-l`
- `--input-container-padding-left` → `--input-padding-left`
- `--input-container-padding-right` → `--input-padding-right`
- `--input-container-min-height-text-area` → `--input-text-area-min-height`
- `--input-container-padding-vertical-text-area` → `--input-text-area-padding-y` (previously `--space-0250`, now `--space-0500`)
- `--input-invalid-icon-size` → `--input-icon-invalid-size`
- `--input-invalid-icon-indent-left` → `--input-icon-invalid-indent-left`
- `--input-invalid-icon-indent-right` → `--input-icon-invalid-indent-right`

**Token removals**

- `--color-input-region-background` (`--color-region-2`)
- `--input-double-width-small` (use `calc(var(--input-width-s) * 2 + var(--space-0500))` instead)

The `--input-border`, `--input-border-bottom`, `--input-border-disabled` and `--input-border-bottom-disabled` tokens have been removed. Border styles are now split into `--input-border-width`, `--input-border-style`, and `--color-input-border`. Disabled inputs use `--color-input-border-disabled` for the border color.

## 2.1.8 → 2.1.9

### Breaking changes

#### LxModal

**Token renames**

- `--shadow-modal` → `--modal-shadow`
- `--modal-button-set-margin` → `--modal-footer-margin`
- `--modal-button-set-padding` → `--modal-footer-padding`
- `--modal-button-set-justify` → `--modal-button-set-justification`
- `--color-modal-button-set-background` → `--color-modal-footer-background`

The `--padding-modal` has been split into `--modal-content-padding` and `--modal-header-content-padding`.

## 2.1.7 → 2.1.8

### Breaking changes

#### LxToolbar

LxToolbar is now responsive and adapts to available space. Review all toolbars in your project to ensure layouts display correctly, especially in these components with built-in toolbars: 
- LxAppendableList
- LxCamera
- LxDataGrid
- LxDrawPad
- LxFileViewer
- LxList
- LxMap
- LxMarkdownTextArea
- LxQrScanner
- LxValuePicker.

#### LxContentSwitcher

**Token renames**

The `--content-switcher-alignment` token has been renamed to `--content-switcher-content-alignment`.

#### LxButton

**Token renames**
- `--*-text-align` → `--*-text-alignment`
- `--*-font-size` → `--*-text-font-size`
- `--*-font-weight` → `--*-text-font-weight`
- `--*-left-border-*` → `--*-border-left-*`

Button tokens have been renamed to follow a component-first convention. The prefix pattern has changed from `--button-{component}-*` to `--{component}-button-*`. This also applies to color tokens, following the same pattern - `--color-{component}-button-*`.

The order of property and state has been reversed in token names. For example, `--*-hover-border` is now `--*-border-hover`, and `--*-hover-background` is now `--*-background-hover`.

Color tokens that were used to color text now have a '-text' suffix added. For example, `--color-button-primary` is now `--color-button-primary-text`. The same applies to state tokens - `--color-button-primary-text-hover`, `--color-button-primary-text-disabled`, etc.

`LxDropDownMenu` buttons are now referred to as popover items, and `LxNavBar` buttons - as nav items, so these follow a different pattern as seen in the table below.

| Old prefix                     | New prefix                     |
|--------------------------------|--------------------------------|
| `--button-dropdown-*`          | `--popover-item-*`             |
| `--button-toolbar-*`           | `--toolbar-button-*`           |
| `--button-toolbar-selection-*` | `--toolbar-selection-button-*` |
| `--button-nav-*`               | `--nav-item-*`                 |
| `--button-nav-public-*`        | `--nav-public-item-*`          |
| `--button-modal-*`             | `--modal-button-*`             |

Find and replace each old prefix with its new counterpart in your token overrides and theme files. Most of the token names after the prefix are unchanged - only the prefix has changed.

**Token removals**
- `--button-icon-justify` (center)
- `--button-primary-align` (center)
- `--button-secondary-align` (center)
- `--button-tertiary-align` (center)
- `--button-ghost-align` (center)
- `--button-primary-margin` (0rem)
- `--button-secondary-margin` (0rem)
- `--button-tertiary-margin` (0rem)
- `--button-ghost-margin` (0rem)

Any `--*-align` (excluding `--*-text-align`) and `--*-margin` tokens under the renamed prefixes have also been removed.

For the full list of affected tokens, see the [design token documentation](docs/DesignTokens.md).

## 2.1.6 → 2.1.7

### Breaking changes

The `#userMenuButton` selector has been removed. Update any scripts, tests, or styles that depend on this ID.

#### LxBadge

Some LxBadge styles have been moved to a separate file - `lx-badges.css`. Import this file in your project to ensure correct badge appearance and behavior.

**Token & class removals**

The 'with-gap' class, as well as the `--color-badge-region-background` token, has been removed.

**Token renames**

- `--color-badge-text-color` → `--color-badge-text`
- `--badge-line-height` → `--badge-text-line-height`
- `--badge-border-radius` → `--badge-border-radius-s`
- `--badge-padding` → `--badge-padding-s`
- `--badge-min-width` → `--badge-min-width-s`
- `--badge-min-height` → `--badge-min-height-s`
- `--badge-gap` → `--badge-gap-s`

The `--color-badge-foreground` has been split into `--color-badge-text` and `--color-badge-icon`, with the default value being `--color-data`.

#### ViewBuilder changes

LxViewBuilder form section behavior has been unified.

You must now explicitly define the default section - it is no longer created automatically.
The first defined section will be treated as the default.

See the [ViewBuilder guide](/docs/ViewBuilder.md) for updated schema examples.

The schema and logic for LxFormBuilder and LxFilterBuilder have remained the same.

## 2.1.5 → 2.1.6

### Breaking changes

**Token removals**
- `--gap` (use `--space-1000` instead)
- `--content-padding` (8rem)
- `--content-padding-s` (use `--space-2000` instead)
- `--content-padding-l` (16rem)
- `--padding` (use `--space-0500` instead)
- `--padding-default` (use `--space-1000` instead)
- `--margin-default` (use `--space-0250` instead)
- `--button-icon-margin` (0 -0.4rem)

## 2.1.2 → 2.1.3

### Breaking changes

**Token renames**

- `--radius-default` → `--border-radius-default`

**Token removals**

- `--radius-1` (use `--border-radius-0250` instead)
- `--radius-2` (use `--border-radius-0500` instead)

#### LxAppendableList

The "Add record" button has moved from the bottom to the top of the list, now rendered inside a fully supported LxToolbar.

#### LxContentSwitcher

LxContentSwitcher styles have been moved to a separate file - `lx-content-switchers.css`. Import this file in your project to ensure correct content switcher appearance and behavior.

**Token renames**

The `--color-content-switcher-foreground` token has been split into `--color-content-switcher-text` and `--color-content-switcher-icon`, with the default value being `--color-data`.

**Class renames**
- `lx-content-switcher` → `lx-content-switcher-wrapper`
- `lx-content-switcher-grid` → `lx-content-switcher`
- `--content-switcher-height` → `--content-switcher-item-height`; container height is now derived from `--content-switcher-container-padding`

## 2.1 → 2.1.1

### Breaking changes

**Token renames**
- `--icon-size` → `--icon-size-l`
- `--toggle-s-width` → `--toggle-width-s`
- `--toggle-s-height` → `--toggle-height-s`

#### Icons

**Token renames**

Icon `height` and `width` tokens have been merged into a single `size` token. Update any usages to the new tokens listed below.

| Old tokens                                                                        | New token                              |
|-----------------------------------------------------------------------------------|----------------------------------------|
| `--list-icon-height`, `--list-icon-width`                                         | `--list-icon-size`                     |
| `--list-draggable-handle-icon-height`, `--list-draggable-handle-icon-width`       | `--list-draggable-handle-icon-size`    |
| `--tile-icon-height`, `--tile-icon-width`                                         | `--tile-icon-size`                     |
| `--data-block-icon-height`, `--data-block-icon-width`                             | `--data-block-icon-size`               |
| `--data-block-invalid-icon-height`, `--data-block-invalid-icon-width`             | `--data-block-invalid-icon-size`       |
| `--badge-icon-width`                                                              | `--badge-icon-size`                    |
| `--input-icon-height`, `--input-icon-width`                                       | `--input-icon-size`                    |
| `--input-invalid-icon-height`, `--input-invalid-icon-width`                       | `--input-icon-invalid-size`            |
| `--button-dropdown-icon-height`, `--button-dropdown-icon-width`                   | `--button-dropdown-icon-size`          |
| `--button-toolbar-primary-icon-height`, `--button-toolbar-primary-icon-width`     | `--button-toolbar-primary-icon-size`   |
| `--button-toolbar-secondary-icon-height`, `--button-toolbar-secondary-icon-width` | `--button-toolbar-secondary-icon-size` |
| `--button-toolbar-tertiary-icon-height`, `--button-toolbar-tertiary-icon-width`   | `--button-toolbar-tertiary-icon-size`  |
| `--button-toolbar-ghost-icon-height`, `--button-toolbar-ghost-icon-width`         | `--button-toolbar-ghost-icon-size`     |
| `--button-toolbar-selection-icon-height`, `--button-toolbar-selection-icon-width` | `--button-toolbar-selection-icon-size` |
| `--button-nav-icon-height`, `--button-nav-icon-width`                             | `--button-nav-icon-size`               |
| `--button-nav-public-icon-height`, `--button-nav-public-icon-width`               | `--button-nav-public-icon-size`        |
| `--button-primary-icon-height`, `--button-primary-icon-width`                     | `--button-primary-icon-size`           |
| `--button-secondary-icon-height`, `--button-secondary-icon-width`                 | `--button-secondary-icon-size`         |
| `--button-tertiary-icon-height`, `--button-tertiary-icon-width`                   | `--button-tertiary-icon-size`          |
| `--button-ghost-icon-height`, `--button-ghost-icon-width`                         | `--button-ghost-icon-size`             |
| `--loader-bar-indicator-height`, `--loader-bar-indicator-width`                   | `--loader-bar-indicator-size`          |
| `--loader-state-indicator-height-s`, `--loader-state-indicator-width-s`           | `--loader-state-indicator-size-s`      |

#### LxToggle

Most LxToggle styles have been moved to a separate file - `lx-toggles.css`. Import this file in your project to ensure correct toggle appearance and behavior.

**Token renames**

Some existing tokens have been divided into size-based (`m` / `s`) or state-based (`on` / `off`) variants.

| Old token                | New tokens                                                                                                                  |
|--------------------------|-----------------------------------------------------------------------------------------------------------------------------|
| `--toggle-border`        | `--toggle-border-m`, `--toggle-border-s`                                                                                    |
| `--toggle-width`         | `--toggle-width-m`, `--toggle-width-s`                                                                                      |
| `--toggle-height`        | `--toggle-height-m`, `--toggle-height-s`                                                                                    |
| `--toggle-border-radius` | `--toggle-border-radius-m`, `--toggle-border-radius-s`                                                                      |
| `--toggle-padding-right` | `--toggle-padding-right-m`, `--toggle-padding-right-s`                                                                      |
| `--toggle-thumb-width`   | `--toggle-thumb-width-off-m`, `--toggle-thumb-width-on-m`,<br>`--toggle-thumb-width-off-s`, `--toggle-thumb-width-on-s`     |
| `--toggle-thumb-height`  | `--toggle-thumb-height-off-m`, `--toggle-thumb-height-on-m`,<br>`--toggle-thumb-height-off-s`, `--toggle-thumb-height-on-s` |

**Token removals**
- `--toggle-border-invalid` (var(--border-width-2) solid transparent)
- `--toggle-padding-left-false` (0.165rem)
- `--toggle-padding-left-true` (1.7rem)
- `--toggle-indeterminate-padding-left` (0.935rem)
- `--toggle-indeterminate-padding-right` (0.935rem)
- `--toggle-s-indeterminate-padding-left` (0.625rem)
- `--toggle-s-indeterminate-padding-right` (0.625rem)
- `--toggle-s-padding-left-true` (1.075rem)
- `--toggle-label-readonly-margin` (0.4rem 0)
- `--toggle-text-margin-left` (0.5rem)
- `--toggle-checked-icon-position-left` (0.185rem)
- `--toggle-checked-icon-height` (use `--toggle-checkmark-size` instead)
- `--toggle-checked-icon-width` (use `--toggle-checkmark-size` instead)

Check for any unintended visual changes in toggles.

## 2.0.8 → 2.1

### Breaking changes

#### LxLogoDisplay

The default value of the `value` prop in `LxLogoDisplay` has changed from `zzdats` to `dativa`. If you rely on the previous default (`zzdats`), you must now set it explicitly.

## 2.0.5 → 2.0.6

### Breaking changes

#### LxList

Exposed functions `selectRows` and `cancelSelection` no longer accept `shouldFocus` parameter, because focus now returns to "Select all" button automatically without interfering with other focus events.

## 2.0.4 → 2.0.5

### Breaking changes

#### LxList

The `--list-icon-padding` token has been removed. Check for any layout shifts or visual misalignment in lists that include icons.

## 2.0.2 → 2.0.3

### Breaking changes

#### LxToolbar

By default, all actions and default slot content are placed on the right side when `area` is not specified in action definitions. This can be changed using the new `defaultArea` prop.

## 2.0.1 → 2.0.2

### Breaking changes

#### LxVisualPicker, LxDataVisualizer

In LxVisualPicker and LxDataVisualizer components with kind `latvia`, "Varakļānu novads" has been merged into "Madonas novads" to reflect the updated administrative map.

## 2.0 → 2.0.1

### Breaking changes

#### LxForm

Forms using the `indexType` prop with `tabs` or `wizard` values now require the `LxSection` component to be preloaded in order to work correctly.

These modes rely on `LxSection` internally for layout and structure.

```js
import { createLx, LxSection } from '@dativa-lv/lx-ui';

const myApp = createApp(App);

myApp.use(createLx, {
  ...
  preload: {
    components: [LxSection],
  },
});
```

#### LxShell

The component API has been updated to improve naming consistency and clarity.

**Event renames**
- `settingsClicked` → `settingsClick`

## ... → 2.0

See the [Migration Guide for older versions](https://github.com/dativa-lv/lx-ui/blob/main/docs/migrationArchive/0-2.md).