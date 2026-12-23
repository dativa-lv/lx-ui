<script setup>
import { ref, computed, watch, inject } from 'vue';
import { useWindowSize } from '@vueuse/core';
import LxIcon from '@/components/Icon.vue';
import LxDataBlock from '@/components/DataBlock.vue';
import LxButton from '@/components/Button.vue';
import LxStack from '@/components/Stack.vue';
import LxValuePicker from '@/components/ValuePicker.vue';
import LxLink from '@/components/Link.vue';
import LxHotkeyList from '@/components/HotkeyList.vue';
import useHotkeys from '@/hooks/useHotkeys';
import { getDisplayTexts } from '@/utils/generalUtils';
import { getInitialProps } from '@/utils/accessibilityUtils';
import { capitalizeFirstLetter, generateUUID } from '@/utils/stringUtils';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  headingTag: { type: String, default: 'div' }, // h1, h2, h3, h4, h5, h6, div
  headingLevel: { type: Number, default: null }, // 1-6, default 2 (3 inside a modal)
  texts: { type: Object, default: () => ({}) },
});

const textsDefault = {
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
  hotkeysDescription:
    'Īsinājumtaustiņi ļauj izpildīt biežāk lietotās darbības ar tastatūras taustiņu kombinācijām. Tos var izslēgt, ja tie traucē palīgtehnoloģiju vai pārlūka taustiņu kombinācijām.',
  hotkeysAvailable: 'Šajā skatā pieejamie īsinājumtaustiņi:',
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
  hotkeysOn: 'Ieslēgt',
  hotkeysOff: 'Izslēgt',
  contrastOn: 'Ieslēgt',
  contrastOff: 'Izslēgt',
  contrastTitle: 'Kontrasts',
  contrastDescription:
    'Kontrasta režīms samazina izmantoto krāsu skaitu un paaugstina kontrastu, uzlabojot teksta salasāmību un ļaujot vieglāk atšķirt saskarnes elementus. Īpaši piemērots lietotājiem ar redzes traucējumiem vai krāsu uztveres problēmām.',
  contrastLinkLabel: 'Piekļūstamības standarti (WCAG Technique G174)',
};

const displayTexts = computed(() =>
  getDisplayTexts(props.texts, textsDefault, 'LxAccessibilitySettings')
);

const insideModal = inject('insideModal', ref(false));

const { width: windowWidth } = useWindowSize();

const blockSize = computed(() => (windowWidth.value <= 800 ? 'm' : 'l'));

const blocks = [
  {
    id: 'theme',
    icon: 'theme',
    label: 'themeTitle',
    section: 'appearance',
  },
  {
    id: 'contrast',
    icon: 'theme-contrast',
    label: 'contrastTitle',
    description: 'contrastDescription',
    section: 'appearance',
  },
  {
    id: 'transparency',
    icon: 'transparency',
    label: 'transparencyTitle',
    description: 'transparencyDescription',
    section: 'appearance',
  },
  {
    id: 'animations',
    icon: 'animation',
    label: 'animationsTitle',
    description: 'animationsDescription',
    section: 'animations',
  },
  {
    id: 'fonts',
    icon: 'text',
    label: 'fontsTitle',
    description: 'fontsDescription',
    section: 'fonts',
  },
  {
    id: 'touchMode',
    icon: 'touchMode',
    label: 'touchModeTitle',
    description: 'touchModeDescription',
    section: 'interactions',
  },
  {
    id: 'hotkeys',
    icon: 'hotkey',
    label: 'hotkeysTitle',
    description: 'hotkeysDescription',
    section: 'interactions',
  },
];

const toggleTextMap = {
  contrast: { yes: 'contrastOn', no: 'contrastOff' },
  transparency: { yes: 'reduceTransparencyOn', no: 'reduceTransparencyOff' },
  animations: { yes: 'reduceMotionOn', no: 'reduceMotionOff' },
  fonts: { yes: 'systemFontsOn', no: 'systemFontsOff' },
  touchMode: { yes: 'touchModeOn', no: 'touchModeOff' },
  hotkeys: { yes: 'hotkeysOn', no: 'hotkeysOff' },
};

const guidelineLinks = {
  contrast: {
    href: 'https://www.w3.org/WAI/WCAG22/Techniques/general/G174',
    label: 'contrastLinkLabel',
  },
  transparency: {
    href: 'https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html',
    label: 'transparencyLinkLabel',
  },
  animations: {
    href: 'https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html',
    label: 'animationsLinkLabel',
  },
};

const hotkeys = useHotkeys();

const shellModels = {
  animations: inject('hasReducedAnimations'),
  transparency: inject('hasReducedTransparency'),
  fonts: inject('hasDeviceFonts'),
  theme: inject('theme'),
  contrast: inject('theme'),
  touchMode: inject('isTouchMode'),
  hotkeys: hotkeys.enabled,
};

