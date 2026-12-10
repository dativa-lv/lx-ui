import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, inject, nextTick, reactive } from 'vue';
import LxButton from '@/components/Button.vue';
import useShellHotkeys from '@/components/shell/useShellHotkeys';
import useHotkeys from '@/hooks/useHotkeys';

let wrapper;

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

// A nav that is inert while closed, as on small screens
function closedNav() {
  const nav = reactive({ open: false });
  return {
    nav,
    overrides: {
      isNavCollapsed: () => !nav.open,
      openNav: vi.fn(() => {
        nav.open = true;
      }),
    },
    render: (children) => [
      h('button', { id: 'nav-toggle' }),
      h('nav', nav.open ? {} : { inert: '' }, children),
    ],
  };
}

function press(init) {
  window.dispatchEvent(new KeyboardEvent('keydown', { cancelable: true, ...init }));
}

function mountShellHotkeys(props = {}, renderDom = () => null, overrides = {}) {
  const shell = {
    helpClicked: vi.fn(),
    alertsClicked: vi.fn(),
    settingsClicked: vi.fn(),
    navClick: vi.fn(),
    isNavCollapsed: () => false,
    openNav: vi.fn(),
    ...overrides,
  };
  const state = reactive({ alertsKind: 'menu', navItems: null, ...props });
  const Host = defineComponent({
    setup() {
      useShellHotkeys(state, shell);
      return () => h('div', renderDom());
    },
  });
  wrapper = mount(Host, { attachTo: document.body });
  return { shell, state };
}

describe('header buttons', () => {
  test('F1 and Alt+H click the help button', () => {
    const onClick = vi.fn();
    const { shell } = mountShellHotkeys({ hasHelp: true }, () =>
      h('button', { id: 'lx-shell-help-button', onClick })
    );
    press({ key: 'F1', code: 'F1' });
    press({ key: 'h', code: 'KeyH', altKey: true });
    expect(onClick).toHaveBeenCalledTimes(2);
    expect(shell.helpClicked).not.toHaveBeenCalled();
  });

  test('help without a visible button emits the help click', () => {
    const closeMenus = vi.fn();
    const { shell } = mountShellHotkeys({ hasHelp: true }, () => null, { closeMenus });
    press({ key: 'F1', code: 'F1' });
    expect(shell.helpClicked).toHaveBeenCalledTimes(1);
    expect(closeMenus).toHaveBeenCalledTimes(1);
  });

  test('alerts and mega menu click their buttons, Alt+0 opens the settings view', () => {
    const clicks = [];
    const { shell } = mountShellHotkeys(
      { hasAlerts: true, hasMegaMenu: true, hasThemePicker: true },
      () => [
        h('button', { id: 'lx-shell-alerts-button', onClick: () => clicks.push('alerts') }),
        h('button', { id: 'lx-shell-mega-menu-button', onClick: () => clicks.push('megaMenu') }),
        h('button', { id: 'lx-shell-theme-button', onClick: () => clicks.push('a11y') }),
      ]
    );
    press({ key: 'N', code: 'KeyN', altKey: true, shiftKey: true });
    press({ key: 'M', code: 'KeyM', altKey: true, shiftKey: true });
    press({ key: '0', code: 'Digit0', altKey: true });
    expect(clicks).toEqual(['alerts', 'megaMenu']);
    expect(shell.settingsClicked).toHaveBeenCalledTimes(1);
  });

  test('without their buttons, alerts run only as a button kind and Alt+0 opens settings', () => {
    const { shell, state } = mountShellHotkeys({ hasAlerts: true, hasThemePicker: true });
    press({ key: 'N', code: 'KeyN', altKey: true, shiftKey: true });
    expect(shell.alertsClicked).not.toHaveBeenCalled();

    state.alertsKind = 'button';
    press({ key: 'N', code: 'KeyN', altKey: true, shiftKey: true });
    expect(shell.alertsClicked).toHaveBeenCalledTimes(1);

    press({ key: '0', code: 'Digit0', altKey: true });
    expect(shell.settingsClicked).toHaveBeenCalledTimes(1);
  });

  test('a button in the closed nav opens the nav first, then is clicked', async () => {
    const onClick = vi.fn();
    const { overrides, render } = closedNav();
    mountShellHotkeys(
      { hasMegaMenu: true },
      () =>
        render([
          h('div', { class: 'lx-mega-menu-nav-item' }, [
            h('button', { class: 'lx-nav-header-button', onClick }),
          ]),
        ]),
      overrides
    );
    press({ key: 'M', code: 'KeyM', altKey: true, shiftKey: true });
    expect(overrides.openNav).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(onClick).toHaveBeenCalledTimes(1));
  });

  test('nothing runs while a modal is open', () => {
    let modalOpen = true;
    const { shell } = mountShellHotkeys({ hasHelp: true, hasThemePicker: true }, () => null, {
      isModalOpen: () => modalOpen,
    });
    press({ key: 'F1', code: 'F1' });
    press({ key: '0', code: 'Digit0', altKey: true });
    expect(shell.helpClicked).not.toHaveBeenCalled();
    expect(shell.settingsClicked).not.toHaveBeenCalled();

    modalOpen = false;
    press({ key: '0', code: 'Digit0', altKey: true });
    expect(shell.settingsClicked).toHaveBeenCalledTimes(1);
  });

  test('registers only the buttons the shell has, and nothing runs while the header is disabled', async () => {
    const { shell, state } = mountShellHotkeys({ hasHelp: true, headerNavDisable: true });
    const { isRegistered } = useHotkeys();
    expect(isRegistered('help')).toBe(true);
    expect(isRegistered('alerts')).toBe(false);
    press({ key: 'F1', code: 'F1' });
    expect(shell.helpClicked).not.toHaveBeenCalled();

    state.hasHelp = false;
    await nextTick();
    expect(isRegistered('help')).toBe(false);
  });
});

