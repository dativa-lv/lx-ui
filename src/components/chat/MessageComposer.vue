<script setup>
import { computed, nextTick, ref, watch } from 'vue';
import { useElementSize, useMediaQuery } from '@vueuse/core';
import { generateUUID } from '@/utils/stringUtils';
import LxTextArea from '@/components/TextArea.vue';
import LxToolbar from '@/components/Toolbar.vue';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  text: { type: String, default: null },
  loading: { type: Boolean, default: false },
  busy: { type: Boolean, default: false },
  texts: { type: Object, default: () => ({}) },
});

const emit = defineEmits(['send']);

const isTouchMode = useMediaQuery('(pointer: coarse), (pointer: none)');

const composerRef = ref(null);
// Border-box width: set by the parent, so the stacked layout's border does not change it.
const { width: composerWidth } = useElementSize(composerRef, undefined, { box: 'border-box' });
const rawText = ref(props.text ?? '');

watch(
  () => props.text,
  (value) => {
    rawText.value = value ?? '';
  }
);

const normalizedText = computed(() => rawText.value.trim());
const canSend = computed(() => normalizedText.value.length > 0);
const isLoading = computed(() => props.loading);
const isBusy = computed(() => props.busy);

// Beside by default; flips to stacked (toolbar on its own row) once the text no longer fits at the beside width.
const isMultiline = ref(false);

const sendActions = computed(() => [
  {
    id: 'send',
    name: props.texts.send,
    icon: 'submit',
    kind: 'primary',
    variantForce: composerWidth.value < 500 ? 'icon-only' : 'default',
    area: 'right',
    disabled: !canSend.value,
    loading: isLoading.value,
    busy: isBusy.value,
  },
]);

function send() {
  if (!canSend.value || isLoading.value || isBusy.value) {
    return;
  }

  const value = {
    text: normalizedText.value,
    // other properties can be added here if needed, such as files, etc.
  };

  emit('send', value);

  rawText.value = '';
}

function onAction(actionId) {
  if (actionId === 'send') {
    send();
  }
}

function onKeydown(event) {
  if (event.key === 'Enter' && !event.shiftKey && !isTouchMode.value) {
    event.preventDefault();
    send();
  }
}

// Font styles the hidden mirror copies from the real textarea; being a textarea itself, it already wraps the same way.
const MIRRORED_FONT_STYLES = new Set([
  'fontFamily',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'letterSpacing',
  'wordSpacing',
  'textTransform',
  'tabSize',
]);

const mirrorRef = ref(null);

// Composer width minus the textarea's text width in the beside layout (toolbar, gap, textarea padding and borders).
// Read only while beside: the stacked layout changes the borders and the toolbar width, and measuring there
// would give a different wrap width, which makes the layout bounce at the boundary.
let besideOffset = 0;

function toPx(value) {
  const px = Number.parseFloat(value);
  return Number.isFinite(px) ? px : 0;
}

function readTextWidth(el, style) {
  return (
    el.getBoundingClientRect().width -
    toPx(style.borderLeftWidth) -
    toPx(style.borderRightWidth) -
    toPx(style.paddingLeft) -
    toPx(style.paddingRight)
  );
}

function wrapsAt(width, textareaStyle) {
  const mirror = mirrorRef.value;
  MIRRORED_FONT_STYLES.forEach((prop) => {
    mirror.style[prop] = textareaStyle[prop];
  });
  mirror.style.width = `${width}px`;

  mirror.value = 'X';
  const singleLineHeight = mirror.scrollHeight;
  mirror.value = rawText.value;
  return mirror.scrollHeight > singleLineHeight + 1;
}

function measure() {
  const textarea = composerRef.value?.querySelector('textarea.lx-text-area-dynamic');
  if (!textarea || !mirrorRef.value) {
    return;
  }

  // The composer's border-box width is set by its parent, so it is the same in both layouts.
  const fullWidth = composerRef.value.getBoundingClientRect().width;
  if (!fullWidth) {
    return;
  }
  const textareaStyle = getComputedStyle(textarea);
  if (!isMultiline.value) {
    besideOffset = fullWidth - readTextWidth(textarea, textareaStyle);
  }

  isMultiline.value =
    rawText.value.includes('\n') || wrapsAt(fullWidth - besideOffset, textareaStyle);
}

watch(rawText, measure, { flush: 'post' });

// On a resize the toolbar width can change, so the beside offset is read again. If stacked, switch to beside
// first: both DOM updates happen before the next paint, so the switch is never visible.
watch(
  composerWidth,
  async () => {
    if (isMultiline.value) {
      isMultiline.value = false;
      await nextTick();
    }
    measure();
  },
  { flush: 'post' }
);
</script>

<template>
  <div
    ref="composerRef"
    class="lx-chat-composer"
    :class="{ 'lx-chat-composer-multiline lx-complex-input': isMultiline }"
  >
    <LxTextArea
      v-model="rawText"
      :id="`${id}-input`"
      class="lx-chat-composer-field"
      :placeholder="texts.placeholder"
      :dynamicHeight="true"
      :disabled="isLoading || isBusy"
      @keydown="onKeydown"
    />
    <LxToolbar
      class="lx-chat-composer-toolbar lx-embedded-toolbar"
      :id="`${id}-toolbar`"
      :actionDefinitions="sendActions"
      defaultArea="right"
      :noBorders="true"
      @actionClick="onAction"
    />
    <!-- Hidden textarea that checks whether the text fits beside the toolbar -->
    <textarea
      ref="mirrorRef"
      class="lx-chat-composer-mirror"
      aria-hidden="true"
      tabindex="-1"
      readonly
    />
  </div>
</template>