const preferenceModels = {
  animations: inject('reducedAnimationsPreference', null),
  transparency: inject('reducedTransparencyPreference', null),
  touchMode: inject('touchModePreference', null),
};

const blockExpanderModels = ref(Object.fromEntries(blocks.map((item) => [item.id, false])));
const shellKeys = Object.keys(shellModels);
const isInverted = (id) => id === 'animations' || id === 'transparency';

const sections = computed(() => {
  const map = {};
  blocks.forEach((item) => {
    if (!map[item.section]) map[item.section] = [];
    map[item.section].push(item);
  });
  return map;
});

const availableThemes = inject('availableThemes', ref([]));

const themeOrder = new Set(['auto', 'light', 'dark']);

const hasContrastTheme = computed(() => availableThemes.value.includes('contrast'));

const themeDisplayItems = computed(() =>
  [
    ...[...themeOrder].filter((id) => availableThemes.value.includes(id)),
    ...availableThemes.value.filter((id) => !themeOrder.has(id) && id !== 'contrast'),
  ].map((id) => {
    const capitalizedId = capitalizeFirstLetter(id);

    return {
      id,
      icon: `theme-${id}`,
      name: displayTexts.value[`theme${capitalizedId}`],
      description: displayTexts.value[`theme${capitalizedId}Description`],
    };
  })
);

function getShellModel(id) {
  return preferenceModels[id] ?? shellModels[id];
}

function isBlockVisible(id) {
  if (id === 'theme') return themeDisplayItems.value.length > 0;
  if (id === 'contrast') return hasContrastTheme.value;
  return true;
}

const baseTheme = inject('baseTheme');
const defaultBaseTheme = computed(() => themeDisplayItems.value[0]?.id ?? 'auto');
const isContrastOn = computed(() => shellModels.theme.value === 'contrast');

function getBaseTheme() {
  return baseTheme.value ?? defaultBaseTheme.value;
}

function getIndicatorValue(id) {
  const { value } = getShellModel(id);

  switch (id) {
    case 'theme':
      return isContrastOn.value ? getBaseTheme() : value;
    case 'contrast':
      return isContrastOn.value ? 'on' : 'off';
    default:
      if (value === 'auto') return value;
      return (isInverted(id) ? !value : value) ? 'on' : 'off';
  }
}

function setShellValue(id, value) {
  switch (id) {
    case 'theme':
      baseTheme.value = value;
      if (!isContrastOn.value) shellModels.theme.value = value;
      break;
    case 'contrast':
      shellModels.theme.value = value === 'on' ? 'contrast' : getBaseTheme();
      break;
    default:
      if (value === 'auto') {
        getShellModel(id).value = value;
      } else {
        const isOn = value === 'on';
        getShellModel(id).value = isInverted(id) ? !isOn : isOn;
      }
  }
}

const blockToggleModels = ref(
  Object.fromEntries(shellKeys.map((id) => [id, getIndicatorValue(id)]))
);

shellKeys.forEach((id) => {
  watch(
    () => blockToggleModels.value[id],
    (value) => {
      if (value !== getIndicatorValue(id)) {
        setShellValue(id, value);
      }
    }
  );

  watch(
    () => getShellModel(id).value,
    () => {
      blockToggleModels.value[id] = getIndicatorValue(id);
    },
    { immediate: true }
  );
});

function getOptionItems(id) {
  if (id === 'theme') {
    return themeDisplayItems.value.map(({ id: themeId, icon, name }) => ({
      id: themeId,
      icon,
      name,
    }));
  }

  const items = [
    { id: 'on', icon: 'accept', name: displayTexts.value[toggleTextMap[id].yes] },
    { id: 'off', icon: 'deny', name: displayTexts.value[toggleTextMap[id].no] },
  ];

  if (preferenceModels[id]) {
    items.unshift({
      id: 'auto',
      icon: 'mode-auto',
      name: displayTexts.value.themeAuto,
    });
  }

  return items;
}

function getResetValue(id, initial) {
  switch (id) {
    case 'theme':
      return initial.theme !== 'contrast' ? initial.theme : defaultBaseTheme.value;
    case 'contrast':
      return initial.theme === 'contrast' ? 'on' : 'off';
    case 'fonts':
      return initial.fonts ? 'on' : 'off';
    case 'hotkeys':
      return 'on';
    default:
      if (preferenceModels[id]) return 'auto';
      return initial[id] ? 'on' : 'off';
  }
}

function resetAccessibilitySettings() {
  const initial = getInitialProps();

  shellKeys.forEach((id) => {
    blockToggleModels.value[id] = getResetValue(id, initial);
  });
}

