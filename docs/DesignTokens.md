# Design Tokens

LX uses some custom properties (variables) to promote and improve consistency, adaptability and maintainability. These variables have been divided into two major groups:

1. **Layout variables**
   - Layout variables pertain to component structure, including margins, paddings, widths, heights, font sizes, grid areas, among others.
2. **Color variables**
   - Color variables pertain to the colors used in components, including background, text, icon, and border colors, as well as colors for different interaction states (hover, active, etc.).

## How Styles Are Built

LX/UI styles are split into files by **what they do**. Component style files contain selectors and
CSS properties, and read every value from a token. Design system and product theme files only set
tokens. This is why the same components can look like Carbon, Material or a product's own brand.

### File types

| Prefix                      | Contains                                        | Example                    | Guide                                    |
| --------------------------- | ----------------------------------------------- | -------------------------- | ---------------------------------------- |
| `lx-reset`, `lx-shadows`, … | Base styles: reset, animations, shadows, print. | `lx-reset.css`             | [Component Styles](./ComponentStyles.md) |
| `lx-pt-<system>`            | Layout tokens of a design system.               | `lx-pt-carbon.css`         | [Design Systems](./DesignSystems.md)     |
| `lx-ut-<system>-<theme>`    | Color tokens of a design system, per theme.     | `lx-ut-carbon-dark.css`    | [Design Systems](./DesignSystems.md)     |
| `lx-fonts-<name>`           | Font faces.                                     | `lx-fonts-material.css`    | [Design Systems](./DesignSystems.md)     |
| `lx-<component>s`           | Component styles.                               | `lx-buttons.css`           | [Component Styles](./ComponentStyles.md) |
| `lx-shell-grid-<mode>`      | `LxShell` layout for one shell mode.            | `lx-shell-grid-public.css` | [Product Themes](./ProductThemes.md)     |
| `lx-pt-<product>`           | Token overrides of a product.                   | `lx-pt-digimaks.css`       | [Product Themes](./ProductThemes.md)     |
| `lx-bt-<name>`              | A bundle — all of the above in one file.        | `lx-bt-digimaks.css`       | [CSS Bundling](./BUNDLES.md)             |

### Layers

Styles are built in three layers, and each layer changes the previous one **only through tokens**:

1. **Components** — structure and states, the same for everyone (`lx-buttons.css`, …).
2. **Design system** — shape, spacing, type, color and icons, chosen by the application
   (`lx-pt-carbon.css`, `lx-ut-carbon-*.css`).
3. **Product theme** — brand colors and product-specific choices, chosen by the product
   (`lx-pt-digimaks.css`).

A design system never adds selectors for buttons, inputs or grids, and a product theme never
redefines the design system. This keeps every combination working — any product theme on any design
system, in light, dark or contrast.

### Token hierarchy

Tokens form a hierarchy with three levels:

1. **Base tokens** — general values not tied to any component: `--space-*`, `--border-radius-*`,
   `--color-brand`, `--color-region` and so on.
2. **Base components** — components like `LxTextInput` and `LxList`. Each has its own set
   of tokens, built from base tokens.
3. **Components built on base components** — components like `LxAutoComplete` and `LxDataBlock`.
   They reuse the styles of a base component, in one of two ways:
   - **No tokens of their own.** `LxAutoComplete` is styled with the `--input-*` tokens of
     `LxTextInput`, so changing those tokens changes both components.
   - **Their own tokens, pointing at the base component's tokens.** `LxDataBlock` has `--data-block-*`
     tokens, but they refer to `LxList`'s tokens:

     ```css
     --data-block-border-radius: var(--list-item-inner-border-radius);
     --data-block-border-width: var(--list-item-border-width);
     ```

     Change `--data-block-*` to adjust only the data block, or change `--list-*` to adjust the list
     and the data block together.

A change at any level reaches everything built on it — a change to a base token reaches every base
component that uses it, and every component built on those.

### Scope and load order

- All tokens are set on `.lx`, so LX/UI styles apply only inside an element with the `lx` class.
- Color themes add a class to the same element: `.lx.lx-theme-dark`, `.lx.lx-theme-contrast`.
- Files that set the same token on the same selector override each other by **load order** — the
  file loaded last wins. Load styles in this order:
  1. Design system: `lx-pt-<system>`, `lx-ut-<system>-*`
  2. Component styles, in the order of `commonStyles` in `bundles.config.js`
  3. Product theme and shell grid: `lx-pt-<product>`, `lx-shell-grid-<product>`

  `lx-reset.css` sets no tokens, so it only needs to load before the component styles.
  `lx-fonts-*` files only declare font faces, so they can load in any order.
- Bundles follow this order automatically (see [CSS Bundling](./BUNDLES.md)).

