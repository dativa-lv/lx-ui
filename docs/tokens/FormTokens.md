# LxForm

[← Back to Design Tokens](../DesignTokens.md)

> **Note:** Some LxForm tokens use [LxButton](./ButtonTokens.md), [LxDataGrid](./DataGridTokens.md), [LxToolbar](./ToolbarTokens.md), [LxInfoWrapper](./InfoWrapperTokens.md), [input](./InputTokens.md) and [LxExpander](./ExpanderTokens.md) tokens as default values. Changes should be made with caution to avoid unintended effects.

All tab controls, inside and outside forms, are styled with the `--form-tab-*` and `--color-form-tab-*` tokens.

## Layout

| Variable name                                  | Default value                                                               |
|------------------------------------------------|-----------------------------------------------------------------------------|
| `--form-border-radius`                         | `--border-radius-0`                                                         |
| `--form-header-border-radius`                  | `--border-radius-0`                                                         |
| `--form-header-divider-border`                 | `--border-width-1` solid `--color-chrome`                                   |
| `--form-header-divider-margin`                 | `--space-0`                                                                 |
| `--form-header-divider-display`                | block                                                                       |
| `--form-header-padding-l`                      | `--space-0`                                                                 |
| `--form-header-padding-s`                      | `--space-0`                                                                 |
| `--form-compact-header-padding-l`              | `--space-0`                                                                 |
| `--form-compact-header-padding-s`              | `--space-0`                                                                 |
| `--form-header-leading-border-radius`          | `--info-wrapper-content-border-radius`                                      |
| `--form-header-trailing-border-radius`         | `--info-wrapper-content-border-radius`                                      |
| `--form-header-text-primary-font-size`         | `--font-size-m`                                                             |
| `--form-header-text-primary-font-weight`       | `--font-weight-bold`                                                        |
| `--form-header-text-primary-line-height`       | `--line-height-1250`                                                        |
| `--form-header-text-primary-padding-l`         | `--space-0` `--space-2000`                                                  |
| `--form-header-text-primary-padding-s`         | `--space-0` `--space-1000`                                                  |
| `--form-header-text-primary-padding-compact-l` | `--form-header-text-primary-padding-l`                                      |
| `--form-header-text-primary-padding-compact-s` | `--form-header-text-primary-padding-s`                                      |
| `--form-header-text-secondary-font-size`       | `--font-size-m`                                                             |
| `--form-header-text-secondary-font-weight`     | `--font-weight-regular`                                                     |
| `--form-header-text-secondary-line-height`     | `--line-height-1250`                                                        |
| `--form-header-text-secondary-padding`         | `--space-0` `--space-1000`                                                  |
| `--form-header-button-height`                  | `--button-ghost-icon-only-height`                                           |
| `--form-header-button-width`                   | `--button-ghost-icon-only-width`                                            |
| `--form-header-button-min-width`               | `--button-ghost-icon-only-min-width`                                        |
| `--form-header-button-icon-size`               | `--button-ghost-icon-size`                                                  |
| `--form-header-button-border-radius`           | `--button-ghost-border-radius`                                              |
| `--form-footer-border-radius`                  | `--border-radius-0`                                                         |
| `--form-footer-divider-border`                 | `--border-width-1` solid `--color-chrome`                                   |
| `--form-footer-divider-margin`                 | `--space-0`                                                                 |
| `--form-footer-divider-display`                | block                                                                       |
| `--form-footer-padding-l`                      | `--space-1000` `--space-2000`                                               |
| `--form-footer-padding-s`                      | `--space-1000`                                                              |
| `--form-compact-footer-padding-l`              | `--space-1000` `--space-2000`                                               |
| `--form-compact-footer-padding-s`              | `--space-1000`                                                              |
| `--form-footer-row-gap`                        | `--space-0250`                                                              |
| `--form-footer-column-gap`                     | `--space-0500`                                                              |
| `--form-footer-button-set-gap`                 | `--space-0500`                                                              |
| `--form-footer-button-primary-height`          | `--button-primary-height`                                                   |
| `--form-footer-button-primary-min-width`       | 12rem                                                                       |
| `--form-footer-button-primary-min-height`      | `--row-size`                                                                |
| `--form-footer-button-primary-icon-size`       | `--button-primary-icon-size`                                                |
| `--form-footer-button-primary-border-radius`   | `--button-primary-border-radius`                                            |
| `--form-footer-button-secondary-height`        | `--button-secondary-height`                                                 |
| `--form-footer-button-secondary-min-width`     | 12rem                                                                       |
| `--form-footer-button-secondary-min-height`    | `--row-size`                                                                |
| `--form-footer-button-secondary-icon-size`     | `--button-secondary-icon-size`                                              |
| `--form-footer-button-secondary-border-radius` | `--button-secondary-border-radius`                                          |
| `--form-footer-button-tertiary-height`         | `--button-tertiary-height`                                                  |
| `--form-footer-button-tertiary-min-width`      | 12rem                                                                       |
| `--form-footer-button-tertiary-min-height`     | `--row-size`                                                                |
| `--form-footer-button-tertiary-icon-size`      | `--button-tertiary-icon-size`                                               |
| `--form-footer-button-tertiary-border-radius`  | `--button-tertiary-border-radius`                                           |
| `--form-section-divider-border`                | `--border-width-1` solid `--color-chrome`                                   |
| `--form-section-divider-margin`                | `--space-0`                                                                 |
| `--form-section-padding-l`                     | `--space-2000` `--space-2000` `--space-3000`                                |
| `--form-section-padding-s`                     | `--space-2000` `--space-1000` `--space-3000`                                |
| `--form-section-row-gap-l`                     | `--space-2000`                                                              |
| `--form-section-row-gap-s`                     | `--space-2000`                                                              |
| `--form-section-column-gap-l`                  | `--space-2000`                                                              |
| `--form-section-column-gap-s`                  | `--space-2000`                                                              |
| `--form-compact-section-padding-l`             | `--space-1000` `--space-2000`                                               |
| `--form-compact-section-padding-s`             | `--space-1000`                                                              |
| `--form-compact-section-row-gap-l`             | `--space-1000`                                                              |
| `--form-compact-section-row-gap-s`             | `--space-1000`                                                              |
| `--form-compact-section-column-gap-l`          | `--space-2000`                                                              |
| `--form-compact-section-column-gap-s`          | `--space-2000`                                                              |
| `--form-section-button-height`                 | `--button-ghost-icon-only-height`                                           |
| `--form-section-button-width`                  | `--button-ghost-icon-only-width`                                            |
| `--form-section-button-min-width`              | `--button-ghost-icon-only-min-width`                                        |
| `--form-section-button-icon-size`              | `--button-ghost-icon-size`                                                  |
| `--form-section-button-border-radius`          | `--button-ghost-border-radius`                                              |
| `--form-expander-header-min-height`            | `--expander-header-min-height`                                              |
| `--form-expander-header-border-radius-inner`   | `--expander-header-border-radius-inner`                                     |
| `--form-expander-header-border-radius-outer`   | `--expander-header-border-radius-outer`                                     |
| `--form-expander-icon-size`                    | `--expander-icon-size`                                                      |
| `--form-expander-icon-wrapper-width`           | `--expander-icon-wrapper-width`                                             |
| `--form-expander-indent-left`                  | `--expander-indent-left`                                                    |
| `--form-expander-indent-right`                 | `--expander-indent-right`                                                   |
| `--form-expander-chevron-size`                 | `--expander-chevron-size`                                                   |
| `--form-expander-chevron-wrapper-width`        | `--expander-chevron-wrapper-width`                                          |
| `--form-expander-chevron-wrapper-height`       | `--expander-chevron-wrapper-height`                                         |
| `--form-expander-text-primary-font-size`       | `--expander-text-primary-font-size`                                         |
| `--form-expander-text-primary-font-weight`     | `--expander-text-primary-font-weight`                                       |
| `--form-expander-text-primary-line-height`     | `--expander-text-primary-line-height`                                       |
| `--form-row-padding`                           | `--space-0` `--space-0125`                                                  |
| `--form-row-text-font-size`                    | `--font-size-label`                                                         |
| `--form-row-text-font-weight`                  | `--font-weight-label`                                                       |
| `--form-row-text-line-height`                  | `--line-height-label`                                                       |
| `--form-row-button-height`                     | 1.5rem                                                                      |
| `--form-row-button-width`                      | `--button-ghost-icon-only-width`                                            |
| `--form-row-button-min-width`                  | `--button-ghost-icon-only-min-width`                                        |
| `--form-row-button-icon-size`                  | `--icon-size-s`                                                             |
| `--form-row-button-border-radius`              | `--button-ghost-border-radius`                                              |
| `--form-index-item-height`                     | `--row-size-dynamic`                                                        |
| `--form-index-item-border`                     | `--region-border`                                                           |
| `--form-index-item-border-radius-inner`        | `--border-radius-0`                                                         |
| `--form-index-item-border-radius-outer`        | `--border-radius-0`                                                         |
| `--form-index-item-outline-offset`             | -2px                                                                        |
| `--form-index-item-padding-l`                  | `--space-0500` `--space-1000`                                               |
| `--form-index-item-padding-s`                  | `--space-0500` `--space-1000`                                               |
| `--form-index-item-gap`                        | `--space-0250`                                                              |
| `--form-index-item-set-gap`                    | `--space-0`                                                                 |
| `--form-index-icon-size-l`                     | `--icon-size-s`                                                             |
| `--form-index-icon-size-s`                     | `--icon-size-s`                                                             |
| `--form-tab-height`                            | `--row-size`                                                                |
| `--form-tab-input-height`                      | `--row-size`                                                                |
| `--form-tab-input-border-radius`               | `--input-border-radius`                                                     |
| `--form-tab-input-border-width`                | `--input-border-width`                                                      |
| `--form-tab-input-border-style`                | `--input-border-style`                                                      |
| `--form-tab-padding`                           | `--space-0` `--space-0875`                                                  |
| `--form-tab-set-gap`                           | `--space-0500`                                                              |
| `--form-tab-gap`                               | `--space-0750`                                                              |
| `--form-tab-max-width`                         | 14rem                                                                       |
| `--form-tab-border-width`                      | `--border-width-0` `--border-width-0` `--border-width-4` `--border-width-0` |
| `--form-tab-border-radius`                     | `--border-radius-0`                                                         |
| `--form-tab-icon-size`                         | `--icon-size-s`                                                             |
| `--form-tab-text-font-size`                    | `--font-size-m`                                                             |
| `--form-tab-text-font-weight`                  | `--font-weight-regular`                                                     |
| `--form-tab-text-line-height`                  | `--line-height-1250`                                                        |
| `--form-tab-navigation-height`                 | `--button-ghost-icon-only-height`                                           |
| `--form-tab-navigation-width`                  | `--button-ghost-icon-only-min-width`                                        |
| `--form-tab-navigation-border`                 | `--button-ghost-border`                                                     |
| `--form-tab-navigation-border-radius`          | `--button-ghost-border-radius`                                              |
| `--form-tab-navigation-outline-offset`         | `--button-ghost-outline-offset`                                             |
| `--form-tab-navigation-icon-size`              | `--button-ghost-icon-size`                                                  |
| `--form-tab-action-height`                     | 3rem                                                                        |
| `--form-tab-action-width`                      | `--button-ghost-icon-only-min-width`                                        |
| `--form-tab-action-border`                     | `--button-ghost-border`                                                     |
| `--form-tab-action-border-radius`              | `--button-ghost-border-radius`                                              |
| `--form-tab-action-outline-offset`             | `--button-ghost-outline-offset`                                             |
| `--form-tab-action-icon-size`                  | `--button-ghost-icon-size`                                                  |

