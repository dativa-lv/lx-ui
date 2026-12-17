# Component Styles Guide

Every component has its own stylesheet in `src/styles` — `lx-buttons.css`, `lx-inputs.css`,
`lx-data-grid.css` and so on. A few of them are required for LX/UI to work. The rest are
**modular**: if your application does not use a component, you do not need its style file.

## Basic Usage

An application that only uses text inputs, buttons and modals can import just those files, after the
base styles and a [design system](./DesignSystems.md):

```js
// main.js
// Base styles
import '@dativa-lv/lx-ui/dist/styles/lx-reset.css';
import '@dativa-lv/lx-ui/dist/styles/lx-pt-carbon.css';
import '@dativa-lv/lx-ui/dist/styles/lx-ut-carbon-light.css';
import '@dativa-lv/lx-ui/dist/styles/lx-shell-grid.css';

// Component styles
import '@dativa-lv/lx-ui/dist/styles/lx-buttons.css';
import '@dativa-lv/lx-ui/dist/styles/lx-inputs.css';
import '@dativa-lv/lx-ui/dist/styles/lx-modals.css';

// Print styles, always last
import '@dativa-lv/lx-ui/dist/styles/lx-print.css';
```

To get everything at once, use a [CSS bundle](./BUNDLES.md) instead.

## Required Styles

These files are needed whatever components you use:

- `lx-reset.css` — resets browser defaults and sets base text styles.
- `lx-pt-<system>.css` and `lx-ut-<system>-light.css` — the [design system](./DesignSystems.md).
  Without them, components have no sizes, spacing or colors.
- `lx-shell-grid.css` — `LxShell`, page layout and [shared classes](./DesignTokens.md#shared-classes).
- `lx-buttons.css` — used inside almost every other component.
- `lx-print.css` — print layout. Must be imported **last**.

Optional:

- `lx-animations.css` — transitions and loader animations. Without it, loaders do not move.
- `lx-shadows.css` — shadows on the edges of scrollable areas.
- `lx-transparency.css` — the "no transparency" accessibility setting.

## Components Inside Components

Many components are built from other components. **Import the styles of every component inside the
one you use**, or those parts will be unstyled.

| Component    | Style files it needs                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `LxForm`     | `lx-forms-grid`, `lx-buttons`, `lx-popovers`, `lx-info-wrappers`, `lx-tabs`; with a wizard also `lx-steps`, `lx-value-pickers`             |
| `LxDataGrid` | `lx-data-grid`, `lx-buttons`, `lx-toolbars`, `lx-popovers`, `lx-value-pickers`, `lx-badges`, `lx-state-displays`, `lx-info-wrappers`       |
| `LxModal`    | `lx-modals`, `lx-buttons`                                                                                                                  |                                                    |

Notes:

- Content shown inside a component needs its styles too — for example, a data grid column with
  flags, ratings or person displays needs `lx-flags`, `lx-ratings` or `lx-person-displays`.
- Some files cover more than one component — `lx-inputs.css` covers text inputs, text areas, number
  inputs, file uploaders and more; `lx-value-pickers.css` also covers `LxCheckbox` and
  `LxRadioButton`; `lx-expanders.css` also covers `LxDataBlock`.
- Import component files in the order of `commonStyles` in `bundles.config.js`. Some must come right
  after another one, for example, `lx-info-wrappers` and `lx-forms-grid` must come after `lx-shell-grid`.

## File Locations

- Component stylesheets: `src/styles/lx-<component>s.css`
- Load order: `commonStyles` in `bundles.config.js`
