<script setup>
import { computed } from 'vue';
import { getHotkeyLabels } from '@/utils/hotkeyUtils';

const props = defineProps({
  value: { type: [String, Array, Object], default: null }, // hotkey name, keys array or { name, keys }
});

const labels = computed(() => getHotkeyLabels(props.value));
</script>
<template>
  <kbd v-if="labels.length" class="lx-key-tip" data-component="lx-key-tip">
    <kbd v-for="(label, index) in labels" :key="index" class="lx-key-tip-key">{{ label }}</kbd>
  </kbd>
</template>
