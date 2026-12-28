<script setup>
import { computed, ref, watch, nextTick, onMounted, provide } from 'vue';
import { useScroll, useWindowSize } from '@vueuse/core';

import LxButton from '@/components/Button.vue';
import LxIcon from '@/components/Icon.vue';
import LxHeaderButtons from '@/components/shell/HeaderButtons.vue';
import LxModal from '@/components/Modal.vue';
import LxList from '@/components/list/List.vue';
import LxBadge from '@/components/Badge.vue';
import { getDisplayTexts } from '@/utils/generalUtils';

const props = defineProps({
  mode: { type: String, default: 'default' },
  systemNameShort: { type: String, default: null },
  systemNameFull: { type: String, default: null },
  systemSubheader: { type: String, default: null },
  pageLabel: { type: String, default: null },
  userInfo: { type: Object, default: null }, // firstName, lastName, description, role, institution
  hasAvatar: { type: Boolean, default: false },
  avatarKind: { type: String, default: null }, // default, initials
  kind: { type: String, default: 'default' }, // 'default', 'public', 'latvijalv'
  alternativeProfilesInfo: { type: Array, default: null },
  selectedAlternativeProfile: { type: Object, default: null },
  contextPersonsInfo: { type: Array, default: () => [] },
  selectedContextPerson: { type: Object, default: null },
  navItems: { type: Array, default: null },
  navBarSwitch: { type: Boolean, default: true },
  hideNavBar: { type: Boolean, default: false },
  showBackButton: { type: Boolean, default: false },
  backLabel: { type: String, required: false, default: null },
  backPath: { type: [Object, String], required: false, default: null },
  hasLanguagePicker: { type: Boolean, default: false },
  languages: { type: Array, default: () => [] },
  selectedLanguage: { type: Object, default: null },
  systemIcon: { type: String, default: null },
  hasLoginButton: { type: Boolean, default: false },

  hasThemePicker: { type: Boolean, default: false },
  availableThemes: { type: Array, default: () => ['auto', 'light', 'dark'] },
  theme: { type: String, default: 'auto' },
  hasReducedAnimations: { type: Boolean, default: false },
  hasReducedTransparency: { type: Boolean, default: false },
  isTouchSensitive: { type: Boolean, default: false },
  hasAlerts: { type: Boolean, default: false },
  alertsKind: { type: String, default: 'menu' },
  clickSafeAlerts: { type: Boolean, default: false },
  alerts: { type: Array, default: () => [] },
  alertCount: { type: Number, default: null },
  alertLevel: { type: String, default: null },
  hasHelp: { type: Boolean, default: false },
  environment: { type: Object, default: () => ({}) },
  headerNavDisable: { type: Boolean, default: false },
  breadcrumbs: {
    type: Array,
    required: false,
    default: () => [], // { to: '{ name: 'aaa'}', label: 'Home' }],
  },
  homePath: {
    type: [Object, String],
    default: () => {
      'home';
    },
  },

  hasMegaMenu: { type: Boolean, default: false },
  megaMenuItems: { type: Array, default: () => [] },
  megaMenuHasShowAll: { type: Boolean, default: false },
  megaMenuShowAllHref: { type: Object, default: null },
  showPrimaryMegaMenuItems: { type: Boolean, default: true },
  megaMenuGroupDefinitions: { type: Array, default: null },
  selectedMegaMenuItem: { type: String, default: null },

  hasCustomButton: { type: Boolean, default: false },
  customButtonIcon: { type: String, default: null },
  customButtonBadge: { type: String, default: null },
  customButtonBadgeType: { type: String, default: 'default' },
  customButtonBadgeIcon: { type: String, default: null },
  customButtonOpened: { type: Boolean, default: false },
  customButtonBlink: { type: Boolean, default: false },
  customButtonKind: { type: String, default: 'dropdown' }, // 'button' or 'dropdown'

  hasSpotlight: { type: Boolean, default: false },
  spotlightHasBadge: { type: Boolean, default: true },

  showIdleBadge: { type: Boolean, default: false },
  secondsToLive: { type: Number, default: null },

  headerButtonsVisibility: { type: Object, default: () => ({}) },

  texts: { type: Object, default: () => ({}) },
});

