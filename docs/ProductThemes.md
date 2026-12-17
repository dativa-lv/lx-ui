# Product Themes Guide

A **product theme** is a product's own look on top of a [design system](./DesignSystems.md). Each
product makes its own choices — brand colors, shapes, fonts, sometimes its own shell layout — and
writes them as token overrides. Everything it does not override comes from the design system, and
the components stay the same.

## Basic Usage

Import the product's [CSS bundle](./BUNDLES.md) in your main entry file:

```js
// main.js
import '@dativa-lv/lx-ui/dist/bundles/lx-bt-digimaks.css';
```

## Files

A product theme consists of:

- `lx-pt-<product>.css` — token overrides for `.lx` and `.lx.lx-theme-dark`.
- `lx-fonts-<product>.css` — font faces, if the product has its own font. Optional.
- `lx-shell-grid-<product>.css` — shell layout, if the product has its own `LxShell` mode. Optional.
- `lx-bt-<product>` — the bundle that ships them.

The **bundle** is how a product theme reaches an application. It contains the common styles (reset,
Carbon design system, all components) with the product's files appended at the end, so the product
theme always wins:

```js
// bundles.config.js
export const bundles = {
  'lx-bt-lasis': ['lx-pt-lasis'],
  'lx-bt-digimaks': ['lx-pt-digimaks', 'lx-shell-grid-digimaks'],
};
```

## Example: Digimaks

`lx-bt-digimaks` = common styles + `lx-pt-digimaks` + `lx-shell-grid-digimaks`.

```css
/* lx-pt-digimaks.css */
.lx {
  /* Brand color from a hue */
  --color-h: 264;
  --color-s: 92%;
  --color-l: 58%;
  --color-background: #f5efff;

  /* Pill shapes — buttons already follow --border-radius-default */
  --border-radius-default: calc(var(--row-size) / 2);
  --input-border-radius: var(--border-radius-default);
  --popover-border-radius: var(--border-radius-1000);

  /* Outlined secondary buttons with brand-colored text */
  --button-secondary-border: var(--border-width-1) solid var(--color-chrome);
  --color-button-secondary-background: var(--color-region);
  --color-button-secondary-text: var(--color-brand);
}

.lx.lx-theme-dark {
  /* Dark mode derives a lighter shade; Digimaks sets its own */
  --color-h-dark: 270;
  --color-s-dark: 100%;
  --color-l-dark: 73%;
  --color-background: #18151d;
}
```

The shell layout lives in `lx-shell-grid-digimaks.css`, scoped to `.lx-layout-digimaks`, and is used
with `<LxShell mode="digimaks">` or `mode="digimaks-lite"`.

## Brand Color

There are two ways to set the brand color:

- **Brand hue** — set `--color-h`, `--color-s` and `--color-l`. The brand color, primary buttons and
  their hover state follow, and dark mode derives its own shade. See `lx-pt-visvaris-*.css`.
- **Exact colors** — set `--color-brand`, `--color-interactive-background` and the rest directly,
  including hover colors, for both light and dark. See `lx-pt-lasis.css`.

## Notes

- Override the most general token that gives the right result, and component tokens only where
  needed — see the [token hierarchy](./DesignTokens.md#token-hierarchy).
- Every exact color in `.lx` needs a value in `.lx.lx-theme-dark`, or the light color shows in dark
  mode.
- Do not set colors for `.lx-theme-contrast` — contrast colors are fixed for accessibility (see
  [Color Themes](./DesignSystems.md#color-themes)).
- Do not add component selectors to `lx-pt-<product>.css`. If a token is missing, add one (see
  [Add a token to a component](./DesignTokens.md#add-a-token-to-a-component)).

## Workflow

### Add a product theme

1. Create `src/styles/lx-pt-<product>.css` with `.lx` and `.lx.lx-theme-dark` blocks.
2. Optionally add `lx-fonts-<product>.css` and `lx-shell-grid-<product>.css`.
3. Add the bundle to `bundles` in `bundles.config.js`, files in load order (fonts, theme, shell grid).
4. Run `bun run build`.
5. Check light, dark, contrast and print, in every `LxShell` mode the product uses.

### Use a product theme with Material

Import the Material files, then the component stylesheets, then the product files.

## File Locations

- Product themes: `src/styles/lx-pt-<product>.css`
- Bundle config: `bundles.config.js`
- Output bundles: `dist/bundles/lx-bt-*.css`
