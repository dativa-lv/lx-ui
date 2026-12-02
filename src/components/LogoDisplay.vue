<script setup>
import { computed, inject, ref, watch } from 'vue';
import { getLogo, getAltText } from '@/utils/logoUtils';
import usePrintMode from '@/hooks/usePrintMode';

const props = defineProps({
  value: { type: String, default: 'dativa' },
  kind: { type: String, default: 'default' }, // 'default' - 16:9 format, 'square' - 1:1 format
  size: { type: String, default: 'auto' }, // 'auto', 's', 'm', 'l'
  theme: { type: String, default: 'auto' }, // 'auto', 'light', 'dark'
});

const systemTheme = inject('theme', { state: { value: null } });
const printMode = usePrintMode();

const resolvedTheme = computed(() => {
  if (props.theme === 'auto') {
    // Temporarily default to dark logos in contrast theme until mono logos are added
    return systemTheme.state?.value === 'light' ? 'light' : 'dark';
  }
  return props.theme;
});

const colorScheme = computed(() => (props.theme === 'auto' ? null : props.theme));

const altText = computed(() => getAltText(props.value));

async function resolveSources(value, kind, size, theme) {
  const sizes = size === 'auto' ? ['s', 'm', 'l'] : [size];
  const urls = await Promise.all(sizes.map((logoSize) => getLogo(value, kind, logoSize, theme)));
  return Object.fromEntries(sizes.map((logoSize, index) => [logoSize, urls[index]]));
}

// Logos are loaded lazily, so getLogo is async — resolve URLs into refs.
const screenSources = ref({});
const lightSources = ref({});

watch(
  [() => props.value, () => props.kind, () => props.size, resolvedTheme],
  async ([value, kind, size, theme]) => {
    screenSources.value = await resolveSources(value, kind, size, theme);
    // Paper is light; printing gives no time to fetch, so the light logos are loaded up front
    lightSources.value =
      theme === 'light' ? screenSources.value : await resolveSources(value, kind, size, 'light');
    if (theme !== 'light') {
      Object.values(lightSources.value).forEach((url) => {
        if (url) new Image().src = url;
      });
    }
  },
  { immediate: true }
);

const sources = computed(() => (printMode.value ? lightSources.value : screenSources.value));
const srcS = computed(() => sources.value.s ?? '');
const srcM = computed(() => sources.value.m ?? '');
const srcL = computed(() => sources.value.l ?? '');
const srcFixed = computed(() => sources.value[props.size] ?? '');
</script>

<template>
  <picture v-if="size === 'auto'" :style="{ colorScheme }">
    <source :srcset="srcL" media="(min-resolution: 3dppx)" />
    <source :srcset="srcM" media="(min-resolution: 2dppx)" />
    <img :src="srcS" :alt="altText" />
  </picture>

  <img v-else :src="srcFixed" :alt="altText" :style="{ colorScheme }" />
</template>