const textsDefault = {
  defaultBack: 'Atpakaļ',
  logOut: 'Iziet',
  openAlerts: 'Atvērt sarakstu',
  noAlerts: 'Nav paziņojumu',
  openNavbar: 'Atvērt izvēlni',
  helpTitle: 'Palīdzība',
  alertsTitle: 'Paziņojumi',
  languagesTitle: 'Valodu izvēlne',
  close: 'Aizvērt',
  contextPersonsLabel: 'Izvēlieties konteksta personu',
  alternativeProfilesLabel: 'Izvēlieties alternatīvu profilu',
  contextPersonsButtonLabel: 'Konteksta personas',
  alternativeProfilesButtonLabel: 'Alternatīvie profili',
  themeLabel: 'Piekļūstamības izvēlne',
  themeTitle: 'Piekļūstamības un noformējuma izvēlne',
  themeAuto: 'Automātisks',
  themeLight: 'Gaišs',
  themeDark: 'Tumšs',
  themeContrast: 'Kontrastains',
  animations: 'Animācijas',
  transparency: 'Caurspīdīgums',
  fonts: 'Iekārtas fonti',
  touchMode: 'Skārienvadība',
  hotkeys: 'Īsinājumtaustiņi',
  hotkeysList: 'Skatīt īsinājumtaustiņus',
  customizeSettings: 'Pielāgot iestatījumus',
  accessibilityTools: 'Piekļūstamības rīki',
  reduceMotionOff: 'Nē',
  reduceMotionOn: 'Jā',
  reduceTransparencyOff: 'Nē',
  reduceTransparencyOn: 'Jā',
  systemFontsOff: 'Nē',
  systemFontsOn: 'Jā',
  touchModeOff: 'Nē',
  touchModeOn: 'Jā',
  hotkeysOff: 'Nē',
  hotkeysOn: 'Jā',
  showAllLabel: 'Vairāk',
  megaMenuTitle: 'Lietotnes',
  userMenuTitle: 'Lietotāja izvēlne',
  customButton: 'Pielāgojamā poga',
  loginButtonLabel: 'Autorizēties',
  loginButtonTitle: 'Pieslēgties sistēmai',
  collapse: 'Sakļaut',
  expand: 'Izvērst',
  spotlight: {
    label: 'Lietotnes ceļvedis',
  },
  badgeTypes: {
    default: 'informatīvs paziņojums',
    info: 'informatīvs paziņojums',
    warning: 'brīdinājums',
    success: 'sekmīgs paziņojums',
    error: 'svarīgs paziņojums',
  },
  idleBadge: {
    minutesSingular: 'minūtes',
    minutes11: 'minūtes',
    minutesPluralEndsWith1: 'minūtes',
    minutesPlural: 'minūtēm',
    secondsSingular: 'sekundes',
    seconds11: 'sekundēm',
    secondsPluralEndsWith1: 'sekundes',
    secondsPlural: 'sekundēm',
    sessionEndingIn: 'Sesija beigsies pēc',
    and: 'un',
    timeCountdown: 'Laika atskaite',
  },
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxShell'));

const { y } = useScroll(globalThis);

const { width } = useWindowSize();

const emits = defineEmits([
  'nav-toggle',
  'go-home',
  'log-out',
  'go-back',
  'languageChange',
  'alert-item-click',
  'logInClick',
  'alerts-click',
  'help-click',
  'megaMenuShowAllClick',
  'contextPersonChange',
  'update:selected-context-person',
  'alternativeProfileChange',
  'update:selected-language',
  'update:selected-alternative-profile',
  'update:theme',
  'update:hasReducedAnimations',
  'update:hasReducedTransparency',
  'update:isTouchSensitive',
  'update:selectedMegaMenuItem',
  'update:customButtonOpened',
  'update:headerButtonsVisibility',
  'customButtonClick',
  'toggleSpotlight',
  'settingsClick',
]);

const alternativeProfilesModal = ref();
const contextPersonModal = ref();
const insideHeader = ref(true);

const modalActionDefinitions = ref([
  {
    id: 'close',
    name: displayTexts.value.close,
    kind: 'secondary',
  },
]);

const navToggle = () => {
  emits('nav-toggle', !props.navBarSwitch);
};

const goHome = () => {
  emits('go-home', props.homePath);
};

const goBackLabel = computed(() => {
  if (props.breadcrumbs.length === 1) {
    return props.breadcrumbs[0]?.label;
  }
  return props.backLabel ? props.backLabel : displayTexts.value.defaultBack;
});

const goBackPath = computed(() => {
  if (props.breadcrumbs.length === 1) {
    return props.breadcrumbs[0]?.to;
  }
  return props.backPath ? props.backPath : -1;
});

function goBack() {
  if (goBackPath.value) {
    emits('go-back', goBackPath.value);
    return;
  }
  emits('go-back', -1);
}

function logOut() {
  emits('log-out');
}

function languageChange(locale) {
  emits('languageChange', locale);
}

function helpClicked() {
  emits('help-click');
}

function alertsClicked() {
  emits('alerts-click');
}

function alertItemClicked(alert) {
  emits('alert-item-click', alert);
}

function logInClicked() {
  emits('logInClick');
}

function scrollUp() {
  globalThis.scrollTo({
    top: 0,
    behavior: 'smooth',
  });
}

const envMap = {
  local: 'loc',
  development: 'dev',
  staging: 'test',
  preproduction: 'preprod',
  production: 'prod',
};

const envLabel = computed(() => ({
  id: props.environment?.environment,
  name: envMap[props.environment?.environment?.toLowerCase()],
}));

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

const touchModeModel = computed({
  get() {
    return props.isTouchSensitive;
  },
  set(value) {
    emits('update:isTouchSensitive', value);
  },
});

const selectedLanguageModel = computed({
  get() {
    return props.selectedLanguage;
  },
  set(value) {
    emits('update:selected-language', value);
  },
});

function openAlternativeProfilesModal() {
  alternativeProfilesModal.value.open();
}

function openContextPersonModal() {
  contextPersonModal.value.open();
}

const selectedContextPersonModel = computed({
  get() {
    return props.selectedContextPerson;
  },
  set(value) {
    const res = {
      id: value,
      name: value,
    };
    emits('update:selected-context-person', res);
  },
});

const contextPersonComputed = computed(() => {
  if (props.contextPersonsInfo) {
    const defaultUser = {
      id: 'defaultUser',
      clickable: true,
      category: '',
      firstName: props.userInfo?.firstName,
      lastName: props.userInfo?.lastName,
      description: props.userInfo?.description,
      institution: props.userInfo?.institution,
      icon: 'user',
    };
    const temp = [
      defaultUser,
      ...props.contextPersonsInfo.map((item) => ({
        ...item,
        clickable: true,
        category: item?.id === selectedContextPersonModel.value?.id ? 'blue' : '',
        icon: item?.id === selectedContextPersonModel.value?.id ? 'selected' : '',
      })),
    ];
    return temp;
  }
  return [];
});

const selectedAlternativeProfileModel = computed({
  get() {
    if (!props.selectedAlternativeProfile && props.alternativeProfilesInfo) {
      return props.alternativeProfilesInfo[0];
    }
    return props.selectedAlternativeProfile;
  },
  set(value) {
    const res = {
      id: value,
      name: value,
    };

    emits('update:selected-alternative-profile', res);
  },
});

watch(selectedContextPersonModel, (newValue) => {
  emits('contextPersonChange', newValue);
});

watch(selectedAlternativeProfileModel, (newValue) => {
  emits('alternativeProfileChange', newValue);
});

function triggerShowAllClick() {
  emits('megaMenuShowAllClick');
}
const tempSelectedAlternativeProfileModel = ref(selectedAlternativeProfileModel.value);
const tempSelectedContextPersonModel = ref(selectedContextPersonModel.value);

function switchAlternativeProfile(_, { itemId: rowId } = {}) {
  tempSelectedAlternativeProfileModel.value = props.alternativeProfilesInfo?.find(
    (item) => item.id === rowId
  );
  emits('update:selected-alternative-profile', tempSelectedAlternativeProfileModel.value);
  alternativeProfilesModal.value.close();
}
function switchContextPerson(_, { itemId: rowId } = {}) {
  tempSelectedContextPersonModel.value = props.contextPersonsInfo?.find(
    (item) => item?.id?.toString() === rowId
  );
  emits('update:selected-context-person', tempSelectedContextPersonModel.value);
  contextPersonModal.value.close();
}

const alternativeProfilesComputed = computed(() => {
  if (!props.alternativeProfilesInfo) return '';
  return props.alternativeProfilesInfo.map((item) => ({
    ...item,
    clickable: true,
  }));
});

const selectedMegaMenuItemModel = computed({
  get() {
    return props.selectedMegaMenuItem;
  },
  set(value) {
    emits('update:selectedMegaMenuItem', value);
  },
});

const navBarShortMode = ref(false);

watch(width, () => {
  nextTick(() => {
    if (width.value <= 1840) {
      navBarShortMode.value = true;
    } else {
      navBarShortMode.value = false;
    }
  });
});

const customButtonOpenedModal = computed({
  get() {
    return props.customButtonOpened;
  },
  set(value) {
    emits('update:customButtonOpened', value);
  },
});

const headerButtonsVisibilityModel = computed({
  get() {
    return props.headerButtonsVisibility;
  },
  set(value) {
    emits('update:headerButtonsVisibility', { ...value });
  },
});

const headerRef = ref(null);
const mainButtonRef = ref(null);
const navToggleRef = ref(null);
const additionalNavMenuRef = ref(null);
const scrollUpButtonRef = ref(null);
const headerActionsVisibility = ref({
  showGoBackButton: false,
  showScrollUpButton: false,
});

onMounted(() => {
  if (width.value <= 1840) {
    navBarShortMode.value = true;
  } else {
    navBarShortMode.value = false;
  }
});

provide('insideHeader', insideHeader);
provide('headerRef', headerRef);
provide('mainButtonRef', mainButtonRef);
provide('navToggleRef', navToggleRef);
provide('additionalNavMenuRef', additionalNavMenuRef);
provide('scrollUpButtonRef', scrollUpButtonRef);

const hasHiddenHeaderButtons = computed(() =>
  Object.values(props.headerButtonsVisibility ?? {}).includes(false)
);
</script>
<template>
  <div ref="headerRef" class="lx-header">
    <div class="lx-group">
      <!-- eslint-disable-next-line vuejs-accessibility/tabindex-no-positive -->
      <LxButton
        v-if="
          !hideNavBar &&
          kind !== 'public' &&
          kind !== 'latvijalv' &&
          (mode !== 'full-screen' || hasHiddenHeaderButtons)
        "
        ref="navToggleRef"
        id="nav-toggle"
        customClass="lx-nav-header-button"
        :icon="navBarSwitch ? 'menu' : 'close'"
        variant="icon-only"
        :label="navBarSwitch ? displayTexts.openNavbar : displayTexts.close"
        kind="ghost"
        :tabindex="navBarShortMode ? 1 : -1"
        @click="navToggle"
      />
      <div
        ref="mainButtonRef"
        id="lx-header-main-button"
        class="lx-main-button lx-nav-header-button"
        :class="[{ 'lx-nav-bar-hidden': !hideNavBar }]"
        tabindex="0"
        role="button"
        :aria-label="systemNameShort"
        @keyup.enter="goHome"
        @keyup.space="goHome"
        @click="goHome"
      >
        <div v-if="!systemIcon" class="lx-logo">
          <slot name="logo"></slot>
        </div>
        <LxIcon
          customClass="lx-logo"
          v-if="systemIcon"
          :value="systemIcon"
          icon-set="brand"
          :title="systemNameShort"
          :desc="systemSubheader"
        />
        <div class="lx-project-name">
          <div class="lx-primary">{{ systemNameShort }}</div>
          <div class="lx-description">{{ systemSubheader }}</div>
        </div>

        <LxBadge
          v-if="['local', 'development', 'staging', 'preproduction'].includes(envLabel.id)"
          :value="envLabel.name"
          :tooltip="envLabel.id"
          :class="[
            { 'lx-badge-loc': envLabel.id === 'local' },
            { 'lx-badge-dev': envLabel.id === 'development' },
            { 'lx-badge-test': envLabel.id === 'staging' },
            { 'lx-badge-preprod': envLabel.id === 'preproduction' },
            { 'lx-badge-prod': envLabel.id === 'production' },
          ]"
        />
      </div>
    </div>
    <div id="extra-menu" class="lx-group" v-if="kind === 'default'" tabindex="-1">
      <div
        ref="additionalNavMenuRef"
        class="lx-additional-nav-menu"
        :class="[{ 'lx-active': y > 140 }]"
      >
        <LxButton
          v-if="showBackButton"
          icon="back"
          kind="ghost"
          customClass="lx-nav-header-button"
          variant="icon-only"
          :label="goBackLabel"
          :disabled="y <= 140 || !headerActionsVisibility.showGoBackButton"
          :style="{ visibility: headerActionsVisibility.showGoBackButton ? 'visible' : 'hidden' }"
          @click="goBack"
        />
        <div v-else></div>
        <div
          ref="scrollUpButtonRef"
          class="lx-additional-page-header"
          role="button"
          :tabindex="y <= 140 || !headerActionsVisibility.showScrollUpButton ? -1 : 0"
          :aria-hidden="!headerActionsVisibility.showScrollUpButton"
          :style="{
            visibility: headerActionsVisibility.showScrollUpButton ? 'visible' : 'hidden',
          }"
          @keyup.enter="scrollUp"
          @keyup.space="scrollUp"
          @click="scrollUp"
        >
          {{ pageLabel }}
        </div>
      </div>
    </div>
    <div v-else></div>

    <div class="lx-group lx-right-group" v-if="kind === 'public' || kind === 'latvijalv'">
      <LxHeaderButtons
        :mode="mode"
        :userInfo="userInfo"
        :nav-items="navItems"
        :has-language-picker="hasLanguagePicker"
        :languages="languages"
        :has-theme-picker="hasThemePicker"
        :available-themes="availableThemes"
        :has-alerts="hasAlerts"
        :has-login-button="hasLoginButton"
        :alerts-kind="alertsKind"
        :clickSafeAlerts="clickSafeAlerts"
        :alerts="alerts"
        :alert-count="alertCount"
        :alert-level="alertLevel"
        :has-help="hasHelp"
        :headerNavDisable="headerNavDisable"
        :has-avatar="hasAvatar"
        :avatar-kind="avatarKind"
        :alternative-profiles-info="alternativeProfilesInfo"
        :context-persons-info="contextPersonsInfo"
        :hasMegaMenu="hasMegaMenu"
        :megaMenuItems="megaMenuItems"
        :megaMenuHasShowAll="megaMenuHasShowAll"
        :megaMenuShowAllHref="megaMenuShowAllHref"
        :showPrimaryMegaMenuItems="showPrimaryMegaMenuItems"
        :megaMenuGroupDefinitions="megaMenuGroupDefinitions"
        :hasCustomButton="hasCustomButton"
        :customButtonIcon="customButtonIcon"
        :customButtonBadge="customButtonBadge"
        :customButtonBadgeType="customButtonBadgeType"
        :customButtonBadgeIcon="customButtonBadgeIcon"
        :customButtonKind="customButtonKind"
        v-model:customButtonOpened="customButtonOpenedModal"
        v-model:selectedLanguage="selectedLanguageModel"
        v-model:theme="themeModel"
        v-model:hasReducedAnimations="animationsModel"
        v-model:hasReducedTransparency="transparencyModel"
        v-model:isTouchSensitive="touchModeModel"
        v-model:selectedContextPerson="selectedContextPersonModel"
        v-model:selectedMegaMenuItem="selectedMegaMenuItemModel"
        v-model:headerButtonsVisibility="headerButtonsVisibilityModel"
        v-model:headerActionsVisibility="headerActionsVisibility"
        :hasSpotlight="hasSpotlight"
        :spotlightHasBadge="spotlightHasBadge"
        :secondsToLive="secondsToLive"
        :showIdleBadge="showIdleBadge"
        @mega-menu-show-all-click="triggerShowAllClick"
        @log-in-click="logInClicked"
        @open-alternative-profiles-modal="openAlternativeProfilesModal"
        @open-context-person-modal="openContextPersonModal"
        @language-change="languageChange"
        @alert-item-click="alertItemClicked"
        @alerts-click="alertsClicked"
        @help-click="helpClicked"
        @log-out="logOut"
        @customButtonClick="emits('customButtonClick')"
        @toggleSpotlight="emits('toggleSpotlight')"
        @settingsClick="emits('settingsClick')"
        :texts="displayTexts"
      >
        <template #customButtonPanel v-if="$slots.customButtonPanel">
          <slot name="customButtonPanel" />
        </template>
        <template #customButtonSafePanel v-if="$slots.customButtonSafePanel">
          <slot name="customButtonSafePanel" />
        </template>
      </LxHeaderButtons>
      <LxButton
        v-if="!hideNavBar"
        ref="navToggleRef"
        id="nav-toggle"
        customClass="lx-nav-header-button"
        :icon="navBarSwitch ? 'menu' : 'close'"
        variant="icon-only"
        :label="navBarSwitch ? displayTexts.openNavbar : displayTexts.close"
        kind="ghost"
        @click="navToggle"
      />
    </div>
    <LxHeaderButtons
      v-else
      :mode="mode"
      :userInfo="userInfo"
      :nav-items="navItems"
      :has-language-picker="hasLanguagePicker"
      :languages="languages"
      :has-theme-picker="hasThemePicker"
      :available-themes="availableThemes"
      :has-alerts="hasAlerts"
      :alerts-kind="alertsKind"
      :clickSafeAlerts="clickSafeAlerts"
      :alerts="alerts"
      :alert-count="alertCount"
      :alert-level="alertLevel"
      :has-help="hasHelp"
      :has-login-button="hasLoginButton"
      :headerNavDisable="headerNavDisable"
      :has-avatar="hasAvatar"
      :avatar-kind="avatarKind"
      :alternative-profiles-info="alternativeProfilesInfo"
      :context-persons-info="contextPersonsInfo"
      :hasMegaMenu="hasMegaMenu"
      :megaMenuItems="megaMenuItems"
      :megaMenuHasShowAll="megaMenuHasShowAll"
      :megaMenuShowAllHref="megaMenuShowAllHref"
      :showPrimaryMegaMenuItems="showPrimaryMegaMenuItems"
      :megaMenuGroupDefinitions="megaMenuGroupDefinitions"
      v-model:selectedMegaMenuItem="selectedMegaMenuItemModel"
      :hasCustomButton="hasCustomButton"
      :customButtonIcon="customButtonIcon"
      :customButtonBadge="customButtonBadge"
      :customButtonBadgeType="customButtonBadgeType"
      :customButtonBadgeIcon="customButtonBadgeIcon"
      :customButtonKind="customButtonKind"
      v-model:customButtonOpened="customButtonOpenedModal"
      @mega-menu-show-all-click="triggerShowAllClick"
      v-model:selectedLanguage="selectedLanguageModel"
      v-model:theme="themeModel"
      v-model:hasReducedAnimations="animationsModel"
      v-model:hasReducedTransparency="transparencyModel"
      v-model:isTouchSensitive="touchModeModel"
      v-model:selectedContextPerson="selectedContextPersonModel"
      v-model:headerButtonsVisibility="headerButtonsVisibilityModel"
      v-model:headerActionsVisibility="headerActionsVisibility"
      :hasSpotlight="hasSpotlight"
      :spotlightHasBadge="spotlightHasBadge"
      :secondsToLive="secondsToLive"
      :showIdleBadge="showIdleBadge"
      @open-alternative-profiles-modal="openAlternativeProfilesModal"
      @log-in-click="logInClicked"
      @open-context-person-modal="openContextPersonModal"
      @language-change="languageChange"
      @alert-item-click="alertItemClicked"
      @alerts-click="alertsClicked"
      @help-click="helpClicked"
      @log-out="logOut"
      @customButtonClick="emits('customButtonClick')"
      @toggleSpotlight="emits('toggleSpotlight')"
      @settingsClick="emits('settingsClick')"
      :texts="displayTexts"
    >
      <template #customButtonPanel v-if="$slots.customButtonPanel">
        <slot name="customButtonPanel" />
      </template>
      <template #customButtonSafePanel v-if="$slots.customButtonSafePanel">
        <slot name="customButtonSafePanel" />
      </template>
    </LxHeaderButtons>
  </div>

  <LxModal
    ref="alternativeProfilesModal"
    id="alternative-profiles-modal"
    :label="displayTexts.alternativeProfilesLabel"
    size="m"
    :action-definitions="modalActionDefinitions"
  >
    <LxList
      id="listAlternativeProfiles"
      :items="alternativeProfilesComputed"
      :has-search="false"
      idAttribute="id"
      clickableAttribute="clickable"
      nameAttribute="firstName"
      descriptionAttribute="lastName"
      categoryAttribute="category"
      icon="switch"
      listType="1"
      @action-click="switchAlternativeProfile"
    >
      <template #customItem="{ firstName, lastName, description, institution }">
        <div class="lx-region">
          <p class="lx-data">{{ firstName }} {{ lastName }}</p>
          <p class="lx-description">{{ description }}</p>
          <p class="lx-description">{{ institution }}</p>
        </div>
      </template>
    </LxList>
  </LxModal>

  <LxModal
    ref="contextPersonModal"
    id="context-person-modal"
    :label="displayTexts.contextPersonsLabel"
    size="m"
    :action-definitions="modalActionDefinitions"
  >
    <LxList
      id="listContextPersons"
      :items="contextPersonComputed"
      :has-search="false"
      idAttribute="id"
      clickableAttribute="clickable"
      nameAttribute="firstName"
      descriptionAttribute="lastName"
      icon="context-person"
      listType="1"
      @action-click="switchContextPerson"
    >
      <template #customItem="{ firstName, lastName, description, institution }">
        <div class="lx-region">
          <p class="lx-data">{{ firstName }} {{ lastName }}</p>
          <p class="lx-description">{{ description }}</p>
          <p class="lx-description">{{ institution }}</p>
        </div>
      </template>
    </LxList>
  </LxModal>
</template>
