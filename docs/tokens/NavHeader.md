# Nav header

[← Back to Design Tokens](../DesignTokens.md)

Nav header buttons are used in the default shell (`--nav-header-button-*`) and the public shell (`--nav-public-header-button-*`), except the login button, which uses tertiary button styles. The main header button overrides some color tokens to keep its own look; in the public shell, only its border radius, outline offset and state colors (except focus text and icon colors) come from the nav header tokens.

## Layout

| Variable name                                      | Default value                                               |
|----------------------------------------------------|-------------------------------------------------------------|
| `--nav-header-button-border`                       | `--nav-header-button-border-width` solid transparent        |
| `--nav-header-button-border-width`                 | `--button-border-width`                                     |
| `--nav-header-button-border-radius`                | `--button-border-radius`                                    |
| `--nav-header-button-text-font-size`               | `--button-text-font-size`                                   |
| `--nav-header-button-text-font-weight`             | `--button-text-font-weight`                                 |
| `--nav-header-button-text-alignment`               | `--button-text-alignment`                                   |
| `--nav-header-button-text-decoration`              | `--button-text-decoration`                                  |
| `--nav-header-button-alignment`                    | `--button-alignment`                                        |
| `--nav-header-button-gap`                          | `--button-gap`                                              |
| `--nav-header-button-grid-areas`                   | `--button-grid-areas`                                       |
| `--nav-header-button-grid-template-columns`        | `--button-grid-template-columns`                            |
| `--nav-header-button-grid-template-rows`           | `--button-grid-template-rows`                               |
| `--nav-header-button-height`                       | `--button-height`                                           |
| `--nav-header-button-icon-size`                    | `--button-icon-size`                                        |
| `--nav-header-button-min-width`                    | `--button-min-width`                                        |
| `--nav-header-button-outline-offset`               | `--button-outline-offset`                                   |
| `--nav-header-button-padding`                      | `--button-padding`                                          |
| `--nav-header-button-width`                        | `--button-width`                                            |
| `--nav-header-button-icon-only-height`             | `--button-icon-only-height`                                 |
| `--nav-header-button-icon-only-min-width`          | `--button-icon-only-min-width`                              |
| `--nav-header-button-icon-only-padding`            | `--button-icon-only-padding`                                |
| `--nav-header-button-icon-only-width`              | `--button-icon-only-width`                                  |
| `--nav-public-header-button-border`                | `--nav-public-header-button-border-width` solid transparent |
| `--nav-public-header-button-border-width`          | `--button-border-width`                                     |
| `--nav-public-header-button-border-radius`         | `--button-border-radius`                                    |
| `--nav-public-header-button-text-font-size`        | `--button-text-font-size`                                   |
| `--nav-public-header-button-text-font-weight`      | `--button-text-font-weight`                                 |
| `--nav-public-header-button-text-alignment`        | `--button-text-alignment`                                   |
| `--nav-public-header-button-text-decoration`       | `--button-text-decoration`                                  |
| `--nav-public-header-button-alignment`             | `--button-alignment`                                        |
| `--nav-public-header-button-gap`                   | `--button-gap`                                              |
| `--nav-public-header-button-grid-areas`            | `--button-grid-areas`                                       |
| `--nav-public-header-button-grid-template-columns` | `--button-grid-template-columns`                            |
| `--nav-public-header-button-grid-template-rows`    | `--button-grid-template-rows`                               |
| `--nav-public-header-button-height`                | `--button-height`                                           |
| `--nav-public-header-button-icon-size`             | `--button-icon-size`                                        |
| `--nav-public-header-button-min-width`             | `--button-min-width`                                        |
| `--nav-public-header-button-outline-offset`        | `--button-outline-offset`                                   |
| `--nav-public-header-button-padding`               | `--button-padding`                                          |
| `--nav-public-header-button-width`                 | `--button-width`                                            |
| `--nav-public-header-button-icon-only-height`      | `--button-icon-only-height`                                 |
| `--nav-public-header-button-icon-only-min-width`   | `--button-icon-only-min-width`                              |
| `--nav-public-header-button-icon-only-padding`     | `--button-icon-only-padding`                                |
| `--nav-public-header-button-icon-only-width`       | `--button-icon-only-width`                                  |

## Color

