<script setup>
import { computed, ref, provide, watch, inject } from 'vue';
import { lxDefineAsyncComponent } from '@/utils/dynamicImportUtils';
import { vOnClickOutside } from '@vueuse/components';
import { useWindowSize, useScroll } from '@vueuse/core';

import LxButton from '@/components/Button.vue';
import LxHeaderButtons from '@/components/shell/HeaderButtons.vue';
import { getDisplayTexts } from '@/utils/generalUtils';
import { generateUUID } from '@/utils/stringUtils';
import { shellContextKey, useGlobalSearchPlacement } from '@/components/shell/shellContext';
import useHotkeys, { isHotkeyTarget } from '@/hooks/useHotkeys';
import LxDropDownMenu from '@/components/DropDownMenu.vue';

const LxMegaMenu = lxDefineAsyncComponent(() => import('@/components/shell/MegaMenu.vue'));
const LxGlobalSearchInput = lxDefineAsyncComponent(
  () => import('@/components/shell/GlobalSearchInput.vue')
);

const props = defineProps({
  navItems: {
    type: Array,
    default: null,
  },
  navBarHidden: {
    type: Boolean,
    default: true,
  },
  selectedNavItems: {
    type: Object,
    default: () => ({}),
  },
  headerNavDisable: { type: Boolean, default: false },
  userInfo: { type: Object, default: null },
  hasThemePicker: { type: Boolean, default: false },
  availableThemes: { type: Array, default: () => ['auto', 'light', 'dark', 'contrast'] },
  theme: { type: String, default: 'auto' },
  hasReducedAnimations: { type: Boolean, default: false },
  hasReducedTransparency: { type: Boolean, default: false },
  isTouchSensitive: { type: Boolean, default: false },
  hasLanguagePicker: { type: Boolean, default: false },
  languages: { type: Array, default: () => [] },
  selectedLanguage: { type: Object, default: null },
  layoutMode: { type: String, default: 'default' },

  hasMegaMenu: { type: Boolean, default: false },
  megaMenuItems: { type: Array, default: () => [] },
  megaMenuHasShowAll: { type: Boolean, default: false },
  megaMenuShowAllHref: { type: Object, default: null },
  showPrimaryMegaMenuItems: { type: Boolean, default: true },
  megaMenuGroupDefinitions: { type: Array, default: null },
  selectedMegaMenuItem: { type: String, default: null },
  hasLoginButton: { type: Boolean, default: false },

  hasSpotlight: { type: Boolean, default: false },
  spotlightHasBadge: { type: Boolean, default: true },

  headerButtonsVisibility: { type: Object, default: () => ({}) },

  texts: {
    type: Object,
    required: false,
    default: () => ({}),
  },
});

