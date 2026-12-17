<script setup>
import { computed, onMounted, onBeforeUnmount, watch, ref, nextTick, provide } from 'vue';
import {
  lxDefineAsyncComponent,
  importWithRetry,
  getIconLoader,
  importErrorNotifications,
} from '@/utils/dynamicImportUtils';
import {
  useColorMode,
  usePreferredReducedMotion,
  usePreferredReducedTransparency,
  useMutationObserver,
  useMediaQuery,
  useWindowSize,
  useStorage,
} from '@vueuse/core';

import useLx from '@/hooks/useLx';
import useHotkeys from '@/hooks/useHotkeys';
import usePrintMode from '@/hooks/usePrintMode';
import LxModal from '@/components/Modal.vue';
import { lxDevUtils } from '@/utils';
import { getDisplayTexts, focusFirstElementInContainer } from '@/utils/generalUtils';
import { generateUUID } from '@/utils/stringUtils';
import { shellContextKey } from '@/components/shell/shellContext';
import { shellModeLoaders } from '@/components/shell/shellModeLoaders';
import useShellHotkeys from '@/components/shell/useShellHotkeys';

function getGlobals() {
  return /** @type {any} */ (useLx().getGlobals());
}

function getSystemId() {
  return getGlobals()?.systemId || 'lx';
}

function getItemId(item) {
  return /** @type {any} */ (item)?.id;
}

function getSpotlightElementId(item) {
  return /** @type {any} */ (item)?.elementId;
}

const LxShellModeCover = lxDefineAsyncComponent(shellModeLoaders.cover);
const LxShellModePublic = lxDefineAsyncComponent(shellModeLoaders.public);
const LxShellModeLatvijaLv = lxDefineAsyncComponent(shellModeLoaders.latvijalv);
const LxShellModeDigives = lxDefineAsyncComponent(shellModeLoaders.digives);
const LxShellModeDigivesLite = lxDefineAsyncComponent(shellModeLoaders['digives-lite']);
const LxShellModeDigimaks = lxDefineAsyncComponent(shellModeLoaders.digimaks);
const LxShellModeDigimaksLite = lxDefineAsyncComponent(shellModeLoaders['digimaks-lite']);
const LxShellModeFullScreen = lxDefineAsyncComponent(shellModeLoaders['full-screen']);
const LxShellModeCustom = lxDefineAsyncComponent(shellModeLoaders.custom);
const LxShellModeDefault = lxDefineAsyncComponent(shellModeLoaders.default);

const LxSpotlight = lxDefineAsyncComponent(() => import('@/components/Spotlight.vue'));
const LxDialog = lxDefineAsyncComponent(() => import('@/components/Dialog.vue'));
const loadNotification = importWithRetry(() => import('@/components/Notification.vue'));
const LxNotification = lxDefineAsyncComponent(loadNotification);
const LxAccessibilitySettings = lxDefineAsyncComponent(
  () => import('@/components/AccessibilitySettings.vue')
);
const LxHotkeyList = lxDefineAsyncComponent(() => import('@/components/HotkeyList.vue'));

const themeModel = useColorMode({
  selector: '.lx',
  attribute: 'class',
  emitAuto: true,
  storageKey: `${getSystemId()}-theme`,
  modes: {
    light: 'lx-theme-light',
    dark: 'lx-theme-dark',
    auto: 'lx-theme-auto',
    contrast: 'lx-theme-contrast',
    none: '',
  },
});
provide('theme', themeModel);

const baseTheme = useStorage(`${getSystemId()}-base-theme`, null);

watch(
  themeModel,
  (value) => {
    if (value !== 'contrast') baseTheme.value = value;
  },
  { immediate: true }
);

provide('baseTheme', baseTheme);

const PRINT_REPLACED_THEMES = ['lx-theme-dark', 'lx-theme-contrast'];
let printReplacedThemes = [];
// Paper is light whatever the screen theme; the stored theme stays untouched
watch(
  usePrintMode(),
  (printing) => {
    const root = document.querySelector('.lx');
    if (!root) return;
    if (printing) {
      printReplacedThemes = PRINT_REPLACED_THEMES.filter((name) => root.classList.contains(name));
      if (!printReplacedThemes.length) return;
      root.classList.remove(...printReplacedThemes);
      root.classList.add('lx-theme-light');
    } else if (printReplacedThemes.length) {
      root.classList.remove('lx-theme-light');
      root.classList.add(...printReplacedThemes);
      printReplacedThemes = [];
    }
  },
  { flush: 'sync' }
);

const headerButtonsVisibility = ref({});

const { width } = useWindowSize();

const emits = defineEmits([
  'update:notifications',
  'update:selected-language',
  'update:selected-context-person',
  'update:selected-alternative-profile',
  'update:hasReducedAnimations',
  'update:hasReducedTransparency',
  'update:hasDeviceFonts',
  'update:isTouchSensitive',
  'update:nav-bar-switch',
  'update:selectedMegaMenuItem',
  'update:customButtonOpened',
  'update:customButtonBlink',
  'update:spotlightItemCurrent',
  'goBack',
  'goHome',
  'logOut',
  'languageChange',
  'alertItemClick',
  'logInClick',
  'alertsClick',
  'helpClick',
  'contextPersonChange',
  'alternativeProfileChange',
  'megaMenuShowAllClick',
  'idleModalPrimary',
  'idleModalSecondary',
  'confirmModalClose',
  'navClick',
  'customButtonClick',
  'spotlightShowMore',
  'settingsClick',
  'globalSearch',
  'globalSearchItemClick',
  'globalSearchDetailsClick',
]);

