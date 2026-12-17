<script setup>
import { computed } from 'vue';
import { foldToAscii, splitByQuery } from '@/utils/stringUtils';

const props = defineProps({
  value: { type: String, default: null },
  searchString: { type: String, default: null },
  mode: { type: String, default: 'default' }, // default, words
});

function splitByPhrase(searchString, value) {
  if (searchString) {
    const formattedVal = foldToAscii(value)?.toLowerCase();
    const formattedSearch = foldToAscii(searchString)?.toLowerCase();
    const foundIndex = formattedVal?.indexOf(formattedSearch);
    if (foundIndex >= 0) {
      const len = searchString.length;
      return [
        { text: value.substring(0, foundIndex), match: false },
        { text: value.substring(foundIndex, foundIndex + len), match: true },
        { text: value.substring(foundIndex + len), match: false },
      ].filter((part) => part.text);
    }
  }
  return value ? [{ text: value, match: false }] : [];
}

const parts = computed(() =>
  props.mode === 'words'
    ? splitByQuery(props.searchString, props.value)
    : splitByPhrase(props.searchString, props.value)
);
</script>
<template>
  <span>
    <template v-for="(part, index) in parts" :key="index">
      <span v-if="part.match" class="lx-highlight">{{ part.text }}</span>
      <template v-else>{{ part.text }}</template>
    </template>
  </span>
</template>
