<script setup>
import { computed, ref, watch } from 'vue';
import CountryFlag from 'vue-country-flag-next';
import useLx from '@/hooks/useLx';
import LxEmptyValue from '@/components/EmptyValue.vue';
import { getDisplayTexts } from '@/utils/generalUtils';
import { generateUUID } from '@/utils/stringUtils';
import { useBuilderRegistration } from '@/utils/builderUtils';
import { getLoadedCountryFormatter, loadCountryFormatter } from '@/utils/countryNameLoader';

const props = defineProps({
  id: {
    type: String,
    default: () => generateUUID(),
  },
  value: {
    type: [String, Object],
    default: null,
  },
  idAttribute: {
    type: String,
    default: 'id',
  },
  nameAttribute: {
    type: String,
    default: 'name',
  },
  size: {
    type: String,
    default: 'm',
    options: ['s', 'm', 'l'],
    group: 'main',
    sequence: 1,
  },
  title: {
    type: String,
    default: '',
    group: 'main',
    sequence: 2,
  },
  locale: {
    type: String,
    default: () => useLx().getGlobals()?.locale?.locale || 'lv',
    options: ['lv', 'en'],
    group: 'additional',
    sequence: 2,
  },
  meaningful: {
    type: Boolean,
    default: true,
    group: 'additional',
    sequence: 3,
  },
  texts: { type: Object, default: () => ({}), group: 'additional', sequence: 1 },
  builderOptions: {
    type: Object,
    default: () => ({
      innerComponent: false,
      schemaPath: null,
      componentStack: null,
      useRegistry: false,
      customItemPath: null,
    }),
  },
});

const textsDefault = {
  emptyValue: 'Nav norādīts',
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxFlag'));

const FLAG_SIZES = new Set(['s', 'm', 'l']);

const countryName = ref('');

const sizeClass = computed(() => (FLAG_SIZES.has(props.size) ? props.size : 'm'));

function getTrimmedString(value) {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

const flagCode = computed(() => {
  if (props.value && typeof props.value === 'object') {
    return getTrimmedString(props.value[props.idAttribute]);
  }
  return getTrimmedString(props.value);
});

const flagName = computed(() => {
  if (props.value && typeof props.value === 'object') {
    return getTrimmedString(props.value[props.nameAttribute]);
  }
  return '';
});

const hasFlag = computed(() => !!flagCode.value);
const hasName = computed(() => !!flagName.value);

watch(
  [flagCode, () => props.locale, () => props.title, flagName],
  async ([code, locale, title, name]) => {
    if (title || name || !code) {
      countryName.value = '';
      return;
    }
    // A flag created while printing needs its name before the page is captured
    const format = getLoadedCountryFormatter() ?? (await loadCountryFormatter());
    countryName.value = format(code, locale) ?? '';
  },
  { immediate: true }
);

const flagTitle = computed(() => props.title || flagName.value || countryName.value);

useBuilderRegistration('LxFlag', props, { texts: textsDefault });
</script>
<template>
  <div
    :id="id"
    :data-id="id"
    :class="hasFlag && ['lx-flag', `lx-flag-${sizeClass}`, { 'lx-flag-image-only': !hasName }]"
    data-component="lx-flag"
  >
    <template v-if="hasFlag">
      <div
        class="lx-flag-image lx-first-line-icon"
        role="img"
        :aria-label="flagTitle"
        :aria-hidden="!meaningful"
        v-tooltip="flagTitle"
      >
        <CountryFlag :country="flagCode" size="big" />
      </div>
      <div v-if="hasName" class="lx-data lx-flag-text lx-first-line-text">{{ flagName }}</div>
    </template>
    <LxEmptyValue
      v-else
      :id="`${id}-empty-value`"
      :texts="{ emptyValue: displayTexts.emptyValue }"
    />
  </div>
</template>