const headingTag = computed(() => {
  if (['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(props.headingTag)) {
    return props.headingTag;
  }
  return 'div';
});

const headingLevel = computed(() => {
  if (headingTag.value !== 'div') {
    return Number(headingTag.value.slice(1));
  }
  if (props.headingLevel !== null && props.headingLevel !== undefined) {
    return Math.min(6, Math.max(1, Math.round(props.headingLevel)));
  }
  return insideModal.value ? 3 : 2;
});

const headingAttrs = computed(() => {
  if (headingTag.value === 'div') {
    return { role: 'heading', 'aria-level': headingLevel.value };
  }
  return {};
});
</script>

<template>
  <div :id="id" class="lx-accessibility-settings-wrapper">
    <template v-for="(blocksInSection, section) in sections" :key="section">
      <div :id="`${id}-section-${section}`" class="lx-accessibility-settings-block">
        <component :is="headingTag" v-bind="headingAttrs" :class="`heading-${headingLevel}`">
          {{ displayTexts[section] }}
        </component>
        <template v-for="block in blocksInSection" :key="block.id">
          <LxDataBlock
            v-if="isBlockVisible(block.id)"
            :id="`${id}-${block.id}`"
            :size="blockSize"
            :expandable="true"
            v-model="blockExpanderModels[block.id]"
          >
            <template #customHeader>
              <LxStack
                mode="grid"
                orientation="horizontal"
                horizontalAlignment="stretch"
                verticalAlignment="center"
                :horizontalConfig="[1, 'auto']"
              >
                <LxStack
                  mode="grid"
                  orientation="horizontal"
                  horizontalAlignment="stretch"
                  verticalAlignment="center"
                  :horizontalConfig="[1, 'auto']"
                >
                  <LxStack
                    mode="grid"
                    orientation="horizontal"
                    kind="compact"
                    :horizontalConfig="['auto', 1]"
                  >
                    <div class="lx-icons"><LxIcon :value="block.icon" /></div>
                    <LxStack verticalAlignment="center" kind="compact">
                      <div :id="`${id}-${block.id}-label`" class="lx-primary">
                        {{ displayTexts[block.label] }}
                      </div>
                      <div v-if="block.id !== 'theme'" class="lx-secondary">
                        {{ displayTexts[block.description] }}
                      </div>
                    </LxStack>
                  </LxStack>
                  <LxValuePicker
                    variant="indicator"
                    v-if="
                      windowWidth >= 500 && (block.id !== 'theme' || !blockExpanderModels[block.id])
                    "
                    :id="`${id}-${block.id}-indicator`"
                    v-model="blockToggleModels[block.id]"
                    :items="getOptionItems(block.id)"
                    selectionKind="single"
                    :labelId="`${id}-${block.id}-label`"
                    @click.stop
                    @keydown.space.stop
                    @keyup.space.stop
                    @keyup.enter.stop
                  />
                </LxStack>
                <div class="lx-indications">
                  <LxIcon :value="blockExpanderModels[block.id] ? 'chevron-up' : 'chevron-down'" />
                </div>
              </LxStack>
            </template>
            <template v-if="block.id !== 'theme'">
              <div class="lx-accessibility-settings-block-content">
                <LxValuePicker
                  v-if="windowWidth < 500"
                  variant="indicator"
                  :id="`${id}-${block.id}-indicator`"
                  v-model="blockToggleModels[block.id]"
                  :items="getOptionItems(block.id)"
                  selectionKind="single"
                  :labelId="`${id}-${block.id}-label`"
                />
                <div class="lx-data">
                  {{ displayTexts[block.description] }}
                </div>
                <div
                  v-if="block.id === 'hotkeys' && hotkeys.enabled.value"
                  class="lx-accessibility-settings-hotkeys"
                >
                  <div :id="`${id}-hotkeys-available`" class="lx-primary">
                    {{ displayTexts.hotkeysAvailable }}
                  </div>
                  <LxHotkeyList :id="`${id}-hotkeys-list`" />
                </div>
              </div>
              <LxLink
                v-if="guidelineLinks[block.id]"
                :id="`${id}-${block.id}-guideline-link`"
                :href="guidelineLinks[block.id].href"
              >
                {{ displayTexts[guidelineLinks[block.id].label] }}
              </LxLink>
            </template>
            <div v-else-if="block.id === 'theme'" class="lx-theme-item-wrapper">
              <LxValuePicker
                variant="tiles-custom"
                :id="`${id}-${block.id}-tiles`"
                v-model="blockToggleModels[block.id]"
                :items="themeDisplayItems"
                selectionKind="single"
                :labelId="`${id}-${block.id}-label`"
              >
                <template #customItem="{ icon, name, iconSet, description }">
                  <div class="lx-theme-item-content">
                    <LxIcon :value="icon" :iconSet="iconSet"></LxIcon>
                    <div class="lx-value-picker-tile-name">{{ name }}</div>
                    <div class="lx-value-picker-description">{{ description }}</div>
                  </div>
                </template>
              </LxValuePicker>
            </div>
          </LxDataBlock>
        </template>
      </div>
    </template>
    <LxButton
      :id="`${id}-reset-button`"
      :label="displayTexts.reset"
      icon="reset"
      kind="tertiary"
      @click="resetAccessibilitySettings"
    />
  </div>
</template>
