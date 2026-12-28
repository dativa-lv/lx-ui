# LxExpander

[← Back to Design Tokens](../DesignTokens.md)

> **Note:** Expanders in [LxForm](./FormTokens.md) with `indexType` set to `expanders` use their own `--form-expander-*` tokens, which reference the LxExpander tokens by default.

## Layout

| Variable name                                     | Default value                                                 |
|---------------------------------------------------|---------------------------------------------------------------|
| `--expander-header-min-height`                    | `--row-size`                                                  |
| `--expander-header-grid-areas`                    | 'icon content info badge chevron action'                      |
| `--expander-header-grid-template-columns`         | auto auto 1fr auto auto auto                                  |
| `--expander-indent-left`                          | `--space-1000`                                                |
| `--expander-indent-right`                         | `--space-1000`                                                |
| `--expander-header-border-radius-inner`           | `--border-radius-0`                                           |
| `--expander-header-border-radius-outer`           | `--border-radius-0`                                           |
| `--expander-region-border-radius-expanded`        | `--expander-region-header-border-radius`                      |
| `--expander-region-header-border-radius`          | `--expander-header-border-radius-inner`                       |
| `--expander-region-header-border-radius-expanded` | `--expander-region-header-border-radius`                      |
| `--expander-icon-size`                            | `--icon-size-s`                                               |
| `--expander-icon-wrapper-width`                   | `--row-size`                                                  |
| `--expander-badge-border-width`                   | `--border-width-2`                                            |
| `--expander-badge-border-radius`                  | `--border-radius-full`                                        |
| `--expander-badge-inset`                          | calc(`--space-0375` * -1) auto auto calc(`--space-0500` * -1) |
| `--expander-icon-info-size`                       | `--icon-size-xs`                                              |
| `--expander-icon-info-wrapper-width`              | `--space-2000`                                                |
| `--expander-chevron-size`                         | `--icon-size-xs`                                              |
| `--expander-chevron-wrapper-width`                | `--row-size`                                                  |
| `--expander-chevron-wrapper-height`               | `--row-size`                                                  |
| `--expander-text-primary-font-size`               | `--font-size`                                                 |
| `--expander-text-primary-font-weight`             | `--font-weight-bold`                                          |
| `--expander-text-primary-line-height`             | 1.25                                                          |
| `--expander-text-secondary-font-size`             | `--font-size-small`                                           |
| `--expander-text-secondary-font-weight`           | `--font-weight`                                               |
| `--expander-text-secondary-line-height`           | 1.25                                                          |

## Color

| Variable name                                     | Default value                           |
|---------------------------------------------------|-----------------------------------------|
| `--color-expander-header-background`              | transparent                             |
| `--color-expander-header-background-hover`        | `--color-region-hover`                  |
| `--color-expander-text-primary`                   | `--color-data`                          |
| `--color-expander-text-primary-hover`             | `--color-region-hover-foreground`       |
| `--color-expander-text-secondary`                 | `--color-label`                         |
| `--color-expander-text-secondary-hover`           | `--color-region-hover-foreground`       |
| `--color-expander-icon`                           | `--color-data`                          |
| `--color-expander-icon-hover`                     | `--color-region-hover-foreground`       |
| `--color-expander-icon-info`                      | `--color-label`                         |
| `--color-expander-icon-info-hover`                | `--color-region-hover-foreground`       |
| `--color-expander-chevron`                        | `--color-data`                          |
| `--color-expander-chevron-hover`                  | `--color-region-hover-foreground`       |
| `--color-expander-button-icon`                    | `--color-data`                          |
| `--color-expander-button-icon-focus`              | `--color-data`                          |
| `--color-expander-button-icon-hover`              | `--color-interactive-hover-foreground`  |
| `--color-expander-button-icon-active`             | `--color-interactive-active-foreground` |
| `--color-expander-button-clear-icon`              | `--color-data`                          |
| `--color-expander-button-clear-icon-focus`        | `--color-data`                          |
| `--color-expander-button-clear-icon-hover`        | `--color-interactive-hover-foreground`  |
| `--color-expander-button-clear-icon-active`       | `--color-interactive-active-foreground` |
| `--color-expander-button-clear-icon-header-hover` | `--color-region-hover-foreground`       |