describe('nav items', () => {
  const navItems = [
    { id: 'first', label: 'First', to: { name: 'first' } },
    { id: 'other', label: 'Other', to: { name: 'other' }, type: 'secondary' },
    { id: 'second', label: 'Second', to: { name: 'second' }, type: 'primary' },
  ];

  test('Alt + number clicks primary items first, then secondary ones', () => {
    const clicks = [];
    mountShellHotkeys({ navItems }, () =>
      navItems.map((item) =>
        h('a', { id: `nav-item-${item.id}`, onClick: () => clicks.push(item.id) })
      )
    );
    press({ key: '1', code: 'Digit1', altKey: true });
    press({ key: '2', code: 'Digit2', altKey: true });
    press({ key: '3', code: 'Digit3', altKey: true });
    expect(clicks).toEqual(['first', 'second', 'other']);
    expect(useHotkeys().available.value.find((hk) => hk.name === 'navItem2').label).toBe('Second');
  });

  test('an item without its element emits the nav click', () => {
    const { shell } = mountShellHotkeys({ navItems });
    press({ key: '3', code: 'Digit3', altKey: true });
    expect(shell.navClick).toHaveBeenCalledWith('other');
  });

  test('stops at nine items and registers none while the nav bar is hidden', async () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ id: `i${i}`, label: `Item ${i}` }));
    const { state } = mountShellHotkeys({ navItems: many });
    const { isRegistered } = useHotkeys();
    expect(isRegistered('navItem9')).toBe(true);
    expect(isRegistered('navItem10')).toBe(false);

    state.hideNavBar = true;
    await nextTick();
    expect(isRegistered('navItem1')).toBe(false);
  });

  test('a nested item opens its children and focuses the first one', async () => {
    const nested = [
      {
        id: 'parent',
        label: 'Parent',
        children: [
          { id: 'child', label: 'Child' },
          { id: 'child2', label: 'Child 2' },
        ],
      },
    ];
    const parentClick = vi.fn();
    mountShellHotkeys({ navItems: nested }, () =>
      h('li', { id: 'parent-li' }, [
        h('a', { id: 'nav-item-parent', onClick: parentClick }),
        h('button', {
          class: 'lx-nested-nav-toggle',
          onClick: () => document.getElementById('parent-li').classList.add('lx-nested-nav-open'),
        }),
        h('ul', { class: 'lx-nested-nav' }, [
          h('li', [h('a', { id: 'nav-item-child', href: '#child' })]),
          h('li', [h('a', { id: 'nav-item-child2', href: '#child2' })]),
        ]),
      ])
    );
    press({ key: '1', code: 'Digit1', altKey: true });
    expect(document.getElementById('parent-li').classList.contains('lx-nested-nav-open')).toBe(
      true
    );
    expect(parentClick).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(document.activeElement?.id).toBe('nav-item-child'));
  });

  test('nav item buttons get their keys through lxNavItemHotkey', async () => {
    const NavButtons = defineComponent({
      setup() {
        const navItemHotkey = inject('lxNavItemHotkey');
        return () =>
          navItems.map((item) =>
            h(LxButton, {
              id: `nav-item-${item.id}`,
              label: item.label,
              hotkey: navItemHotkey(item),
              hotkeyDisplayOnly: true,
            })
          );
      },
    });
    mountShellHotkeys({ navItems }, () => h(NavButtons));
    await nextTick();
    const shortcut = (id) => document.getElementById(id).getAttribute('aria-keyshortcuts');
    expect(shortcut('nav-item-first')).toBe('Alt+1');
    expect(shortcut('nav-item-second')).toBe('Alt+2');
    expect(shortcut('nav-item-other')).toBe('Alt+3');

    useHotkeys().enabled.value = false;
    await nextTick();
    expect(shortcut('nav-item-first')).toBeNull();
    useHotkeys().enabled.value = true;
  });

  test('an item in the closed nav is opened without opening the nav', () => {
    const { overrides, render } = closedNav();
    const { shell } = mountShellHotkeys(
      { navItems },
      () => render(navItems.map((item) => h('a', { id: `nav-item-${item.id}` }))),
      overrides
    );
    press({ key: '1', code: 'Digit1', altKey: true });
    expect(shell.navClick).toHaveBeenCalledWith('first');
    expect(overrides.openNav).not.toHaveBeenCalled();
  });

  test('a nested item in a collapsed nav opens the nav before its children', async () => {
    const nested = [{ id: 'parent', label: 'Parent', children: [{ id: 'child', label: 'Child' }] }];
    const { overrides, render } = closedNav();
    mountShellHotkeys(
      { navItems: nested },
      () =>
        render([
          h('li', { id: 'parent-li' }, [
            h('a', { id: 'nav-item-parent' }),
            h('button', {
              class: 'lx-nested-nav-toggle',
              onClick: () =>
                document.getElementById('parent-li').classList.add('lx-nested-nav-open'),
            }),
            h('ul', { class: 'lx-nested-nav' }, [
              h('li', [h('a', { id: 'nav-item-child', href: '#' })]),
            ]),
          ]),
        ]),
      overrides
    );
    press({ key: '1', code: 'Digit1', altKey: true });
    expect(overrides.openNav).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(document.activeElement?.id).toBe('nav-item-child'));
    expect(document.getElementById('parent-li').classList.contains('lx-nested-nav-open')).toBe(
      true
    );
  });
});