### Naming

Layout tokens are named `--<component>-<part>-<property>-<size/state>`, for example
`--toggle-thumb-height-on-m`. Color tokens add a `color-` prefix, for example
`--color-button-primary-background-hover`.

- Component names drop `Lx` and use kebab case — `LxDataGrid` → `data-grid`.
- No `--lx-` prefix. For a value chosen by size, use the name without the size —
  `--tab-input-padding: var(--tab-input-padding-l)`.
- Keep specificity low and resolve states by source order. Avoid `:where()` tricks.
- Put theme differences into color tokens, not `.lx-theme-dark` selectors.

## Shared Classes

### Components in regions

These components act as regions and have the `lx-region-component` class:

- `LxModal`, `LxModalForm`, `LxCard`, `LxTile`, `LxDataBlock`, `LxAppendableListSimple`
- `LxList` — on each item
- `LxDropDownMenu`, `LxAutoComplete`, `LxValuePicker` dropdown variant — on the dropdown panel
- `LxForm` — when it is not inside another region
- `LxAppendableList` — when it is not `expandable`

Target it together with `lx-region` instead of each region type:

```css
.lx-region .my-component,
.lx-region-component .my-component {
}

/* A region inside a region */
.lx-region .lx-region-component .my-component,
.lx-region-component .lx-region-component .my-component {
}
```

### Icon and text alignment

An icon next to text that can wrap is aligned to the **first line** of the text:

- `--first-line-icon-size` — set on the component to its icon's size.
- `lx-first-line-icon` — on the icon. An icon shorter than the line is centered on the first line.
- `lx-first-line-text` — on the text. Next to a taller icon, the first line moves down to the icon's
  center.

```vue
<!-- Badge.vue, with --first-line-icon-size: var(--badge-icon-size-s) in lx-badges.css -->
<LxIcon v-if="icon" class="lx-badge-icon lx-first-line-icon" :value="icon" />
<div v-if="value" class="lx-badge-text" :class="{ 'lx-first-line-text': icon }">
  {{ value }}
</div>
```

Use these classes for any component with an icon next to text.

## Workflow

### Add a token to a component

1. Replace the value in the component stylesheet with a token.
2. Define it with the current value in every design system — `lx-pt-*` for layout, light and dark
   `lx-ut-*` for color.
3. Override it where the new look is needed.
4. Add it to the component's page in [`docs/tokens`](./tokens).

### Add a component stylesheet

1. Create `src/styles/lx-<component>s.css` and add its tokens to every design system.
2. Add it to the bundles (see [CSS Bundling](./BUNDLES.md#add-a-shared-style-to-all-bundles)).

## Base tokens

_Core tokens for general use, not tied to any specific component_

- [Base tokens](tokens/BaseTokens.md)

## Components

- [LxAppendableList](tokens/AppendableListTokens.md)
- [LxBadge](tokens/BadgeTokens.md)
- [LxButton](tokens/ButtonTokens.md)
- [LxCard](tokens/CardTokens.md)
- [LxContentSwitcher](tokens/ContentSwitcherTokens.md)
- [LxDataBlock](tokens/DataBlockTokens.md)
- [LxDataGrid](tokens/DataGridTokens.md)
- [Displayers](tokens/DisplayerTokens.md)
- [LxExpander](tokens/ExpanderTokens.md)
- [LxFlag](tokens/FlagTokens.md)
- [LxForm](tokens/FormTokens.md)
- [LxInfoBox](tokens/InfoBoxTokens.md)
- [LxInfoWrapper](tokens/InfoWrapperTokens.md)
- [Inputs](tokens/InputTokens.md)
- [Links](tokens/LinkTokens.md)
- [LxList](tokens/ListTokens.md)
- [LxLoader](tokens/LoaderTokens.md)
- [LxModal](tokens/ModalTokens.md)
- [LxNavBar](tokens/NavBarTokens.md)
- [Nav header](tokens/NavHeader.md)
- [LxNotification](tokens/NotificationTokens.md)
- [LxPersonDisplay](tokens/PersonDisplayTokens.md)
- [Popovers](tokens/PopoverTokens.md)
- [LxRating](tokens/RatingTokens.md)
- [LxSpotlight](tokens/SpotlightTokens.md)
- [LxStateDisplay](tokens/StateDisplayTokens.md)
- [LxSteps](tokens/StepsTokens.md)
- [LxTile](tokens/TileTokens.md)
- [LxToggle](tokens/ToggleTokens.md)
- [LxToolbar](tokens/ToolbarTokens.md)
- [LxTooltip](tokens/TooltipTokens.md)
- [LxValuePicker](tokens/ValuePickerTokens.md)