const textsDefault = {
  defaultBack: 'Atpakaļ',
  languagesTitle: 'Valodu izvēlne',
  close: 'Aizvērt',
  themeLabel: 'Piekļūstamības izvēlne',
  themeTitle: 'Piekļūstamības un noformējuma izvēlne',
  themeAuto: 'Automātisks',
  themeLight: 'Gaišs',
  themeDark: 'Tumšs',
  themeContrast: 'Kontrastains',
  animations: 'Animācijas',
  transparency: 'Caurspīdīgums',
  touchMode: 'Skārienvadība',
  hotkeys: 'Īsinājumtaustiņi',
  hotkeysList: 'Skatīt īsinājumtaustiņus',
  customizeSettings: 'Pielāgot iestatījumus',
  accessibilityTools: 'Piekļūstamības rīki',
  reduceMotionOff: 'Nē',
  reduceMotionOn: 'Jā',
  reduceTransparencyOff: 'Nē',
  reduceTransparencyOn: 'Jā',
  touchModeOff: 'Nē',
  touchModeOn: 'Jā',
  hotkeysOff: 'Nē',
  hotkeysOn: 'Jā',
  showAllLabel: 'Vairāk',
  megaMenuTitle: 'Lietotnes',
  overflowNavItems: 'Atvērt papildu izvēlni',
  scrollUp: 'Atgriezties uz augšu',
  loginButtonLabel: 'Autorizēties',
  loginButtonTitle: 'Pieslēgties sistēmai',
  collapse: 'Sakļaut',
  expand: 'Izvērst',
  spotlight: {
    label: 'Lietotnes ceļvedis',
  },
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxShell'));

const width = ref(useWindowSize().width);
const { inNav: hasGlobalSearch } = useGlobalSearchPlacement();
const insideNavBar = ref(true);
const nestedNavOpen = ref({});
const dropdownRefs = ref([]);

const { y } = useScroll(globalThis);

const navItemsPrimary = computed(() =>
  props.navItems?.filter((item) => !item.type || item.type === 'primary')
);
const navItemsSecondary = computed(() =>
  props.navItems?.filter((item) => item.type === 'secondary')
);
const allNavItems = computed(() => {
  const res = [];
  if (navItemsPrimary.value) {
    res.push(...navItemsPrimary.value);
  }
  if (navItemsSecondary.value) {
    res.push(...navItemsSecondary.value);
  }
  if (res?.length > 7 && props.layoutMode === 'public') return res?.slice(0, 6);
  return res;
});

// Public shell navItem logic:

// 1300 / 256 (default shell nav item width) ≈ 5
// If 5 + 1 (first item is icon-only) navItems, then show all of them
// If 6 + 1 (first item is icon-only) navItems, then show all of them
// If 7 or more navItems, then show only 5 + 1 and overflow menu

const overflowNavItems = computed(() => {
  if (props.layoutMode === 'public') {
    let res = [];
    if (navItemsPrimary.value) {
      res.push(...navItemsPrimary.value);
    }
    if (navItemsSecondary.value) {
      res.push(...navItemsSecondary.value);
    }
    res = res?.slice(6);
    return res?.map((item) => ({
      id: item?.id,
      name: item?.label,
      href: item?.to,
      active: props.selectedNavItems[item?.to?.name],
    }));
  }
  return [];
});

const emits = defineEmits([
  'nav-toggle',
  'update:selected-language',
  'update:theme',
  'update:hasReducedAnimations',
  'update:hasReducedTransparency',
  'update:isTouchSensitive',
  'logInClick',
  'navClick',
  'update:selectedMegaMenuItem',
  'megaMenuShowAllClick',
  'toggleSpotlight',
  'settingsClick',
]);

const shellContext = inject(shellContextKey, {});
const navItemHotkey = inject('lxNavItemHotkey', () => null);
const hotkeys = useHotkeys();
const navPanelRef = ref(null);
const openSearchOnMount = ref(false);

watch(
  () => props.navBarHidden,
  (hidden) => {
    if (hidden) openSearchOnMount.value = false;
  }
);

// A hidden nav is inert, so the hotkey goes through the toggle that opens it
function getSearchTarget() {
  if (props.navBarHidden) return document.getElementById('nav-toggle');
  return navPanelRef.value?.querySelector('.lx-nav-global-search .lx-autocomplete');
}

// The search panel takes the input's width when it opens, so wait for the nav to widen
function openSearchAfterNavOpens() {
  emits('nav-toggle', false);
  setTimeout(() => {
    if (!props.navBarHidden) openSearchOnMount.value = true;
  }, 150);
}

const NAV_SEARCH_ID = 'lx-shell-nav-global-search-input';

function isSearchOpen() {
  return !!document.getElementById(`${NAV_SEARCH_ID}-listbox`);
}

// Goes through the input's own Escape handling
function closeSearch() {
  document
    .getElementById(NAV_SEARCH_ID)
    ?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    );
}

// Registered while the nav is hidden too, so the hotkey does not vanish when the nav closes
watch(
  [hasGlobalSearch, () => shellContext.displayTexts?.value?.globalSearch?.open],
  ([inNav, label], _, onCleanup) => {
    if (!inNav) return;
    const release = hotkeys.register({ id: 'globalSearch', label, target: getSearchTarget });
    const off = hotkeys.on('globalSearch', (detail) => {
      const target = getSearchTarget();
      if (detail.handled || !isHotkeyTarget(target)) return;
      // eslint-disable-next-line no-param-reassign
      detail.handled = true;
      if (props.navBarHidden) openSearchAfterNavOpens();
      else if (!isSearchOpen()) target.click();
      // Closing undoes the opening: the nav too when the hotkey opened it
      else if (openSearchOnMount.value) emits('nav-toggle', true);
      else closeSearch();
    });
    onCleanup(() => {
      off();
      release();
    });
  },
  { immediate: true }
);