const props = defineProps({
  mode: { type: String, default: 'default' },
  systemNameShort: { type: String, default: '' },
  systemName: { type: String, default: '' },
  systemSubheader: { type: String, default: null },
  systemNameFormatted: { type: String, default: null },
  navItems: { type: Array, default: null },
  navItemsSelected: { type: Object, default: null },
  hideNavBar: { type: Boolean, default: false },
  userInfo: { type: Object, default: null },
  hasAvatar: { type: Boolean, default: false },
  avatarKind: { type: String, default: null },
  alternativeProfilesInfo: { type: Array, default: null },
  selectedAlternativeProfile: { type: Object, default: null },
  contextPersonsInfo: { type: Array, default: null },
  selectedContextPerson: { type: Object, default: null },
  pageLabel: { type: String, default: null },
  pageDescription: { type: String, default: null },
  pageBackLabel: { type: String, default: null },
  pageIndexPath: {
    type: [Object, String],
    default: () => {
      'home';
    },
  },
  hasLoginButton: { type: Boolean, default: false },
  pageBackPath: { type: [Object, String], default: null },
  pageBackButtonVisible: { type: Boolean, default: true },
  pageHeaderVisible: { type: Boolean, default: true },
  pageBreadcrumbs: { type: Array, default: () => [] },
  notifications: { type: Array, default: () => [] },

  hasThemePicker: { type: Boolean, default: false },
  availableThemes: { type: Array, default: () => ['auto', 'light', 'contrast', 'dark'] },
  hasReducedAnimations: { type: Boolean, default: null },
  hasReducedTransparency: { type: Boolean, default: null },
  hasDeviceFonts: { type: Boolean, default: null },
  isTouchSensitive: { type: Boolean, default: null },

  hasLanguagePicker: { type: Boolean, default: false },
  languages: { type: Array, default: () => [] },
  selectedLanguage: { type: Object, default: null },

  hasAlerts: { type: Boolean, default: false },
  alertsKind: { type: String, default: 'menu' },
  clickSafeAlerts: { type: Boolean, default: false },
  alerts: { type: Array, default: () => [] },
  alertCount: { type: Number, default: null },
  alertLevel: { type: String, default: null },

  hasHelp: { type: Boolean, default: false },

  systemIcon: { type: String, default: null },
  coverImage: { type: String, default: '/imgs/cover-full.jpg' },
  coverImageDark: { type: String, default: '/imgs/cover-full-dark.jpg' },
  coverLogo: { type: String, default: '/imgs/logo-mid.png' },
  hasCoverLogo: { type: Boolean, default: true },
  environment: { type: Object, default: () => ({}) },
  headerNavDisable: { type: Boolean, default: false },
  headerNavReadOnly: { type: Boolean, default: false },
  navigating: { type: Boolean, default: false },
  hideHeaderText: { type: Boolean, default: false },

  showIdleModal: { type: Boolean, default: false },
  showIdleBadge: { type: Boolean, default: false },
  secondsToLive: { type: Number, default: null },

  confirmDialogData: { type: Object, default: null },
  confirmPrimaryButtonBusy: { type: Boolean, default: false },
  confirmSecondaryButtonBusy: { type: Boolean, default: false },
  confirmPrimaryButtonDestructive: { type: Boolean, default: false },
  confirmClosesOnPrimary: { type: Boolean, default: true },
  confirmClosesOnSecondary: { type: Boolean, default: true },

  navBarSwitch: { type: Boolean, default: undefined },

  hasMegaMenu: { type: Boolean, default: false },
  megaMenuItems: { type: Array, default: () => [] },
  megaMenuHasShowAll: { type: Boolean, default: false },
  megaMenuShowAllHref: { type: Object, default: null },
  showPrimaryMegaMenuItems: { type: Boolean, default: true },
  megaMenuGroupDefinitions: { type: Array, default: null },
  selectedMegaMenuItem: { type: String, default: null },

  hasSkipLink: { type: Boolean, default: true },

  hasCustomButton: { type: Boolean, default: false },
  customButtonIcon: { type: String, default: null },
  customButtonBadge: { type: String, default: null },
  customButtonBadgeType: { type: String, default: 'default' },
  customButtonBadgeIcon: { type: String, default: null },
  customButtonOpened: { type: Boolean, default: false },
  customButtonBlink: { type: Boolean, default: false },
  customButtonKind: { type: String, default: 'dropdown' },

  routeName: { type: String, default: null },
  overrideDefaultStyles: { type: Boolean, default: true },

  spotlightItems: { type: Array, default: () => [] },
  spotlightItemCurrent: { type: String, default: undefined },
  spotlightHasCounter: { type: Boolean, default: true },
  spotlightHasShowMore: { type: Boolean, default: false },
  spotlightHasBadge: { type: Boolean, default: true },

  hasGlobalSearch: { type: Boolean, default: false },
  globalSearchItems: { type: Array, default: () => [] }, // id, name, href, icon, iconSet
  globalSearchLoading: { type: Boolean, default: false },
  globalSearchQueryDebounce: { type: [String, Number], default: 200 },

  texts: { type: Object, default: () => ({}) },
});

const shellModeComponents = {
  cover: LxShellModeCover,
  'cover-digives-lite': LxShellModeCover,
  public: LxShellModePublic,
  latvijalv: LxShellModeLatvijaLv,
  digives: LxShellModeDigives,
  'digives-lite': LxShellModeDigivesLite,
  digimaks: LxShellModeDigimaks,
  'digimaks-lite': LxShellModeDigimaksLite,
  'full-screen': LxShellModeFullScreen,
  custom: LxShellModeCustom,
  default: LxShellModeDefault,
};

const resolvedMode = computed(() => (shellModeComponents[props.mode] ? props.mode : 'default'));
const currentModeComponent = computed(() => shellModeComponents[resolvedMode.value]);

