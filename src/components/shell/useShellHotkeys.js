// LxShell's own hotkeys: header buttons and Alt + 1…9 for nav items. See docs/Hotkeys.md
import { computed, getCurrentInstance, nextTick, provide, watch } from 'vue';
import useHotkeys, { isHotkeyTarget } from '@/hooks/useHotkeys';
import { getNavHotkeyName } from '@/utils/hotkeyUtils';

const NAV_HOTKEY_COUNT = 9;

const BUTTON_SELECTORS = {
  help: '#lx-shell-help-button',
  alerts: '#lx-shell-alerts-button',
  megaMenu: '#lx-shell-mega-menu-button, .lx-mega-menu-nav-item .lx-nav-header-button',
};

function findVisible(selector) {
  if (typeof document === 'undefined') return null;
  return [...document.querySelectorAll(selector)].find(isHotkeyTarget) ?? null;
}

function isActive(el) {
  return Boolean(el?.isConnected && !el.closest('[inert]'));
}

const NAV_SELECTOR = 'nav, .lx-nav-panel';
const NAV_TOGGLE_SELECTOR = '#nav-toggle';

function whenShown(getEl, run, tries = 10) {
  requestAnimationFrame(() => {
    const el = getEl();
    if (el && isHotkeyTarget(el)) run(el);
    else if (tries > 1) setTimeout(() => whenShown(getEl, run, tries - 1), 50);
  });
}

function focusWhenShown(getEl) {
  whenShown(getEl, (el) => el.focus());
}

/**
 * @param {object} props LxShell props
 * @param {{ helpClicked: () => void, alertsClicked: () => void, settingsClicked: () => void, navClick: (id: string) => void, isNavCollapsed: () => boolean, openNav: () => void, isModalOpen?: () => boolean, closeMenus?: () => void }} shell
 */
export default function useShellHotkeys(props, shell) {
  const hotkeys = useHotkeys();
  const router = getCurrentInstance()?.appContext.config.globalProperties.$router;

  // A closed nav is inert, so what is in it is reached by opening the nav first
  function isInClosedNav(el) {
    return Boolean(
      el?.closest(NAV_SELECTOR) &&
      !isHotkeyTarget(el) &&
      shell.isNavCollapsed() &&
      findVisible(NAV_TOGGLE_SELECTOR)
    );
  }

  function findInClosedNav(selector) {
    if (typeof document === 'undefined') return null;
    return [...document.querySelectorAll(selector)].find(isInClosedNav) ?? null;
  }

  function claim(detail) {
    // The page behind a modal is inert, so its hotkeys wait until the modal closes
    if (detail.handled || props.headerNavDisable || shell.isModalOpen?.()) return false;
    // eslint-disable-next-line no-param-reassign
    detail.handled = true;
    return true;
  }

  // Clicks the shell's own button, so every shell mode behaves as on a click
  // `closesMenus` for buttons that open a modal, so no menu is left over it
  function useButtonHotkey(name, isShown, getFallback = () => null, { closesMenus = false } = {}) {
    watch(
      [isShown, () => Boolean(getFallback())],
      ([shown, hasFallback], _, onCleanup) => {
        if (!shown) return;
        const selector = BUTTON_SELECTORS[name];
        const target = hasFallback
          ? undefined
          : () =>
              findVisible(selector) ||
              (findInClosedNav(selector) ? findVisible(NAV_TOGGLE_SELECTOR) : null);
        onCleanup(hotkeys.register({ name, target }));
        onCleanup(
          hotkeys.on(name, (detail) => {
            const button = findVisible(selector);
            const inNav = button ? null : findInClosedNav(selector);
            const fallback = getFallback();
            if (!button && !inNav && !fallback) return;
            if (!claim(detail)) return;
            if (closesMenus) shell.closeMenus?.();
            if (button) button.click();
            else if (inNav) {
              shell.openNav();
              whenShown(
                () => findVisible(selector),
                (el) => el.click()
              );
            } else fallback();
          })
        );
      },
      { immediate: true }
    );
  }

  useButtonHotkey(
    'help',
    () => props.hasHelp,
    () => shell.helpClicked,
    { closesMenus: true }
  );
  useButtonHotkey(
    'alerts',
    () => props.hasAlerts,
    () => (props.alertsKind === 'button' ? shell.alertsClicked : null)
  );
  useButtonHotkey('megaMenu', () => props.hasMegaMenu);

  // Opens the accessibility settings view (`settingsClick`), not the header menu
  watch(
    () => props.hasThemePicker,
    (shown, _, onCleanup) => {
      if (!shown) return;
      onCleanup(hotkeys.register('accessibilitySettings'));
      onCleanup(
        hotkeys.on('accessibilitySettings', (detail) => {
          if (claim(detail)) shell.settingsClicked();
        })
      );
    },
    { immediate: true }
  );

  const navHotkeyItems = computed(() => {
    if (props.hideNavBar || !props.navItems) return [];
    const primary = props.navItems.filter((item) => !item?.type || item.type === 'primary');
    const secondary = props.navItems.filter((item) => item?.type === 'secondary');
    return [...primary, ...secondary].slice(0, NAV_HOTKEY_COUNT);
  });

  // For the nav bars' key tips and aria-keyshortcuts, the shell runs them
  provide('lxNavItemHotkey', (item) => {
    const index = navHotkeyItems.value.findIndex(
      (navItem) => navItem === item || (item?.id && navItem?.id === item.id)
    );
    return index === -1 ? null : { name: getNavHotkeyName(index + 1), displayOnly: true };
  });

  function openNested(item, el) {
    const wrapper = el.closest('li');
    const firstChild = () =>
      (item.children[0]?.id && document.getElementById(`nav-item-${item.children[0].id}`)) ||
      wrapper?.querySelector('.lx-nested-nav a, .lx-nested-nav button') ||
      document.querySelector('#poppers [role="menuitem"]');
    const toggle = wrapper?.querySelector('.lx-nested-nav-toggle');
    if (!toggle) return false;
    const isOpen = wrapper.classList.contains('lx-nested-nav-open');
    if (!isOpen) toggle.click();
    focusWhenShown(firstChild);
    return true;
  }

  function runNavItem(item) {
    const el = item.id ? document.getElementById(`nav-item-${item.id}`) : null;
    if (el && !isActive(el) && !isInClosedNav(el)) return;

    // Nested items are only shown in an open nav, a collapsed one would stay half open
    if (item.children?.length && el) {
      if (shell.isNavCollapsed()) {
        shell.openNav();
        nextTick(() =>
          whenShown(
            () => el,
            () => openNested(item, el)
          )
        );
        return;
      }
      if (openNested(item, el)) return;
    }

    if (el && isActive(el)) {
      el.click();
      return;
    }
    if (item.to && router) router.push(item.to);
    shell.navClick(item.id);
  }

  watch(
    navHotkeyItems,
    (items, _, onCleanup) => {
      items.forEach((item, index) => {
        const name = getNavHotkeyName(index + 1);
        onCleanup(hotkeys.register({ name, keys: ['alt', String(index + 1)], label: item.label }));
        onCleanup(
          hotkeys.on(name, (detail) => {
            if (claim(detail)) runNavItem(item);
          })
        );
      });
    },
    { immediate: true }
  );
}
