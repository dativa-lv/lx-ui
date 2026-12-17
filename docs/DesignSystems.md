# Design Systems Guide

LX/UI separates what a component **does** from how it **looks**. Components define behavior,
structure, accessibility and API. A **design system** defines appearance — shape, spacing,
typography, color and icons — by giving values to the [design tokens](./DesignTokens.md) the
components read.

LX/UI supports several design systems. **None of them is the main one** — each is a complete,
self-contained set of styles, and an application picks the one that fits it. Switching changes which
stylesheets you import, not your Vue code.

- **Carbon Design System (CDS)** — `lx-pt-carbon.css`, `lx-ut-carbon-*.css`, icon set `cds`.
- **Material Design 3** — `lx-pt-material.css`, `lx-ut-material-*.css`, icon set `material`.

## Basic Usage

Import one design system's files and set its icon set in `createLx`.

Carbon:

```js
// main.js
import '@dativa-lv/lx-ui/dist/styles/lx-pt-carbon.css';
import '@dativa-lv/lx-ui/dist/styles/lx-ut-carbon-light.css';
import '@dativa-lv/lx-ui/dist/styles/lx-ut-carbon-dark.css';
import '@dativa-lv/lx-ui/dist/styles/lx-ut-carbon-contrast.css';
import '@dativa-lv/lx-ui/dist/styles/lx-fonts-carbon.css'; // Optional

app.use(createLx, { iconSet: 'cds' });
```

Material:

```js
// main.js
import '@dativa-lv/lx-ui/dist/styles/lx-pt-material.css';
import '@dativa-lv/lx-ui/dist/styles/lx-ut-material-light.css';
import '@dativa-lv/lx-ui/dist/styles/lx-ut-material-dark.css';
import '@dativa-lv/lx-ui/dist/styles/lx-ut-material-contrast.css';
import '@dativa-lv/lx-ui/dist/styles/lx-fonts-material.css'; // Optional

app.use(createLx, { iconSet: 'material' });
```

Then import the [component styles](./ComponentStyles.md) your application uses.

Notes:

- Load one design system only.
- `iconSet` only sets the default — components or actions can still use a different icon set.

## Files

Each design system consists of:

- `lx-pt-<system>.css` — all layout tokens: base scales and component tokens.
- `lx-ut-<system>-light.css` — all color tokens, on `.lx`. Also the fallback for other themes.
- `lx-ut-<system>-dark.css` — color tokens for `.lx.lx-theme-dark`.
- `lx-ut-<system>-contrast.css` — color tokens for `.lx.lx-theme-contrast`.
- `lx-fonts-<system>.css` — font faces. Optional.

## Color Themes

Every design system provides light, dark and contrast colors, and the user picks one. `LxShell` adds
`lx-theme-dark` or `lx-theme-contrast` to the `.lx` element (light needs no class), stores the choice
per `systemId`, and lets users change it in the accessibility menu. **Auto** follows the operating
system's light or dark setting.

Notes:

- Include only the theme files your application offers. A missing theme falls back to light.
- When printing, dark and contrast are replaced with light. The stored choice is not changed.

## What a Design System Controls

To bring a design system into LX/UI, map each of its foundations onto LX tokens:

- **Shape** — the `--border-radius-*` scale and component radius tokens.
- **Spacing and density** — the `--space-*` scale, `--row-size`, component padding and heights.
- **Typography** — `--font-family`, `--font-size-*`, `--font-weight-*`.
- **Color** — base colors (`--color-brand`, `--color-region`, …) and component colors.
- **Component anatomy** — component layout tokens: icon position, alignment, gaps.
- **Icons** — `iconSet` in `createLx`.

A design system does **not** control props, behavior, keyboard handling or accessibility. If a
component cannot take a new look through its tokens, add a token to it (see
[Add a token to a component](./DesignTokens.md#add-a-token-to-a-component)) instead of restyling it from outside.

### Example: Carbon and Material

| Foundation     | Carbon                           | Material                                                |
| -------------- | -------------------------------- | ------------------------------------------------------- |
| Shape          | Square (`--border-radius-0`)     | Round buttons (`--border-radius-full`), rounded dialogs |
| Typography     | IBM Plex Sans                    | Roboto, weight 500 for emphasis                         |
| Button anatomy | Label left, icon right           | Icon before label, centered (`--button-grid-areas`)     |
| Text fields    | Filled background, bottom border | Outlined, transparent background                        |
| Icons          | `iconSet: 'cds'`                 | `iconSet: 'material'`                                   |

None of this touches the component files — the same `LxButton` is square in Carbon and round in
Material.

## Workflow

### Add a design system

1. Copy the files of an existing design system as `lx-pt-<system>.css` and `lx-ut-<system>-*.css`.
   Keep every token name — the components depend on them.
2. Change the values directly in the copied files, or add an overrides block at the end of each
   file, grouped by component — see `/* ---- Material overrides ---- */` in `lx-pt-material.css`.
3. Change base tokens first (radius, spacing, font, brand hue `--color-h/-s/-l`), then component
   tokens only where needed.
4. Optionally add `lx-fonts-<system>.css`.
5. Check light, dark, contrast and print.

## File Locations

- Design systems: `src/styles/lx-pt-<system>.css`, `src/styles/lx-ut-<system>-*.css`
- Fonts: `src/styles/lx-fonts-<system>.css`
- Token reference: [Design Tokens](./DesignTokens.md)