| Variable name                                          | Default value                           |
|--------------------------------------------------------|-----------------------------------------|
| `--color-nav-header-button-text`                       | `--color-nav-foreground`                |
| `--color-nav-header-button-background`                 | transparent                             |
| `--color-nav-header-button-text-focus`                 | `--color-nav-foreground`                |
| `--color-nav-header-button-background-focus`           | transparent                             |
| `--color-nav-header-button-border-focus`               | transparent                             |
| `--color-nav-header-button-border-focus-hover`         | transparent                             |
| `--color-nav-header-button-text-active`                | `--color-interactive-active-foreground` |
| `--color-nav-header-button-background-active`          | `--color-nav-hover-background`          |
| `--color-nav-header-button-border-active`              | `--color-nav-hover-background`          |
| `--color-nav-header-button-text-disabled`              | `--color-disabled-foreground`           |
| `--color-nav-header-button-background-disabled`        | transparent                             |
| `--color-nav-header-button-border-disabled`            | transparent                             |
| `--color-nav-header-button-text-hover`                 | `--color-interactive-hover-foreground`  |
| `--color-nav-header-button-background-hover`           | `--color-nav-hover-background`          |
| `--color-nav-header-button-border-hover`               | `--color-nav-hover-background`          |
| `--color-nav-header-button-icon`                       | `--color-nav-foreground`                |
| `--color-nav-header-button-icon-active`                | `--color-interactive-hover-foreground`  |
| `--color-nav-header-button-icon-disabled`              | `--color-disabled-foreground`           |
| `--color-nav-header-button-icon-focus`                 | `--color-nav-foreground`                |
| `--color-nav-header-button-icon-hover`                 | `--color-interactive-hover-foreground`  |
| `--color-nav-public-header-button-text`                | `--color-interactive-background`        |
| `--color-nav-public-header-button-background`          | transparent                             |
| `--color-nav-public-header-button-text-focus`          | `--color-interactive-background`        |
| `--color-nav-public-header-button-background-focus`    | transparent                             |
| `--color-nav-public-header-button-border-focus`        | transparent                             |
| `--color-nav-public-header-button-border-focus-hover`  | transparent                             |
| `--color-nav-public-header-button-text-active`         | `--color-data`                          |
| `--color-nav-public-header-button-background-active`   | `--color-region-2`                      |
| `--color-nav-public-header-button-border-active`       | `--color-region-2`                      |
| `--color-nav-public-header-button-text-disabled`       | `--color-disabled-foreground`           |
| `--color-nav-public-header-button-background-disabled` | transparent                             |
| `--color-nav-public-header-button-border-disabled`     | transparent                             |
| `--color-nav-public-header-button-text-hover`          | `--color-data`                          |
| `--color-nav-public-header-button-background-hover`    | `--color-region-2`                      |
| `--color-nav-public-header-button-border-hover`        | `--color-region-2`                      |
| `--color-nav-public-header-button-icon`                | `--color-data`                          |
| `--color-nav-public-header-button-icon-active`         | `--color-data`                          |
| `--color-nav-public-header-button-icon-disabled`       | `--color-disabled-foreground`           |
| `--color-nav-public-header-button-icon-focus`          | `--color-data`                          |
| `--color-nav-public-header-button-icon-hover`          | `--color-data`                          |

<br/>
Customized values for contrast mode:
<br />
<br />

| Variable name                                        | Contrast mode value                  |
|------------------------------------------------------|--------------------------------------|
| `--color-nav-public-header-button-text-active`       | `--contrast-background`              |
| `--color-nav-public-header-button-background-active` | `--contrast-hover`                   |
| `--color-nav-public-header-button-border-active`     | `--color-button-ghost-border-active` |
| `--color-nav-public-header-button-text-hover`        | `--contrast-background`              |
| `--color-nav-public-header-button-background-hover`  | `--contrast-hover`                   |
| `--color-nav-public-header-button-border-hover`      | `--contrast-hover`                   |
| `--color-nav-public-header-button-icon`              | `--contrast-interactive`             |
| `--color-nav-public-header-button-icon-active`       | `--contrast-background`              |
| `--color-nav-public-header-button-icon-focus`        | `--contrast-interactive`             |
| `--color-nav-public-header-button-icon-hover`        | `--contrast-background`              |
