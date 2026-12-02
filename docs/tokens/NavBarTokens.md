# LxNavBar

[← Back to Design Tokens](../DesignTokens.md)

## Layout

| Variable name                             | Default value                                                |
|-------------------------------------------|--------------------------------------------------------------|
| `--nav-item-alignment`                    | left                                                         |
| `--nav-item-border`                       | `--nav-item-border-width` solid transparent                  |
| `--nav-item-border-width`                 | `--border-width-2`                                           |
| `--nav-item-border-radius`                | `--border-radius-0`                                          |
| `--nav-item-text-font-size`               | inherit                                                      |
| `--nav-item-text-font-weight`             | `--font-weight-interactive`                                  |
| `--nav-item-text-alignment`               | left                                                         |
| `--nav-item-text-decoration`              | none                                                         |
| `--nav-item-gap`                          | `--space-0750`                                               |
| `--nav-item-grid-areas`                   | 'icon content'                                               |
| `--nav-item-grid-template-columns`        | auto 1fr                                                     |
| `--nav-item-grid-template-rows`           | 1fr                                                          |
| `--nav-item-height`                       | `--row-size`                                                 |
| `--nav-item-icon-size`                    | `--icon-size-m`                                              |
| `--nav-item-min-width`                    | `--row-size`                                                 |
| `--nav-item-outline-offset`               | -2px                                                         |
| `--nav-item-padding`                      | `--space-0` calc(`--space-0750` - `--nav-item-border-width`) |
| `--nav-item-width`                        | 100%                                                         |
| `--nav-public-item-alignment`             | center                                                       |
| `--nav-public-item-border`                | `--nav-public-item-border-width`                             |
| `--nav-public-item-border-width`          | `--border-width-0`                                           |
| `--nav-public-item-border-radius`         | `--border-radius-0`                                          |
| `--nav-public-item-text-font-size`        | inherit                                                      |
| `--nav-public-item-text-font-weight`      | `--font-weight-interactive`                                  |
| `--nav-public-item-text-alignment`        | center                                                       |
| `--nav-public-item-text-decoration`       | none                                                         |
| `--nav-public-item-gap`                   | `--space-0750`                                               |
| `--nav-public-item-grid-areas`            | 'content'                                                    |
| `--nav-public-item-grid-template-columns` | 1fr                                                          |
| `--nav-public-item-grid-template-rows`    | 1fr                                                          |
| `--nav-public-item-height`                | calc(`--row-size` - 1.35px)                                  |
| `--nav-public-item-icon-size`             | `--icon-size-m`                                              |
| `--nav-public-item-min-width`             | `--row-size`                                                 |
| `--nav-public-item-outline-offset`        | -2px                                                         |
| `--nav-public-item-padding`               | `--space-0` calc(`--space-1000` - `--border-width-2`)        |
| `--nav-public-item-width`                 | auto                                                         |
| `--nav-header-divider-border`             | `--border-width-1` solid `--color-nav-foreground`            |
| `--nav-header-divider-height`             | 2rem                                                         |

## Color

| Variable name                                 | Default value                                       |
|-----------------------------------------------|-----------------------------------------------------|
| `--color-nav-item-text`                       | #111                                                |
| `--color-nav-item-background`                 | transparent                                         |
| `--color-nav-item-text-hover`                 | `--color-interactive-hover-foreground`              |
| `--color-nav-item-border-hover`               | transparent                                         |
| `--color-nav-item-background-focus`           | transparent                                         |
| `--color-nav-item-text-focus`                 | #111                                                |
| `--color-nav-item-border-focus`               | transparent                                         |
| `--color-nav-item-border-focus-hover`         | `--color-background`                                |
| `--color-nav-item-text-active`                | `--color-interactive-active-foreground`             |
| `--color-nav-item-background-active`          | `--color-interactive-active-background`             |
| `--color-nav-item-border-active`              | `--color-background`                                |
| `--color-nav-item-icon-active`                | `--color-interactive-active-foreground`             |
| `--color-nav-item-icon-focus`                 | #111                                                |
| `--color-nav-item-background-hover`           | `--color-interactive-hover-background`              |
| `--color-nav-item-icon`                       | #111                                                |
| `--color-nav-item-icon-hover`                 | `--color-interactive-hover-foreground`              |
| `--color-nav-item-text-disabled`              | `--color-disabled-foreground`                       |
| `--color-nav-item-background-disabled`        | transparent                                         |
| `--color-nav-item-border-disabled`            | transparent                                         |
| `--color-nav-item-icon-disabled`              | `--color-disabled-foreground`                       |
| `--color-nav-item-icon-selected`              | #111                                                |
| `--color-nav-item-text-selected`              | #111                                                |
| `--color-nav-item-background-selected`        | `--color-highlight`                                 |
| `--color-nav-item-border-selected`            | transparent transparent transparent `--color-brand` |
| `--color-nav-public-item-text`                | `--color-nav-foreground`                            |
| `--color-nav-public-item-background`          | transparent                                         |
| `--color-nav-public-item-text-hover`          | `--color-nav-foreground`                            |
| `--color-nav-public-item-background-hover`    | `--color-nav-hover-background`                      |
| `--color-nav-public-item-border-hover`        | transparent                                         |
| `--color-nav-public-item-background-focus`    | transparent                                         |
| `--color-nav-public-item-text-focus`          | `--color-nav-foreground`                            |
| `--color-nav-public-item-border-focus`        | transparent                                         |
| `--color-nav-public-item-border-focus-hover`  | transparent                                         |
| `--color-nav-public-item-text-active`         | `--color-interactive-active-foreground`             |
| `--color-nav-public-item-background-active`   | `--color-interactive-active-background`             |
| `--color-nav-public-item-border-active`       | `--color-background`                                |
| `--color-nav-public-item-icon-active`         | `--color-interactive-active-foreground`             |
| `--color-nav-public-item-icon-focus`          | `--color-nav-foreground`                            |
| `--color-nav-public-item-icon`                | `--color-nav-foreground`                            |
| `--color-nav-public-item-icon-hover`          | `--color-nav-foreground`                            |
| `--color-nav-public-item-text-disabled`       | `--color-disabled-foreground`                       |
| `--color-nav-public-item-background-disabled` | transparent                                         |
| `--color-nav-public-item-border-disabled`     | transparent                                         |
| `--color-nav-public-item-icon-disabled`       | `--color-disabled-foreground`                       |

<br/>
Customized values for dark mode:
<br />
<br />

| Variable name                    | Dark mode value |
|----------------------------------|-----------------|
| `--color-nav-item-text`          | #eee            |
| `--color-nav-item-icon`          | #eee            |
| `--color-nav-item-text-focus`    | #eee            |
| `--color-nav-item-icon-focus`    | #eee            |
| `--color-nav-item-icon-selected` | #eee            |
| `--color-nav-item-text-selected` | #eee            |

<br/>
Customized values for contrast mode:
<br />
<br />

| Variable name                          | Contrast mode value     |
|----------------------------------------|-------------------------|
| `--color-nav-item-text`                | `--contrast-foreground` |
| `--color-nav-item-icon`                | `--contrast-foreground` |
| `--color-nav-item-text-focus`          | `--contrast-foreground` |
| `--color-nav-item-icon-focus`          | `--contrast-foreground` |
| `--color-nav-item-background-selected` | `--contrast-foreground` |
| `--color-nav-public-item-text-hover`   | `--contrast-background` |
| `--color-nav-public-item-icon-hover`   | `--contrast-background` |