function loginClicked() {
  emits('nav-toggle', true);
  emits('logInClick');
}

function toggleNestedNav(itemIndex) {
  nestedNavOpen.value[itemIndex] = !nestedNavOpen.value[itemIndex];
}

function closeNestedNavs() {
  Object.keys(nestedNavOpen.value).forEach((key) => {
    nestedNavOpen.value[key] = false;
  });
}

function closeNestedNavsOnLeave() {
  if (width.value <= 1840 && width.value > 800 && props.layoutMode === 'default') {
    closeNestedNavs();
  }
}

function isChildSelected(item) {
  return item?.children?.some((child) => props.selectedNavItems[child?.to?.name]);
}

function canShowChildren(item) {
  return (!item?.type || item.type === 'primary') && item?.children?.length;
}

// navItems are provided by consuming apps and historically don't always carry an id,
// so a fallback is generated (and cached per item) to avoid duplicate DOM ids.
const navItemIdFallbacks = new WeakMap();
function getNavItemDomId(item) {
  if (item?.id) {
    return `nav-item-${item.id}`;
  }
  if (!navItemIdFallbacks.has(item)) {
    navItemIdFallbacks.set(item, `nav-item-${generateUUID()}`);
  }
  return navItemIdFallbacks.get(item);
}

function getNavItemClasses(item, index) {
  const isPublic = props.layoutMode === 'public';

  const isSelected = props.selectedNavItems[item.to?.name];

  const isNestedNavOpen = isPublic
    ? dropdownRefs.value[index]?.menuOpen
    : nestedNavOpen.value[index];

  return {
    'lx-selected': !!isSelected && !isChildSelected(item),
    'lx-nested-nav-open': !!isNestedNavOpen,
  };
}

watch(width, (newWidth) => {
  if (newWidth <= 1840 && width.value > 800 && props.layoutMode === 'default') {
    closeNestedNavs();
  }
});

function navToggle(ev) {
  const clickTarget = ev?.target;
  const clickedNavToggle = clickTarget instanceof Element && clickTarget.closest('#nav-toggle');
  const clickedInsidePopper = clickTarget instanceof Element && clickTarget.closest('#poppers');

  if (props.navBarHidden || clickedNavToggle || clickedInsidePopper) {
    return;
  }

  emits('nav-toggle', true);
}

const selectedLanguageModel = computed({
  get() {
    return props.selectedLanguage;
  },
  set(value) {
    emits('update:selected-language', value);
  },
});

const themeModel = computed({
  get() {
    return props.theme;
  },
  set(value) {
    if (props.hasThemePicker) {
      emits('update:theme', value);
    }
  },
});

const animationsModel = computed({
  get() {
    return props.hasReducedAnimations;
  },
  set(value) {
    emits('update:hasReducedAnimations', value);
  },
});

const transparencyModel = computed({
  get() {
    return props.hasReducedTransparency;
  },
  set(value) {
    emits('update:hasReducedTransparency', value);
  },
});

const selectedMegaMenuItemModel = computed({
  get() {
    return props.selectedMegaMenuItem;
  },
  set(value) {
    emits('update:selectedMegaMenuItem', value);
  },
});

const touchModeModel = computed({
  get() {
    return props.isTouchSensitive;
  },
  set(value) {
    emits('update:isTouchSensitive', value);
  },
});

const getTabIndex = computed(() => {
  if ((props.layoutMode !== 'default' && props.layoutMode !== 'digives') || width.value > 1840)
    return 0;
  return 2;
});

function navClick(id, parentIndex = null) {
  emits('navClick', id);
  emits('nav-toggle', true);

  if (props.layoutMode === 'default') {
    Object.keys(nestedNavOpen.value).forEach((key) => {
      if (Number(key) !== parentIndex) nestedNavOpen.value[key] = false;
    });
  }
  closeNestedNavsOnLeave();
}

function triggerShowAllClick() {
  emits('megaMenuShowAllClick');
}

function scrollUp() {
  globalThis.scrollTo({
    top: 0,
    behavior: 'smooth',
  });
}

function toggleSpotlight() {
  emits('nav-toggle', true);
  emits('toggleSpotlight');
}

