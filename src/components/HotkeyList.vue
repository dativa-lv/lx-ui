<script setup>
import { computed } from 'vue';
import LxKeyTip from '@/components/KeyTip.vue';
import LxList from '@/components/list/List.vue';
import useHotkeys from '@/hooks/useHotkeys';
import { getDisplayTexts } from '@/utils/generalUtils';
import { getAriaKeyShortcuts, getHotkeyLabels } from '@/utils/hotkeyUtils';
import { capitalizeFirstLetter, generateUUID } from '@/utils/stringUtils';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  hasSearch: { type: Boolean, default: true },
  names: { type: Array, default: null }, // only these hotkeys, e.g. the ones usable when opened
  texts: { type: Object, default: () => ({}) },
});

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
  hotkeyGlobalSearch: 'Atvērt meklētāju',
  hotkeyHotkeyList: 'Atvērt īsinājumtaustiņu sarakstu',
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

function keySpellings(keys) {
  const apple = getHotkeyLabels(keys, { apple: true });
  const other = getHotkeyLabels(keys, { apple: false });
  return [apple, other]
    .flatMap((labels) => [labels.join(''), labels.join(' '), labels.join('+')])
    .concat(getAriaKeyShortcuts(keys) || [])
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
      description: keySpellings(item.keys),
    }))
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
      :hasSearch="hasSearch && items.length > 0"
      :texts="listTexts"
    >
      <template #customItem="item">
        <div class="lx-hotkey-list-item">
          <span class="lx-hotkey-list-label">{{ item.name }}</span>
          <LxKeyTip :value="item.id" />
        </div>
      </template>
    </LxList>
  </div>
</template>