const textsDefault = {
  defaultBack: 'Atpakaļ',
  defaultBackTooltip: 'Atgriezties uz',
  breadcrumbsTooltip: 'Papildu sadaļas',
  logOut: 'Iziet',
  openAlerts: 'Atvērt sarakstu',
  noAlerts: 'Nav paziņojumu',
  openNavbar: 'Atvērt izvēlni',
  helpTitle: 'Palīdzība',
  alertsTitle: 'Paziņojumi',
  languagesTitle: 'Valodu izvēlne',
  contextPersonTitle: 'Saistīto personu dati',
  close: 'Aizvērt',
  contextPersonsLabel: 'Izvēlēties personu',
  contextPersonsInfoLabel: 'Pacients',
  contextPersonsInfoTitle: 'Konteksta persona',
  contextPersonsOwnData: 'Skatīt manus datus',
  alternativeProfilesLabel: 'Izvēlieties alternatīvu profilu',
  contextPersonsButtonLabel: 'Konteksta personas',
  alternativeProfilesButtonLabel: 'Alternatīvie profili',
  idleModalLabel: 'Tuvojas sesijas beigas',
  idleModalPrimaryLabel: 'Turpināt darbu',
  idleModalSecondaryLabel: 'Beigt darbu',
  descriptionMinutes: 'Līdz sesijas beigām ir palikušas {0} minūtes',
  descriptionMinutesSmall: 'un {0} sekundes',
  idleDescription: 'Līdz sesijas beigām ir palikušas {0} sekundes',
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
  confirmModalSecondaryDefaultLabel: 'Nē',
  confirmModalPrimaryDefaultLabel: 'Jā',
  previousAlertTitle: 'Iepriekšējais paziņojums',
  nextAlertTitle: 'Nākamais paziņojums',
  userTitle: 'Lietotājs',
  menu: 'Izvēlne',
  showAllLabel: 'Vairāk',
  megaMenuTitle: 'Lietotnes',
  userMenuTitle: 'Lietotāja izvēlne',
  successSvgTitle: 'Veiksmīgs paziņojums',
  warningSvgTitle: 'Brīdinājums',
  errorSvgTitle: 'Kļūda',
  infoSvgTitle: 'Informācija',
  svgTitle: 'Paziņojums',
  skipLinkLabel: 'Pāriet uz lapas saturu',
  skipLinkTitle: 'Pāriet uz lapas saturu',
  customButton: 'Pielāgojamā poga',
  overflowNavItems: 'Atvērt papildu izvēlni',
  scrollUp: 'Atgriezties uz augšu',
  contextPersonsBirthDate: 'Dzimšanas datums',
  settings: 'Iestatījumi',
  contextPersonsTooltipLabel: 'Konteksta persona',
  contextPersonsTooltipDescription: 'Konteksta personas apraksts',
  loginButtonLabel: 'Autorizēties',
  loginButtonTitle: 'Pieslēgties sistēmai',
  collapse: 'Sakļaut',
  expand: 'Izvērst',
  loadingInProgress: 'Notiek ielāde',
  loadingComplete: 'Ielāde ir pabeigta',
  badgeTypes: {
    default: 'informatīvs paziņojums',
    info: 'informatīvs paziņojums',
    warning: 'brīdinājums',
    success: 'sekmīgs paziņojums',
    error: 'svarīgs paziņojums',
  },
  spotlight: {
    label: 'Lietotnes ceļvedis',
    close: 'Aizvērt',
    next: 'Tālāk',
    back: 'Atpakaļ',
    showMore: 'Uzzināt vairāk',
    of: 'no',
  },
  globalSearch: {
    open: 'Atvērt meklētāju',
    close: 'Aizvērt meklētāju',
    placeholder: 'Ievadiet nosaukuma vai apraksta daļu, lai sameklētu ierakstus',
    hint: 'Meklējiet ierakstus visā sistēmā pēc nosaukuma vai atslēgvārda',
    notFound: 'Nav atrasti rezultāti, kas saturētu tekstu',
    details: 'Izvērstā meklēšana',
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
  accessibilitySettings: {
    title: 'Piekļūstamības iestatījumi',
    appearance: 'Vizuālais izskats',
    animations: 'Kustība un animācijas',
    fonts: 'Teksts un fonti',
    interactions: 'Mijiedarbība',
    reset: 'Atiestatīt iestatījumus',
    themeTitle: 'Noformējuma izvēle',
    transparencyTitle: 'Caurspīdīgums',
    animationsTitle: 'Animācijas',
    fontsTitle: 'Iekārtas fonti',
    touchModeTitle: 'Skārienvadība',
    hotkeysTitle: 'Īsinājumtaustiņi',
    transparencyDescription:
      'Caurspīdīgums ir vizuāls efekts, kas ļauj redzēt daļu no fona zem aktīviem logiem vai paneļiem. Šis iestatījums ļauj samazināt vai izslēgt caurspīdīgumu, lai fons būtu vienkrāsains, tā uzlabojot satura un fona atšķirību, padarot saturu vieglāk uztveramu. Piemērots lietotājiem ar redzes traucējumiem, koncentrēšanās grūtībām vai krāsu uztveres problēmām.',
    animationsDescription:
      'Animācijas ir vizuāli kustīgi efekti, kas parādās pārejās, klikšķos un citu elementu mijiedarbībā, piemēram, kad tiek atvērti logi vai pārslēgti izvēlnes elementi. Šis iestatījums ļauj samazināt vai izslēgt animācijas, lai saskarne būtu mierīgāka un mazāk traucējoša. Svarīgi lietotājiem ar vestibulāriem traucējumiem vai paaugstinātu jutību pret kustību.',
    fontsDescription:
      'Iekārtas fonti ir ierīces vai operētājsistēmas noklusējuma fonti. To izmantošana uzlabo teksta salasāmību un atpazīstamību, nodrošinot konsekventu un lietotājam pazīstamu teksta attēlojumu.',
    touchModeDescription:
      'Ieslēdzot skārienjutīgu režīmu, lietotne tiek pielāgota lietošanai ar pirkstu uz skārienekrāna. Tiek palielināti nospiežamie elementi (pogas, izvēlnes u.c. ), lai uzlabotu lietošanas ērtumu.',
    themeAuto: 'Automātisks',
    themeLight: 'Gaišs',
    themeDark: 'Tumšs',
    themeAutoDescription: 'Automātiskais noformējums ņem vērā ierīces vai sistēmas iestatījumus.',
    themeLightDescription: 'Gaišs noformējums ar tumšu tekstu uz gaiša fona.',
    themeDarkDescription: 'Tumšs noformējums ar gaišu tekstu uz tumša fona.',
    transparencyLinkLabel: 'Piekļūstamības standarti (WCAG Contrast (Minimum))',
    animationsLinkLabel: 'Piekļūstamības standarti (WCAG Animation from Interactions)',
    reduceTransparencyOn: 'Ieslēgt',
    reduceTransparencyOff: 'Izslēgt',
    reduceMotionOn: 'Ieslēgt',
    reduceMotionOff: 'Izslēgt',
    systemFontsOn: 'Ieslēgt',
    systemFontsOff: 'Izslēgt',
    touchModeOn: 'Ieslēgt',
    touchModeOff: 'Izslēgt',
    hotkeysDescription:
      'Īsinājumtaustiņi ļauj izpildīt biežāk lietotās darbības ar tastatūras taustiņu kombinācijām. Tos var izslēgt, ja tie traucē palīgtehnoloģiju vai pārlūka taustiņu kombinācijām.',
    hotkeysAvailable: 'Šajā skatā pieejamie īsinājumtaustiņi:',
    hotkeysOn: 'Ieslēgt',
    hotkeysOff: 'Izslēgt',
    contrastOn: 'Ieslēgt',
    contrastOff: 'Izslēgt',
    contrastTitle: 'Kontrasts',
    contrastDescription:
      'Kontrasta režīms samazina izmantoto krāsu skaitu un paaugstina kontrastu, uzlabojot teksta salasāmību un ļaujot vieglāk atšķirt saskarnes elementus. Īpaši piemērots lietotājiem ar redzes traucējumiem vai krāsu uztveres problēmām.',
    contrastLinkLabel: 'Piekļūstamības standarti (WCAG Technique G174)',
  },
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxShell'));

provide(
  'availableThemes',
  computed(() => props.availableThemes)
);

const notificationModel = computed({
  get: () => [...(props.notifications ?? []), ...importErrorNotifications.value],
  set: (value) => {
    const uids = new Set(value.map((n) => n.uid));
    const ownUids = new Set(importErrorNotifications.value.map((n) => n.uid));
    importErrorNotifications.value = importErrorNotifications.value.filter((n) => uids.has(n.uid));
    emits(
      'update:notifications',
      value.filter((n) => !ownUids.has(n.uid))
    );
  },
});

const notificationMounted = ref(notificationModel.value.length > 0);

// Ready before it's needed, so it can still show errors while offline
function preloadNotification() {
  if (!navigator.onLine) return;
  const iconSet = getGlobals()?.iconSet || 'cds';
  [
    loadNotification,
    ...[
      'NotificationInfo',
      'NotificationSuccess',
      'NotificationWarning',
      'NotificationError',
      'Close',
    ].map((name) => getIconLoader(iconSet, name)),
  ].forEach((load) => load().catch(() => {}));
}

onMounted(() => {
  if (typeof requestIdleCallback === 'function') requestIdleCallback(preloadNotification);
  else setTimeout(preloadNotification, 2000);
});

watch(
  () => notificationModel.value.length,
  (count) => {
    if (count > 0) {
      notificationMounted.value = true;
    }
  }
);

const selectedLanguageModel = computed({
  get() {
    if (
      !props.selectedLanguage ||
      !props.languages.some((item) => getItemId(item) === getItemId(props.selectedLanguage))
    ) {
      return props.languages[0];
    }
    return props.selectedLanguage;
  },
  set(value) {
    if (!props.selectedLanguage) {
      emits('languageChange', value);
    }
    if (props.languages.some((item) => getItemId(item) === getItemId(value))) {
      emits('update:selected-language', value);
    } else {
      lxDevUtils.log(
        'LxShell: Selected language does not exist in the languages array',
        useLx().getGlobals()?.environment,
        'info'
      );
    }
  },
});

const lxElement = /** @type {HTMLElement | null} */ (document.querySelector('.lx'));
const fontToggle = ref(false);

const deviceFontsStorageKey = ref(`${getSystemId()}-device-fonts`);

function applyDeviceFonts(isEnabled) {
  if (lxElement) {
    if (isEnabled) {
      lxElement.style.setProperty('--font-family', 'initial');
      lxElement.style.setProperty('--font-family-mono', 'initial');
    } else {
      lxElement.style.removeProperty('--font-family');
      lxElement.style.removeProperty('--font-family-mono');
    }
  }
}

const deviceFontsModel = computed({
  get() {
    if (props.hasDeviceFonts !== null) {
      return props.hasDeviceFonts;
    }
    return fontToggle.value;
  },
  set(value) {
    emits('update:hasDeviceFonts', value);
    localStorage.setItem(deviceFontsStorageKey.value, JSON.stringify(value));
    fontToggle.value = value;
    applyDeviceFonts(value);
  },
});

provide('hasDeviceFonts', deviceFontsModel);

const hotkeys = useHotkeys();
const hotkeysStorageKey = `${getSystemId()}-hotkeys`;

function initializeHotkeys() {
  const stored = localStorage.getItem(hotkeysStorageKey);
  if (stored !== null) hotkeys.enabled.value = JSON.parse(stored) !== false;
}

watch(hotkeys.enabled, (value) => {
  localStorage.setItem(hotkeysStorageKey, JSON.stringify(value));
});

watch(
  () => deviceFontsModel.value,
  (newValue) => {
    applyDeviceFonts(newValue);
  }
);

const animationsStorageKey = ref(`${getSystemId()}-reduced-animations`);

const defaultReducedAnimations = ref(false);
const isAnimationsAuto = ref(true);
const preferredReducedMotion = usePreferredReducedMotion();

const animationsModel = computed({
  get() {
    if (props.hasReducedAnimations === null) {
      return defaultReducedAnimations.value;
    }
    return props.hasReducedAnimations;
  },
  set(value) {
    if (props.hasThemePicker) {
      emits('update:hasReducedAnimations', value);
    }
    isAnimationsAuto.value = false;
    defaultReducedAnimations.value = value;
  },
});

provide('hasReducedAnimations', animationsModel);

const animationsPreferenceModel = computed({
  get() {
    if (isAnimationsAuto.value) {
      return 'auto';
    }
    return animationsModel.value;
  },
  set(value) {
    animationsModel.value =
      value === 'auto' ? preferredReducedMotion.value !== 'no-preference' : value;
    isAnimationsAuto.value = value === 'auto';
  },
});

provide('reducedAnimationsPreference', animationsPreferenceModel);

function animationModeChange(newValue, providedStorageKey) {
  const element = document.querySelector('.lx');

  const storageKey = providedStorageKey || animationsStorageKey.value;

  if (newValue) {
    if (element) {
      element.classList.add('lx-no-animations');
    }
  } else if (element) {
    element.classList.remove('lx-no-animations');
  }

  localStorage.setItem(storageKey, JSON.stringify(animationsPreferenceModel.value));
  defaultReducedAnimations.value = newValue;
}

watch(
  () => animationsModel.value,
  (newValue) => {
    animationModeChange(newValue);
  }
);

watch(
  () => isAnimationsAuto.value,
  () => {
    animationModeChange(animationsModel.value);
  }
);

watch(
  () => preferredReducedMotion.value,
  () => {
    if (isAnimationsAuto.value) {
      animationsPreferenceModel.value = 'auto';
    }
  }
);

const transparencyStorageKey = ref(`${getSystemId()}-reduced-transparency`);

const transparencyToggle = ref(false);
const isTransparencyAuto = ref(true);
const preferredReducedTransparency = usePreferredReducedTransparency();

const transparencyModel = computed({
  get() {
    if (props.hasReducedTransparency === null) {
      return transparencyToggle.value;
    }
    return props.hasReducedTransparency;
  },
  set(value) {
    if (props.hasThemePicker) {
      emits('update:hasReducedTransparency', value);
    }
    isTransparencyAuto.value = false;
    transparencyToggle.value = value;
  },
});

provide('hasReducedTransparency', transparencyModel);

const transparencyPreferenceModel = computed({
  get() {
    if (isTransparencyAuto.value) {
      return 'auto';
    }
    return transparencyModel.value;
  },
  set(value) {
    transparencyModel.value =
      value === 'auto' ? preferredReducedTransparency.value !== 'no-preference' : value;
    isTransparencyAuto.value = value === 'auto';
  },
});

provide('reducedTransparencyPreference', transparencyPreferenceModel);

function transparencyModeChange(newValue, providedStorageKey) {
  const element = document.querySelector('.lx');

  const storageKey = providedStorageKey || transparencyStorageKey.value;

  if (newValue) {
    if (element) {
      element.classList.add('lx-no-transparency');
    }
  } else if (element) {
    element.classList.remove('lx-no-transparency');
  }

  localStorage.setItem(storageKey, JSON.stringify(transparencyPreferenceModel.value));
}

watch(
  () => transparencyModel.value,
  (newValue) => {
    transparencyModeChange(newValue);
  }
);

watch(
  () => isTransparencyAuto.value,
  () => {
    transparencyModeChange(transparencyModel.value);
  }
);

watch(
  () => preferredReducedTransparency.value,
  () => {
    if (isTransparencyAuto.value) {
      transparencyPreferenceModel.value = 'auto';
    }
  }
);

const isTouchMode = useMediaQuery('(pointer: coarse), (pointer: none)');
const touchModeToggle = ref(false);
const isTouchModeAuto = ref(true);

const touchModeStorageKey = ref(`${getSystemId()}-touch-mode`);

const touchModeModel = computed({
  get() {
    if (props.isTouchSensitive !== touchModeToggle.value) {
      return touchModeToggle.value;
    }
    return props.isTouchSensitive;
  },
  set(value) {
    if (props.hasThemePicker) {
      emits('update:isTouchSensitive', value);
    }
    isTouchModeAuto.value = false;
    touchModeToggle.value = value;
  },
});

provide('isTouchMode', touchModeToggle);

const touchModePreferenceModel = computed({
  get() {
    if (isTouchModeAuto.value) {
      return 'auto';
    }
    return touchModeToggle.value;
  },
  set(value) {
    touchModeModel.value = value === 'auto' ? isTouchMode.value : value;
    isTouchModeAuto.value = value === 'auto';
  },
});

provide('touchModePreference', touchModePreferenceModel);

function touchModeChange(value) {
  if (lxElement) {
    lxElement.style.setProperty(
      '--row-size-dynamic',
      value ? getComputedStyle(lxElement).getPropertyValue('--row-size') : '2rem'
    );
    lxElement.classList.toggle('lx-touch-mode', value);
  }

  localStorage.setItem(touchModeStorageKey.value, JSON.stringify(touchModePreferenceModel.value));
  touchModeToggle.value = value;
}

watch(
  () => props.isTouchSensitive,
  (value) => {
    if (value !== null && value !== touchModeToggle.value) {
      touchModeToggle.value = value;
    }
  }
);

watch(
  () => touchModeToggle.value,
  (value) => {
    touchModeChange(value);
  }
);

watch(
  () => isTouchModeAuto.value,
  () => {
    touchModeChange(touchModeToggle.value);
  }
);

watch(
  () => isTouchMode.value,
  (value) => {
    if (isTouchModeAuto.value) {
      touchModeChange(value);
    }
  }
);

const selectedContextPersonModel = computed({
  get() {
    return props.selectedContextPerson;
  },
  set(value) {
    emits('update:selected-context-person', value);
  },
});

const selectedAlternativeProfileModel = computed({
  get() {
    if (!props.alternativeProfilesInfo) {
      return null;
    }
    if (
      !props.selectedAlternativeProfile ||
      !props.alternativeProfilesInfo.some(
        (item) => getItemId(item) === getItemId(props.selectedAlternativeProfile)
      )
    ) {
      return props.alternativeProfilesInfo[0];
    }
    return props.selectedAlternativeProfile;
  },
  set(value) {
    if (!props.selectedAlternativeProfile) {
      emits('alternativeProfileChange', value);
    }
    if (props.alternativeProfilesInfo.some((item) => getItemId(item) === getItemId(value))) {
      emits('update:selected-alternative-profile', value);
    } else {
      lxDevUtils.log(
        'LxShell: Selected alternative profile does not exist in the profiles array',
        useLx().getGlobals()?.environment,
        'info'
      );
    }
  },
});

const pageTitle = computed(() => {
  if (props.pageLabel) {
    return props.pageLabel;
  }
  return document.title;
});

function triggerShowAllClick() {
  emits('megaMenuShowAllClick');
}

const idleModalRef = ref();
const idleModalMounted = ref(false);
const idleModalPendingOpen = ref(false);

function ensureIdleModal(open = false) {
  if (open) {
    idleModalPendingOpen.value = true;
  }

  if (!idleModalMounted.value) {
    idleModalMounted.value = true;
    return;
  }

  if (open && idleModalRef.value) {
    idleModalRef.value.open();
    idleModalPendingOpen.value = false;
  }
}

function openAlternativeProfilesModal() {
  ensureIdleModal(true);
}

const confirmModal = ref();
const confirmModalMounted = ref(false);
const confirmModalPendingOpen = ref(false);

function ensureConfirmModal(open = false) {
  if (open) {
    confirmModalPendingOpen.value = true;
  }

  if (!confirmModalMounted.value) {
    confirmModalMounted.value = true;
    return;
  }

  if (open && confirmModal.value) {
    confirmModal.value.open();
    confirmModalPendingOpen.value = false;
  }
}

function openConfirmModal() {
  ensureConfirmModal(true);
}

watch(idleModalRef, (modal) => {
  if (modal && idleModalPendingOpen.value) {
    modal.open();
    idleModalPendingOpen.value = false;
  }
});

watch(confirmModal, (modal) => {
  if (modal && confirmModalPendingOpen.value) {
    modal.open();
    confirmModalPendingOpen.value = false;
  }
});

watch(
  () => props.confirmDialogData?.$state.isOpen,
  (newValue) => {
    if (newValue === true) {
      openConfirmModal();
    } else if (confirmModal.value) {
      confirmModalPendingOpen.value = false;
      confirmModal.value.close();
    }
  },
  { immediate: true }
);

watch(
  () => props.showIdleModal,
  (newValue) => {
    if (newValue === true) {
      openAlternativeProfilesModal();
    } else if (idleModalRef.value) {
      idleModalPendingOpen.value = false;
      idleModalRef.value.close();
    }
  },
  { immediate: true }
);

const internalNavBarSwitch = ref(true);

const modesWithAutoNavState = new Set(['digives', 'digives-lite', 'digimaks', 'digimaks-lite']);
function resolveNavBarSwitch(value) {
  if (value === undefined && !modesWithAutoNavState.has(resolvedMode.value)) {
    return internalNavBarSwitch.value;
  }
  // when defined as null itnerpret it as collapsed by default
  if (value === null && props.mode !== 'digives' && props.mode !== 'digives-lite') {
    return true;
  }
  return value;
}

const navBarSwitchModel = computed({
  get() {
    return resolveNavBarSwitch(props.navBarSwitch);
  },
  set(value) {
    internalNavBarSwitch.value = value;
    emits('update:nav-bar-switch', value);
  },
});

function navToggle(value) {
  navBarSwitchModel.value = value;
}

const semiResponsiveView = computed(() => globalThis.innerWidth < 1840);

function navToggleButton() {
  if (props.mode === 'digives' && navBarSwitchModel.value === null) {
    navBarSwitchModel.value = false;
  } else {
    navBarSwitchModel.value = !navBarSwitchModel.value;
  }
}

function goBack(route) {
  emits('goBack', route);
}

function goHome(route) {
  emits('goHome', route);
}

function logOut() {
  emits('logOut');
}

function languageChange(locale) {
  emits('languageChange', locale);
}

function contextPersonChange(contextPerson) {
  emits('contextPersonChange', contextPerson);
}

function alternativeProfileChange(alternativeProfile) {
  emits('alternativeProfileChange', alternativeProfile);
}

function alertItemClicked(alert) {
  if (alert.clickable) emits('alertItemClick', alert);
}

function alertsClicked() {
  emits('alertsClick');
}

function loginClicked() {
  emits('logInClick');
}

function helpClicked() {
  emits('helpClick');
}

function idleModalPrimaryClicked() {
  emits('idleModalPrimary');
}

function idleModalSecondaryClicked() {
  emits('idleModalSecondary');
}

async function onClosedConfirmModal() {
  const state = props.confirmDialogData?.$state?.confirmDialogState;
  const cb = state?.closeCallback;

  if (cb) {
    try {
      if (
        props.confirmClosesOnSecondary &&
        typeof props.confirmDialogData?.confirm === 'function'
      ) {
        await props.confirmDialogData.confirm(cb);
      } else if (typeof cb === 'function') {
        await cb();
      } else {
        lxDevUtils.logError(
          'LxShell: "closeCallback" is not a function',
          useLx().getGlobals()?.environment
        );
      }
    } catch (e) {
      lxDevUtils.logError(
        `LxShell: Error while processing "closeCallback": ${String(e)}`,
        useLx().getGlobals()?.environment
      );
    }
  }
  try {
    emits?.('confirmModalClose');
  } catch (e) {
    lxDevUtils.logError(
      `LxShell: Failed to emit "confirmModalClose": ${String(e)}`,
      useLx().getGlobals()?.environment
    );
  }
}

const computedBackgrounds = computed(() => ({
  lightImage: props.coverImage,
  darkImage: props.coverImageDark,
}));

const shell = ref();

function defineVars() {
  if (shell.value) {
    shell.value.style.setProperty(
      '--lx-cover-image-light',
      props.coverImage ? `url(${props.coverImage})` : 'none'
    );
    shell.value.style.setProperty(
      '--lx-cover-image-dark',
      props.coverImageDark ? `url(${props.coverImageDark})` : 'none'
    );
    shell.value.style.setProperty('--lx-cover-image-contrast', 'none');
  }
}

watch(
  () => computedBackgrounds.value,
  () => {
    defineVars();
  }
);

watch(
  () => shell.value,
  (element) => {
    if (element && (props.mode === 'cover' || props.mode === 'cover-digives-lite')) {
      nextTick(() => defineVars());
    }
  }
);

const modals = ref(null);
const poppers = ref(null);
const header = ref(null);
const main = ref(null);
const nav = ref(null);
const footer = ref(null);

const isThemingEnabled = computed(() => props.hasThemePicker || props.mode === 'digimaks-lite');

function initializeTheme() {
  if (!isThemingEnabled.value) {
    themeModel.value = 'none';
  }
}

let colorSchemeMeta = null;
let initialColorSchemeContent;

function applyColorSchemeMeta(enabled) {
  colorSchemeMeta?.setAttribute('content', enabled ? 'light dark' : 'light');
}

function setupColorSchemeMeta() {
  const existing = document.head.querySelector('meta[name="color-scheme"]');
  initialColorSchemeContent = existing?.content;
  colorSchemeMeta =
    existing ??
    document.head.appendChild(
      Object.assign(document.createElement('meta'), { name: 'color-scheme' })
    );
  applyColorSchemeMeta(isThemingEnabled.value);
}

function restoreColorSchemeMeta() {
  if (initialColorSchemeContent === undefined) colorSchemeMeta?.remove();
  else colorSchemeMeta.content = initialColorSchemeContent;
}

let themeBeforeDisable;

watch(isThemingEnabled, (enabled) => {
  if (!enabled) themeBeforeDisable = themeModel.value;
  themeModel.value = enabled ? (themeBeforeDisable ?? 'auto') : 'none';
  applyColorSchemeMeta(enabled);
});

onBeforeUnmount(restoreColorSchemeMeta);

function initializeAnimations() {
  const storageKey = `${getSystemId()}-reduced-animations`;

  const storedAnimations = JSON.parse(localStorage.getItem(storageKey));
  isAnimationsAuto.value =
    props.hasReducedAnimations === null &&
    (storedAnimations === null || storedAnimations === 'auto');
  if (isAnimationsAuto.value) {
    defaultReducedAnimations.value = preferredReducedMotion.value !== 'no-preference';
  } else if (props.hasReducedAnimations === null) {
    animationsModel.value = storedAnimations;
  }
  animationModeChange(animationsModel.value, storageKey);
}

function initializeTransparency() {
  const transparencyKey = `${getSystemId()}-reduced-transparency`;

  const storedTransparency = JSON.parse(localStorage.getItem(transparencyKey));
  isTransparencyAuto.value =
    props.hasReducedTransparency === null &&
    (storedTransparency === null || storedTransparency === 'auto');
  if (isTransparencyAuto.value) {
    transparencyToggle.value = preferredReducedTransparency.value !== 'no-preference';
  } else if (props.hasReducedTransparency === null) {
    transparencyModel.value = storedTransparency;
  }
  transparencyModeChange(transparencyModel.value, transparencyKey);
}

function initializeDeviceFonts() {
  const storedValue = localStorage.getItem(deviceFontsStorageKey.value);
  fontToggle.value = storedValue ? JSON.parse(storedValue) : false;
  applyDeviceFonts(deviceFontsModel.value);
}

function initializeTouchMode() {
  const stored = JSON.parse(localStorage.getItem(touchModeStorageKey.value));
  isTouchModeAuto.value = props.isTouchSensitive === null && (stored === null || stored === 'auto');

  if (props.isTouchSensitive === null) {
    touchModeToggle.value = isTouchModeAuto.value ? isTouchMode.value : stored;
  } else {
    touchModeToggle.value = props.isTouchSensitive;
  }
  touchModeChange(touchModeToggle.value);
}

const MOBILE_NAV_OVERLAY_WIDTH_BREAKPOINT = 500;
const MOBILE_NAV_OVERLAY_WIDTH_BREAKPOINT_WIDE = 900;
const MOBILE_NAV_HIDDEN_WIDTH_BREAKPOINT = 800;
const MOBILE_NAV_HIDDEN_WIDTH_BREAKPOINT_WIDE = 900;
const WIDE_COLLAPSE_MODES = new Set(['public', 'latvijalv']);
const NAV_TOGGLE_MENU_WIDTH_BREAKPOINT = 1840;

const navOverlayWidthBreakpoint = computed(() =>
  WIDE_COLLAPSE_MODES.has(resolvedMode.value)
    ? MOBILE_NAV_OVERLAY_WIDTH_BREAKPOINT_WIDE
    : MOBILE_NAV_OVERLAY_WIDTH_BREAKPOINT
);

const NAV_BAR_MODES = new Set(['default', 'full-screen', 'public', 'latvijalv']);

const globalSearchCanMoveToNav = computed(
  () => props.hasGlobalSearch && !props.hideNavBar && NAV_BAR_MODES.has(resolvedMode.value)
);
const globalSearchInNav = computed(
  () => globalSearchCanMoveToNav.value && headerButtonsVisibility.value?.globalSearch === false
);

const navHiddenWidthBreakpoint = computed(() =>
  WIDE_COLLAPSE_MODES.has(resolvedMode.value)
    ? MOBILE_NAV_HIDDEN_WIDTH_BREAKPOINT_WIDE
    : MOBILE_NAV_HIDDEN_WIDTH_BREAKPOINT
);

function isNavOverlayOpen() {
  return !props.hideNavBar && navBarSwitchModel.value === false;
}

function setInert(element, value) {
  if (element) {
    // eslint-disable-next-line no-param-reassign
    element.inert = value;
  }
}

function updateAriaHiddenState() {
  const hasModalChildren = !!modals.value?.hasChildNodes();
  const hideBackgroundForNav = isNavOverlayOpen() && width.value <= navOverlayWidthBreakpoint.value;
  const navHiddenWhenClosed = !isNavOverlayOpen() && width.value <= navHiddenWidthBreakpoint.value;

  setInert(main.value, hasModalChildren || hideBackgroundForNav);
  setInert(footer.value, hasModalChildren || hideBackgroundForNav);
  setInert(header.value, hasModalChildren);

  setInert(nav.value, hasModalChildren || navHiddenWhenClosed);
}

function observeModals() {
  useMutationObserver(modals, updateAriaHiddenState, { childList: true });
}

watch(
  [
    navBarSwitchModel,
    width,
    navOverlayWidthBreakpoint,
    navHiddenWidthBreakpoint,
    () => props.hideNavBar,
    header,
    main,
    nav,
    footer,
  ],
  updateAriaHiddenState,
  { immediate: true }
);

watch(navBarSwitchModel, (isCollapsed, wasCollapsed) => {
  const shouldFocus =
    isCollapsed === false &&
    wasCollapsed !== false &&
    width.value <= NAV_TOGGLE_MENU_WIDTH_BREAKPOINT;

  if (shouldFocus) {
    nextTick(() => {
      if (globalSearchInNav.value) nav.value?.querySelector('.lx-nav-panel')?.focus();
      else focusFirstElementInContainer(nav.value);
    });
  }
});

onMounted(() => {
  initializeTheme();
  setupColorSchemeMeta();
  initializeAnimations();
  initializeTransparency();
  initializeDeviceFonts();
  initializeHotkeys();
  initializeTouchMode();
  defineVars();
  observeModals();
});

function navClick(id = null) {
  emits('navClick', id);
}

const selectedMegaMenuItemModel = computed({
  get() {
    return props.selectedMegaMenuItem;
  },
  set(value) {
    emits('update:selectedMegaMenuItem', value);
  },
});

const iconMapLatvijalv = {
  success: 'check',
  warning: 'notification-warning',
  error: 'notification-warning',
  info: 'notification-info',
};

const iconMapDigives = {
  success: 'notification-success',
  warning: 'notification-warning',
  error: 'notification-error',
  info: 'notification-info',
};

function pickIcon(level, layoutMode) {
  if (layoutMode === 'latvijalv') {
    return iconMapLatvijalv[level] || iconMapLatvijalv.info;
  }
  return iconMapDigives[level] || iconMapDigives.info;
}

function pickSvgTitle(level) {
  return displayTexts.value[`${level}SvgTitle`] || displayTexts.value.svgTitle;
}

const closedAlertsKey = ref(`${getSystemId()}-closed-alerts`);

const closedAlerts = ref(JSON.parse(sessionStorage.getItem(closedAlertsKey.value) || '[]'));

function closeAlert(alert) {
  if (alert && alert.id) {
    if (!closedAlerts.value.includes(alert.id)) {
      closedAlerts.value.push(alert.id);
      sessionStorage.setItem(closedAlertsKey.value, JSON.stringify(closedAlerts.value));
    }
  }
}

const visibleAlerts = computed(() =>
  props.alerts.filter((alert) => alert && !closedAlerts.value.includes(getItemId(alert)))
);

function lvAlertItemClicked(event, alert) {
  if (event.target && event.target.closest('.lx-button')) {
    closeAlert(alert);
    return;
  }
  if (alert && alert.clickable) {
    emits('alertItemClick', alert);
  }
}

function focusFirstMainFocusableElement() {
  focusFirstElementInContainer(main.value);
}

const customButtonOpenedModal = computed({
  get() {
    return props.customButtonOpened;
  },
  set(value) {
    emits('update:customButtonOpened', value);
  },
});

let blinkTimeout = null;

function removeBlink() {
  const button = document.getElementById('lx-shell-custom-button');
  if (!button) return;

  if (blinkTimeout) {
    clearTimeout(blinkTimeout);
    blinkTimeout = null;
  }
  button.classList.remove('custom-button-blink', 'custom-button-after-blink');
}

function blink() {
  const button = document.getElementById('lx-shell-custom-button');
  if (!button) return;
  removeBlink();

  button.classList.add('custom-button-blink');

  blinkTimeout = setTimeout(() => {
    button.classList.remove('custom-button-blink');
    button.classList.add('custom-button-after-blink');
    blinkTimeout = null;
  }, 5000);
}

watch(
  () => props.customButtonBlink,
  (newValue) => {
    if (newValue) {
      blink();
    } else {
      removeBlink();
    }
  }
);

const confirmModalActions = computed(() => {
  const primary = {
    id: 'primary',
    kind: 'primary',
    name:
      props.confirmDialogData?.$state.confirmDialogState.primaryLabel ||
      displayTexts.value.confirmModalPrimaryDefaultLabel,
    busy:
      props.confirmDialogData?.$state.confirmDialogState.primaryBusy === null
        ? props.confirmPrimaryButtonBusy
        : props.confirmDialogData?.$state.confirmDialogState.primaryBusy,
    destructive: props.confirmPrimaryButtonDestructive,
  };
  const secondary = {
    id: 'secondary',
    kind: 'secondary',
    name:
      props.confirmDialogData?.$state.confirmDialogState.secondaryLabel ||
      displayTexts.value.confirmModalSecondaryDefaultLabel,
    busy:
      props.confirmDialogData?.$state.confirmDialogState.secondaryBusy === null
        ? props.confirmSecondaryButtonBusy
        : props.confirmDialogData?.$state.confirmDialogState.secondaryBusy,
  };
  return [primary, secondary];
});

function confirmModalClicked(item) {
  if (item === 'primary') {
    if (props.confirmClosesOnPrimary)
      props.confirmDialogData?.confirm(
        props.confirmDialogData?.$state.confirmDialogState.primaryCallback
      );
    else props.confirmDialogData?.$state.confirmDialogState.primaryCallback();
  } else if (props.confirmClosesOnSecondary)
    props.confirmDialogData?.confirm(
      props.confirmDialogData?.$state.confirmDialogState.secondaryCallback
    );
  else props.confirmDialogData?.$state.confirmDialogState.secondaryCallback();
}

const idleModalActions = computed(() => {
  const primary = {
    id: 'primary',
    kind: 'primary',
    name: displayTexts.value.idleModalPrimaryLabel,
  };
  const secondary = {
    id: 'secondary',
    kind: 'secondary',
    name: displayTexts.value.idleModalSecondaryLabel,
  };
  return [primary, secondary];
});

function idleModalClicked(item) {
  if (item === 'primary') {
    idleModalPrimaryClicked();
  } else {
    idleModalSecondaryClicked();
  }
}

const idleModalDescription = computed(() => {
  if (props.secondsToLive >= 60) {
    const minutes = Math.floor(props.secondsToLive / 60);
    const seconds = props.secondsToLive % 60;
    let description = displayTexts.value.descriptionMinutes.replace('{0}', minutes);
    if (seconds > 0) {
      description += ` ${displayTexts.value.descriptionMinutesSmall.replace('{0}', seconds)}`;
    }
    return description;
  }
  return displayTexts.value.idleDescription.replace('{0}', props.secondsToLive);
});

const spotlight = ref();
const spotlightVisible = ref(false);
const spotlightMounted = ref(false);
const spotlightPendingStart = ref(false);

const spotlightFallback = ref(null);

const spotlightItemCurrentModel = computed({
  get() {
    if (props.spotlightItemCurrent === undefined) {
      return spotlightFallback.value;
    }
    return props.spotlightItemCurrent;
  },
  set(value) {
    spotlightFallback.value = value;
    emits('update:spotlightItemCurrent', value);
  },
});

function spotlightStart() {
  spotlightPendingStart.value = true;

  if (!spotlightMounted.value) {
    spotlightMounted.value = true;
    return;
  }

  if (spotlight.value) {
    spotlight.value.setSpotlightItem(true);
    spotlightPendingStart.value = false;
  }
}

function spotlightEnd() {
  spotlightPendingStart.value = false;
  if (spotlight.value) {
    spotlight.value.spotlightEnd();
  }
}

watch(spotlight, (spotlightInstance) => {
  if (spotlightInstance && spotlightPendingStart.value) {
    spotlightInstance.setSpotlightItem(true);
    spotlightPendingStart.value = false;
  }
});

function toggleSpotlight() {
  if (spotlightVisible.value) spotlightEnd();
  else spotlightStart();
}

const domRefreshTrigger = ref(0);

const viewSpotlightItems = computed(() => {
  const refreshTick = domRefreshTrigger.value;
  return props.spotlightItems?.filter((item) => {
    const elementId = getSpotlightElementId(item);
    return refreshTick >= 0 && (elementId === null || document.getElementById(elementId) != null);
  });
});

let mutationTimeout = null;
let mutationObserver = null;

function startObserver() {
  if (!mutationObserver && props.spotlightItems?.length > 0) {
    useMutationObserver(
      document.body,
      () => {
        if (mutationTimeout) clearTimeout(mutationTimeout);
        mutationTimeout = setTimeout(() => {
          domRefreshTrigger.value += 1;
          mutationTimeout = null;
        }, 100);
      },
      {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['id'],
      }
    );
  }
}

function stopObserver() {
  if (mutationObserver) {
    mutationObserver.stop();
    mutationObserver = null;
  }
}

watch(
  () => props.spotlightItems?.length,
  (newLength) => {
    if (newLength > 0) {
      startObserver();
    } else {
      stopObserver();
    }
  },
  { immediate: true }
);

const closeSignal = ref(false);
provide('closeSignal', closeSignal);

// Header menus and the mega menu close on this signal
function closeMenus() {
  closeSignal.value = !closeSignal.value;
}

function closeEverything() {
  if (navBarSwitchModel.value !== true) {
    navBarSwitchModel.value = true;
  }

  closeMenus();
}

const settingsModal = ref();
const settingsModalMounted = ref(false);

const hotkeyListModal = ref();
const hotkeyListModalMounted = ref(false);

const hotkeyListNames = ref(null);
const hotkeyListOpen = ref(false);

function openHotkeyList() {
  // Read before the modal makes the page inert, and not again while it is open
  if (hotkeyListOpen.value) return;
  hotkeyListOpen.value = true;
  closeMenus();
  hotkeyListNames.value = hotkeys.available.value
    .filter(({ name }) => hotkeys.isUsable(name))
    .map(({ name }) => name);
  hotkeyListModalMounted.value = true;
  nextTick(() => hotkeyListModal.value?.open());
}

provide('lxOpenHotkeyList', openHotkeyList);

hotkeys.register('hotkeyList');
hotkeys.on('hotkeyList', (detail) => {
  // One modal at a time
  if (detail.handled || modals.value?.hasChildNodes()) return;
  // eslint-disable-next-line no-param-reassign
  detail.handled = true;
  openHotkeyList();
});

function handleSettingsClick() {
  if (props.mode === 'full-screen') {
    settingsModalMounted.value = true;
    nextTick(() => {
      settingsModal.value?.open();
    });
    return;
  }
  emits('settingsClick');
  closeEverything();
}

useShellHotkeys(props, {
  helpClicked,
  alertsClicked,
  settingsClicked: handleSettingsClick,
  navClick,
  isNavCollapsed: () => navBarSwitchModel.value,
  openNav: () => navToggle(false),
  isModalOpen: () => Boolean(modals.value?.hasChildNodes()),
  closeMenus,
});

provide(shellContextKey, {
  props,
  width,
  navHiddenWidthBreakpoint,
  globalSearchCanMoveToNav,
  globalSearchInNav,
  shell,
  header,
  main,
  nav,
  footer,
  modals,
  poppers,
  displayTexts,
  themeModel,
  notificationModel,
  selectedLanguageModel,
  deviceFontsModel,
  animationsModel,
  transparencyModel,
  touchModeModel,
  selectedContextPersonModel,
  selectedAlternativeProfileModel,
  pageTitle,
  navBarSwitchModel,
  semiResponsiveView,
  selectedMegaMenuItemModel,
  visibleAlerts,
  customButtonOpenedModal,
  idleModalDescription,
  spotlight,
  spotlightVisible,
  spotlightItemCurrentModel,
  viewSpotlightItems,
  headerButtonsVisibility,
  triggerShowAllClick,
  navToggle,
  navToggleButton,
  goBack,
  goHome,
  logOut,
  languageChange,
  contextPersonChange,
  alternativeProfileChange,
  alertItemClicked,
  alertsClicked,
  loginClicked,
  helpClicked,
  onClosedConfirmModal,
  navClick,
  pickIcon,
  pickSvgTitle,
  closeAlert,
  lvAlertItemClicked,
  focusFirstMainFocusableElement,
  removeBlink,
  blink,
  confirmModalClicked,
  idleModalClicked,
  spotlightStart,
  spotlightEnd,
  toggleSpotlight,
  closeEverything,
  handleSettingsClick,
  emits,
});

defineExpose({ spotlightStart, spotlightEnd, closeEverything });
</script>

<template>
  <transition name="shell-switch">
    <component :is="currentModeComponent" :key="resolvedMode">
      <template #logoSmall>
        <slot name="logoSmall" />
      </template>
      <template #logo>
        <slot name="logo" />
      </template>
      <template #customButtonPanel>
        <slot name="customButtonPanel" />
      </template>
      <template #customButtonSafePanel>
        <slot name="customButtonSafePanel" />
      </template>
      <template #settingsExtra v-if="$slots.settingsExtra">
        <slot name="settingsExtra" />
      </template>
      <template #backdrop>
        <slot name="backdrop" />
      </template>
      <template #coverArea>
        <slot name="coverArea" />
      </template>
      <template #page-header v-if="$slots['page-header']">
        <slot name="page-header" />
      </template>
      <template #header v-if="$slots.header">
        <slot name="header" />
      </template>
      <template #aside-left v-if="$slots['aside-left']">
        <slot name="aside-left" />
      </template>
      <template #aside-right v-if="$slots['aside-right']">
        <slot name="aside-right" />
      </template>
      <template #custom-panel v-if="$slots['custom-panel']">
        <slot name="custom-panel" />
      </template>
      <template #footer v-if="$slots.footer">
        <slot name="footer" />
      </template>
      <slot />
    </component>
  </transition>

  <LxDialog
    v-if="idleModalMounted"
    ref="idleModalRef"
    id="idle-modal"
    kind="warning"
    :label="displayTexts.idleModalLabel"
    :description="idleModalDescription"
    :buttonSecondaryIsCancel="false"
    :disableClosing="true"
    :escEnabled="false"
    :actionDefinitions="idleModalActions"
    :texts="displayTexts"
    @actionClick="idleModalClicked"
  />

  <LxDialog
    v-if="confirmModalMounted"
    ref="confirmModal"
    :id="props.confirmDialogData?.$state.confirmDialogState?.id ?? generateUUID()"
    :kind="props.confirmDialogData?.$state.confirmDialogState.kind ?? 'question'"
    :label="props.confirmDialogData?.$state.confirmDialogState.title"
    :description="props.confirmDialogData?.$state.confirmDialogState.message"
    :buttonSecondaryIsCancel="false"
    :disableClosing="props.confirmDialogData?.$state.confirmDialogState?.disableClosing ?? false"
    :escEnabled="props.confirmDialogData?.$state.confirmDialogState.escEnabled"
    :actionDefinitions="confirmModalActions"
    :texts="displayTexts"
    @actionClick="confirmModalClicked"
    @close="onClosedConfirmModal"
  />

  <LxSpotlight
    v-if="spotlightMounted"
    ref="spotlight"
    :items="viewSpotlightItems"
    :hasItemCounter="props.spotlightHasCounter"
    :hasShowMore="props.spotlightHasShowMore"
    :shellMode="props.mode"
    :shellNavItems="props.navItems"
    :texts="displayTexts.spotlight"
    v-model="spotlightItemCurrentModel"
    v-model:visible="spotlightVisible"
    @showMore="emits('spotlightShowMore', spotlightItemCurrentModel)"
  />

  <LxNotification
    v-if="notificationMounted"
    id="lx-shell-notification-list"
    v-model="notificationModel"
  />

  <LxModal
    ref="settingsModal"
    id="settings-modal"
    :label="displayTexts.accessibilitySettings.title"
    size="l"
    :action-definitions="[
      {
        id: 'close',
        name: displayTexts.close,
        kind: 'secondary',
        destructive: false,
      },
    ]"
  >
    <LxAccessibilitySettings
      v-if="settingsModalMounted"
      id="settings-modal-content"
      :texts="displayTexts.accessibilitySettings"
    />
  </LxModal>

  <LxModal
    ref="hotkeyListModal"
    id="lx-hotkey-list-modal"
    :label="displayTexts.hotkeys"
    size="m"
    :texts="{ close: displayTexts.close }"
    @close="hotkeyListOpen = false"
  >
    <LxHotkeyList
      v-if="hotkeyListModalMounted"
      id="lx-hotkey-list-modal-content"
      :names="hotkeyListNames"
    />
  </LxModal>
</template>
