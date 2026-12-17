<script setup>
import { computed, ref } from 'vue';
import LxKeyTip from '@/components/KeyTip.vue';
import LxList from '@/components/list/List.vue';
import LxSearchableText from '@/components/SearchableText.vue';
import useHotkeys from '@/hooks/useHotkeys';
import { getDisplayTexts } from '@/utils/generalUtils';
import { getAriaKeyShortcuts, getHotkeyComboLabels, isNavHotkey } from '@/utils/hotkeyUtils';
import { capitalizeFirstLetter, generateUUID } from '@/utils/stringUtils';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  hasSearch: { type: Boolean, default: true },
  names: { type: Array, default: null }, // only these hotkeys, e.g. the ones usable when opened
  texts: { type: Object, default: () => ({}) },
});

const NAV_GROUP = 'navigation';

const textsDefault = {
  empty: 'Šajā skatā nav pieejamu īsinājumtaustiņu.',
  searchPlaceholder: 'Meklēt darbību vai īsinājumtaustiņu',
  search: 'Meklēt',
  clear: 'Notīrīt',
  overflowMenu: 'Atvērt papildu iespējas',
  notFound: 'Nav atrasts:',
  hotkeySave: 'Saglabāt',
  hotkeyHelp: 'Palīdzība',
  hotkeyEdit: 'Labot',
  hotkeySearch: 'Meklēt',
  hotkeyCopy: 'Kopēt',
  hotkeyPaste: 'Ielīmēt',
  hotkeyCut: 'Izgriezt',
  hotkeyUndo: 'Atsaukt',
  hotkeyRedo: 'Atcelt atsaukšanu',
  hotkeyExport: 'Eksportēt',
  hotkeyImport: 'Importēt',
  hotkeyAlerts: 'Atvērt paziņojumus',
  hotkeyMegaMenu: 'Atvērt lietotņu izvēlni',
  hotkeyAccessibilitySettings: 'Atvērt piekļūstamības iestatījumus',
  hotkeyGlobalSearch: 'Atvērt meklētāju',
  hotkeyHotkeyList: 'Atvērt īsinājumtaustiņu sarakstu',
  navigation: 'Navigācija',
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxHotkeyList'));

const listTexts = computed(() => ({
  placeholder: displayTexts.value.searchPlaceholder,
  search: displayTexts.value.search,
  clear: displayTexts.value.clear,
  overflowMenu: displayTexts.value.overflowMenu,
  notFoundSearch: displayTexts.value.notFound,
  noItems: displayTexts.value.empty,
}));

const hotkeys = useHotkeys();

// The custom item does not get the search string, so it is kept here for the highlight
const searchString = ref('');

function keySpellings(combos) {
  return [
    ...getHotkeyComboLabels(combos, { apple: true }),
    ...getHotkeyComboLabels(combos, { apple: false }),
  ]
    .flatMap((labels) => [labels.join(''), labels.join(' '), labels.join('+')])
    .concat(getAriaKeyShortcuts(combos) || [])
    .join(' ');
}

// LxList searches `description`, which the custom item does not show, so it holds the keys
const items = computed(() =>
  hotkeys.available.value
    .filter((item) => !props.names || props.names.includes(item.name))
    .map((item) => ({
      id: item.name,
      name:
        item.label || displayTexts.value[`hotkey${capitalizeFirstLetter(item.name)}`] || item.name,
      description: keySpellings(item.combos),
      combos: item.combos,
      group: isNavHotkey(item.name) ? NAV_GROUP : null,
    }))
);

const groupDefinitions = computed(() =>
  items.value.some((item) => item.group === NAV_GROUP)
    ? [{ id: NAV_GROUP, name: displayTexts.value.navigation, expanded: true }]
    : null
);
</script>
<template>
  <div
    :id="id"
    class="lx-hotkey-list"
    :class="{ 'lx-hotkey-list-disabled': !hotkeys.enabled.value }"
    data-component="lx-hotkey-list"
  >
    <LxList
      :id="`${id}-list`"
      :items="items"
      listType="2"
      :groupDefinitions="groupDefinitions"
      hideFilteredItems
      includeUnspecifiedGroups
      :hasSearch="hasSearch && items.length > 0"
      :texts="listTexts"
      v-model:searchString="searchString"
    >
      <template #customItem="item">
        <div class="lx-hotkey-list-item">
          <LxSearchableText
            mode="words"
            class="lx-hotkey-list-label"
            :value="item.name"
            :search-string="searchString"
          />
          <div class="lx-hotkey-list-keys">
            <LxKeyTip v-for="(combo, index) in item.combos" :key="index" :value="combo" />
          </div>
        </div>
      </template>
    </LxList>
  </div>
</template>