## Color

| Variable name                                            | Default value                                |
|----------------------------------------------------------|----------------------------------------------|
| `--color-form-header-text-primary`                       | `--color-data`                               |
| `--color-form-header-text-secondary`                     | `--color-label`                              |
| `--color-form-header-icon-info`                          | `--color-label`                              |
| `--color-form-header-button-background`                  | `--color-button-ghost-background`            |
| `--color-form-header-button-background-hover`            | `--color-button-ghost-background-hover`      |
| `--color-form-header-button-background-active`           | `--color-button-ghost-background-active`     |
| `--color-form-header-button-background-focus`            | `--color-button-ghost-background-focus`      |
| `--color-form-header-button-icon`                        | `--color-toolbar-button-ghost-icon`          |
| `--color-form-header-button-icon-hover`                  | `--color-toolbar-button-ghost-icon-hover`    |
| `--color-form-header-button-icon-active`                 | `--color-toolbar-button-ghost-icon-active`   |
| `--color-form-header-button-icon-focus`                  | `--color-toolbar-button-ghost-icon-focus`    |
| `--color-form-footer-button-primary-background`          | `--color-button-primary-background`          |
| `--color-form-footer-button-primary-background-hover`    | `--color-button-primary-background-hover`    |
| `--color-form-footer-button-primary-background-active`   | `--color-button-primary-background-active`   |
| `--color-form-footer-button-primary-background-focus`    | `--color-button-primary-background-focus`    |
| `--color-form-footer-button-primary-text`                | `--color-button-primary-text`                |
| `--color-form-footer-button-primary-text-hover`          | `--color-button-primary-text-hover`          |
| `--color-form-footer-button-primary-text-active`         | `--color-button-primary-text-active`         |
| `--color-form-footer-button-primary-text-focus`          | `--color-button-primary-text-focus`          |
| `--color-form-footer-button-primary-icon`                | `--color-button-primary-icon`                |
| `--color-form-footer-button-primary-icon-hover`          | `--color-button-primary-icon-hover`          |
| `--color-form-footer-button-primary-icon-active`         | `--color-button-primary-icon-active`         |
| `--color-form-footer-button-primary-icon-focus`          | `--color-button-primary-icon-focus`          |
| `--color-form-footer-button-secondary-background`        | `--color-button-secondary-background`        |
| `--color-form-footer-button-secondary-background-hover`  | `--color-button-secondary-background-hover`  |
| `--color-form-footer-button-secondary-background-active` | `--color-button-secondary-background-active` |
| `--color-form-footer-button-secondary-background-focus`  | `--color-button-secondary-background-focus`  |
| `--color-form-footer-button-secondary-text`              | `--color-button-secondary-text`              |
| `--color-form-footer-button-secondary-text-hover`        | `--color-button-secondary-text-hover`        |
| `--color-form-footer-button-secondary-text-active`       | `--color-button-secondary-text-active`       |
| `--color-form-footer-button-secondary-text-focus`        | `--color-button-secondary-text-focus`        |
| `--color-form-footer-button-secondary-icon`              | `--color-button-secondary-icon`              |
| `--color-form-footer-button-secondary-icon-hover`        | `--color-button-secondary-icon-hover`        |
| `--color-form-footer-button-secondary-icon-active`       | `--color-button-secondary-icon-active`       |
| `--color-form-footer-button-secondary-icon-focus`        | `--color-button-secondary-icon-focus`        |
| `--color-form-footer-button-tertiary-background`         | `--color-button-tertiary-background`         |
| `--color-form-footer-button-tertiary-background-hover`   | `--color-button-tertiary-background-hover`   |
| `--color-form-footer-button-tertiary-background-active`  | `--color-button-tertiary-background-active`  |
| `--color-form-footer-button-tertiary-background-focus`   | `--color-button-tertiary-background-focus`   |
| `--color-form-footer-button-tertiary-text`               | `--color-button-tertiary-text`               |
| `--color-form-footer-button-tertiary-text-hover`         | `--color-button-tertiary-text-hover`         |
| `--color-form-footer-button-tertiary-text-active`        | `--color-button-tertiary-text-active`        |
| `--color-form-footer-button-tertiary-text-focus`         | `--color-button-tertiary-text-focus`         |
| `--color-form-footer-button-tertiary-icon`               | `--color-button-tertiary-icon`               |
| `--color-form-footer-button-tertiary-icon-hover`         | `--color-button-tertiary-icon-hover`         |
| `--color-form-footer-button-tertiary-icon-active`        | `--color-button-tertiary-icon-active`        |
| `--color-form-footer-button-tertiary-icon-focus`         | `--color-button-tertiary-icon-focus`         |
| `--color-form-section-button-background`                 | `--color-button-ghost-background`            |
| `--color-form-section-button-background-hover`           | `--color-button-ghost-background-hover`      |
| `--color-form-section-button-background-active`          | `--color-button-ghost-background-active`     |
| `--color-form-section-button-background-focus`           | `--color-button-ghost-background-focus`      |
| `--color-form-section-button-icon`                       | `--color-data`                               |
| `--color-form-section-button-icon-hover`                 | `--color-button-ghost-icon-hover`            |
| `--color-form-section-button-icon-active`                | `--color-button-ghost-icon-active`           |
| `--color-form-section-button-icon-focus`                 | `--color-data`                               |
| `--color-form-expander-header-background`                | `--color-expander-header-background`         |
| `--color-form-expander-header-background-hover`          | `--color-expander-header-background-hover`   |
| `--color-form-expander-text-primary`                     | `--color-expander-text-primary`              |
| `--color-form-expander-text-primary-hover`               | `--color-expander-text-primary-hover`        |
| `--color-form-expander-icon`                             | `--color-expander-icon`                      |
| `--color-form-expander-icon-hover`                       | `--color-expander-icon-hover`                |
| `--color-form-expander-chevron`                          | `--color-expander-chevron`                   |
| `--color-form-expander-chevron-hover`                    | `--color-expander-chevron-hover`             |
| `--color-form-expander-button-icon`                      | `--color-expander-button-icon`               |
| `--color-form-expander-button-icon-focus`                | `--color-expander-button-icon-focus`         |
| `--color-form-expander-button-icon-hover`                | `--color-expander-button-icon-hover`         |
| `--color-form-expander-button-icon-active`               | `--color-expander-button-icon-active`        |
| `--color-form-row-text`                                  | `--color-label`                              |
| `--color-form-row-button-background`                     | `--color-button-ghost-background`            |
| `--color-form-row-button-background-hover`               | `--color-button-ghost-background-hover`      |
| `--color-form-row-button-background-active`              | `--color-button-ghost-background-active`     |
| `--color-form-row-button-background-focus`               | `--color-button-ghost-background-focus`      |
| `--color-form-row-button-icon`                           | `--color-data`                               |
| `--color-form-row-button-icon-hover`                     | `--color-button-ghost-icon-hover`            |
| `--color-form-row-button-icon-active`                    | `--color-button-ghost-icon-active`           |
| `--color-form-row-button-icon-focus`                     | `--color-data`                               |
| `--color-form-index-background`                          | transparent                                  |
| `--color-form-index-item-text`                           | `--color-data`                               |
| `--color-form-index-item-background`                     | transparent                                  |
| `--color-form-index-item-text-selected`                  | `--color-data`                               |
| `--color-form-index-item-background-selected`            | `--color-region`                             |
| `--color-form-index-item-border-selected`                | `--color-interactive-background`             |
| `--color-form-index-item-text-hover`                     | `--color-data-grid-foreground-hover`         |
| `--color-form-index-item-background-hover`               | `--color-data-grid-background-hover`         |
| `--color-form-tab-background`                            | transparent                                  |
| `--color-form-tab-text`                                  | `--color-label`                              |
| `--color-form-tab-icon`                                  | `--color-label`                              |
| `--color-form-tab-border`                                | transparent                                  |
| `--color-form-tab-background-hover`                      | `--color-region-hover-background`            |
| `--color-form-tab-text-hover`                            | `--color-region-hover-foreground`            |
| `--color-form-tab-icon-hover`                            | `--color-region-hover-foreground`            |
| `--color-form-tab-border-hover`                          | transparent                                  |
| `--color-form-tab-background-selected`                   | transparent                                  |
| `--color-form-tab-text-selected`                         | `--color-data`                               |
| `--color-form-tab-icon-selected`                         | `--color-data`                               |
| `--color-form-tab-border-selected`                       | `--color-interactive-background`             |
| `--color-form-tab-input-background`                      | `--color-input-background`                   |
| `--color-form-tab-input-border`                          | transparent                                  |
| `--color-form-tab-input-text`                            | `--color-input-text`                         |
| `--color-form-tab-navigation-background`                 | `--color-button-ghost-background`            |
| `--color-form-tab-navigation-background-focus`           | `--color-button-ghost-background-focus`      |
| `--color-form-tab-navigation-background-hover`           | `--color-button-ghost-background-hover`      |
| `--color-form-tab-navigation-background-active`          | `--color-button-ghost-background-active`     |
| `--color-form-tab-navigation-background-disabled`        | `--color-button-ghost-background-disabled`   |
| `--color-form-tab-navigation-border-focus`               | `--color-button-ghost-border-focus`          |
| `--color-form-tab-navigation-border-focus-hover`         | `--color-button-ghost-border-focus-hover`    |
| `--color-form-tab-navigation-border-hover`               | `--color-button-ghost-border-hover`          |
| `--color-form-tab-navigation-border-active`              | `--color-button-ghost-border-active`         |
| `--color-form-tab-navigation-border-disabled`            | `--color-button-ghost-border-disabled`       |
| `--color-form-tab-navigation-icon`                       | `--color-button-ghost-icon`                  |
| `--color-form-tab-navigation-icon-focus`                 | `--color-button-ghost-icon-focus`            |
| `--color-form-tab-navigation-icon-hover`                 | `--color-button-ghost-icon-hover`            |
| `--color-form-tab-navigation-icon-active`                | `--color-button-ghost-icon-active`           |
| `--color-form-tab-navigation-icon-disabled`              | `--color-button-ghost-icon-disabled`         |
| `--color-form-tab-action-background`                     | `--color-button-ghost-background`            |
| `--color-form-tab-action-background-focus`               | `--color-button-ghost-background-focus`      |
| `--color-form-tab-action-background-hover`               | `--color-button-ghost-background-hover`      |
| `--color-form-tab-action-background-active`              | `--color-button-ghost-background-active`     |
| `--color-form-tab-action-background-disabled`            | `--color-button-ghost-background-disabled`   |
| `--color-form-tab-action-border-focus`                   | `--color-button-ghost-border-focus`          |
| `--color-form-tab-action-border-focus-hover`             | `--color-button-ghost-border-focus-hover`    |
| `--color-form-tab-action-border-hover`                   | `--color-button-ghost-border-hover`          |
| `--color-form-tab-action-border-active`                  | `--color-button-ghost-border-active`         |
| `--color-form-tab-action-border-disabled`                | `--color-button-ghost-border-disabled`       |
| `--color-form-tab-action-icon`                           | `--color-label`                              |
| `--color-form-tab-action-icon-focus`                     | `--color-label`                              |
| `--color-form-tab-action-icon-hover`                     | `--color-button-ghost-icon-hover`            |
| `--color-form-tab-action-icon-active`                    | `--color-button-ghost-icon-active`           |
| `--color-form-tab-action-icon-disabled`                  | `--color-button-ghost-icon-disabled`         |