function getNestedNavToggleTooltip(index, item) {
  if (!item || !displayTexts.value) return '';

  const isOpen =
    props.layoutMode === 'public'
      ? dropdownRefs.value[index]?.menuOpen
      : nestedNavOpen.value[index];

  return `${isOpen ? displayTexts.value.collapse : displayTexts.value.expand} "${item.label}"`;
}

const overflowMenu = ref(null);

const closeSignal = inject('closeSignal');

watch(closeSignal, () => {
  overflowMenu?.value?.closeMenu();
  closeNestedNavs();
  dropdownRefs.value.forEach((menu) => menu?.closeMenu());
});

provide('insideNavBar', insideNavBar);
</script>
<template>
  <div
    ref="navPanelRef"
    class="lx-nav-panel"
    v-on-click-outside="navToggle"
    :tabindex="-1"
    @pointerleave="closeNestedNavsOnLeave"
  >
    <div v-if="hasGlobalSearch && !navBarHidden" class="lx-nav-global-search" role="search">
      <LxGlobalSearchInput
        :id="NAV_SEARCH_ID"
        :tabindex="getTabIndex"
        :autoOpen="openSearchOnMount"
        @select="emits('nav-toggle', true)"
        @openDetails="emits('nav-toggle', true)"
      />
    </div>
    <ul class="lx-nav-group">
      <li
        v-for="(item, index) in (props.layoutMode === 'public' ||
          props.layoutMode === 'latvijalv') &&
        width >= 900
          ? allNavItems
          : navItemsPrimary"
        :key="item.label"
        :class="getNavItemClasses(item, index)"
        :style="canShowChildren(item) ? { '--lx-nested-item-count': item.children?.length } : {}"
      >
        <div class="lx-nav-item-wrapper">
          <LxButton
            :id="getNavItemDomId(item)"
            :label="item.label"
            :href="item.to"
            :hotkey="navItemHotkey(item)"
            :icon="
              (((index === 0 && width >= 900) || width < 900) &&
                (props.layoutMode === 'public' || props.layoutMode === 'latvijalv')) ||
              (props.layoutMode !== 'public' && props.layoutMode !== 'latvijalv')
                ? item.icon
                : ''
            "
            :iconSet="item?.iconSet"
            :variant="
              index === 0 &&
              (props.layoutMode === 'public' || props.layoutMode === 'latvijalv') &&
              width >= 900
                ? 'icon-only'
                : 'default'
            "
            :tabindex="getTabIndex"
            @click="navClick(item?.id)"
          />
          <LxButton
            v-if="canShowChildren(item) && props.layoutMode === 'default'"
            :customClass="
              isChildSelected(item)
                ? 'lx-child-selected lx-nested-nav-toggle'
                : 'lx-nested-nav-toggle'
            "
            variant="icon-only"
            :label="getNestedNavToggleTooltip(index, item)"
            :icon="nestedNavOpen[index] ? 'chevron-up' : 'chevron-down'"
            :iconSet="item?.iconSet"
            :tabindex="getTabIndex"
            @click="() => toggleNestedNav(index)"
          />
          <LxDropDownMenu
            :ref="(el) => (dropdownRefs[index] = el)"
            v-else-if="canShowChildren(item) && props.layoutMode === 'public'"
            :id="`lx-shell-nav-${item?.id}-menu`"
            placement="bottom-end"
            :actionDefinitions="
              item?.children?.map((child) => ({
                ...child,
                active: !!selectedNavItems[child?.to?.name],
                icon: null,
              }))
            "
            @actionClick="navClick(item?.id)"
          >
            <LxButton
              variant="icon-only"
              :customClass="
                isChildSelected(item)
                  ? 'lx-child-selected lx-nested-nav-toggle'
                  : 'lx-nested-nav-toggle'
              "
              :label="getNestedNavToggleTooltip(index, item)"
              :icon="dropdownRefs[index]?.menuOpen ? 'chevron-up' : 'chevron-down'"
              :iconSet="item?.iconSet"
              :tabindex="-1"
              @click="() => toggleNestedNav(index)"
            />
          </LxDropDownMenu>
        </div>
        <ul v-if="canShowChildren(item) && props.layoutMode === 'default'" class="lx-nested-nav">
          <li
            v-for="child in item?.children"
            :key="child?.label"
            :class="{ 'lx-selected': selectedNavItems[child?.to?.name] }"
          >
            <LxButton
              :id="getNavItemDomId(child)"
              :label="child?.label"
              :href="child?.to"
              :tabindex="nestedNavOpen[index] ? getTabIndex : -1"
              @click="() => navClick(child?.id, index)"
            />
          </li>
        </ul>
      </li>

      <li
        v-if="props.layoutMode === 'public' && overflowNavItems?.length > 1 && width >= 900"
        class="lx-nav-item-overflow"
        :class="[
          { 'lx-selected': overflowNavItems?.some((item) => selectedNavItems[item?.href?.name]) },
        ]"
      >
        <LxDropDownMenu
          id="lx-shell-nav-overflow-menu"
          ref="overflowMenu"
          :actionDefinitions="overflowNavItems"
          @action-click="(id) => navClick(id)"
        >
          <LxButton
            id="lx-shell-nav-overflow-button"
            icon="overflow-menu"
            :label="displayTexts?.overflowNavItems"
            variant="icon-only"
            tabindex="-1"
          />
        </LxDropDownMenu>
      </li>

      <LxHeaderButtons
        :mode="layoutMode"
        :hasNavBar="true"
        :overflow-tabindex="getTabIndex"
        :header-nav-disable="headerNavDisable"
        :has-language-picker="hasLanguagePicker"
        :languages="languages"
        :has-theme-picker="hasThemePicker"
        :available-themes="availableThemes"
        :has-spotlight="hasSpotlight"
        :spotlight-has-badge="spotlightHasBadge"
        :headerButtonsVisibility="headerButtonsVisibility"
        v-model:selectedLanguage="selectedLanguageModel"
        v-model:theme="themeModel"
        v-model:hasReducedAnimations="animationsModel"
        v-model:hasReducedTransparency="transparencyModel"
        v-model:isTouchSensitive="touchModeModel"
        :texts="displayTexts"
        @toggleSpotlight="toggleSpotlight"
        @settingsClick="emits('settingsClick')"
      />
    </ul>

    <ul
      v-if="(props.layoutMode !== 'public' && props.layoutMode !== 'latvijalv') || width < 900"
      class="lx-nav-group"
    >
      <li
        v-for="item in navItemsSecondary"
        :key="item.label"
        :class="[{ 'lx-selected': selectedNavItems[item.to?.name] }]"
      >
        <div class="lx-nav-item-wrapper">
          <LxButton
            :id="getNavItemDomId(item)"
            :label="item.label"
            :href="item.to"
            :hotkey="navItemHotkey(item)"
            :icon="item.icon"
            :iconSet="item?.iconSet"
            :tabindex="getTabIndex"
            @click="navClick(item?.id)"
          />
        </div>
      </li>
      <li
        v-if="props.hasMegaMenu && !headerButtonsVisibility.megaMenu"
        class="lx-mega-menu-nav-item lx-mega-menu"
      >
        <LxMegaMenu
          :items="megaMenuItems"
          :groupDefinitions="megaMenuGroupDefinitions"
          :hasShowAll="megaMenuHasShowAll"
          :showAllHref="megaMenuShowAllHref"
          :showPrimaryMegaMenuItems="showPrimaryMegaMenuItems"
          :texts="displayTexts"
          :disabled="headerNavDisable"
          buttonVariant="default"
          :tabindex="getTabIndex"
          v-model:selectedMegaMenuItem="selectedMegaMenuItemModel"
          @mega-menu-show-all-click="triggerShowAllClick"
        />
      </li>
      <li
        v-if="props.hasLoginButton && !userInfo && !headerButtonsVisibility.login"
        class="lx-login-button-nav-item lx-login-button"
      >
        <div class="lx-nav-item-wrapper">
          <LxButton
            id="lx-shell-login-button"
            customClass="lx-header-button"
            :kind="'ghost'"
            icon="login"
            :disabled="headerNavDisable"
            :label="displayTexts.loginButtonLabel"
            :title="displayTexts.loginButtonTitle"
            :tabindex="getTabIndex"
            @click="loginClicked"
          />
        </div>
      </li>
    </ul>
  </div>
  <LxButton
    v-if="layoutMode === 'public' && y > 120 && width > 900"
    id="lx-shell-scroll-up-button"
    icon="scroll-up"
    kind="ghost"
    customClass="scroll-up-button"
    variant="icon-only"
    :label="displayTexts.scrollUp"
    @click="scrollUp()"
  />
</template>
