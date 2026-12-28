<script setup>
import { computed, onBeforeUnmount, onMounted, provide, ref } from 'vue';
import { generateUUID } from '@/utils/stringUtils';
import { getDisplayTexts } from '@/utils/generalUtils';
import MessageList from '@/components/chat/MessageList.vue';
import MessageComposer from '@/components/chat/MessageComposer.vue';
import LxButton from '@/components/Button.vue';
import usePrintMode from '@/hooks/usePrintMode';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  kind: {
    type: String,
    default: 'chat',
    options: ['chat', 'comments'],
  },
  mode: { type: String, default: 'default' }, // 'default', 'compact'
  userDefinitions: { type: Array, default: () => [] }, // Per-user info by message.userId: { id, name, isMe, isAi, icon, iconSet, description, role, institution, badge, badgeType, badgeIcon, badgeTitle }.
  avatarKind: { type: String, default: null }, // 'default', 'initials' — passed to LxPersonDisplay/LxAvatar; falls back to the global avatarKind when unset.
  messageText: { type: String, default: null },
  items: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  busy: { type: Boolean, default: false },
  messageGrouping: { type: Boolean, default: true }, // Whether to group related messages together or display each message is its own cluster and show person header.
  messageGroupingInterval: { type: Number, default: 10 }, // minutes; 0 = no grouping
  clarifyingQuestionsBuilder: { type: Object, default: null }, // Optional LxFormBuilder when absent, message schemas are ignored.
  messageActionDefinitions: { type: Array, default: () => [] }, // Per-message actions, gate visibility via `visibleByAttribute`/`isAi`/`isMe`.
  typing: { type: Boolean, default: false }, // Global state: someone (from typingUsers) is currently typing/thinking. Independent of any message.
  typingUsers: { type: Array, default: () => [] }, // Ids of userDefinitions entries currently typing; resolved to names in the indicator.
  typingActionDefinitions: { type: Array, default: () => [] }, // Actions rendered alongside the typing indicator (e.g. a stop/cancel/reasoning action).
  messageActionGroupDefinitions: { type: Array, default: null },
  typingActionGroupDefinitions: { type: Array, default: null },
  texts: { type: Object, default: () => ({}) },
});

const textsDefault = {
  placeholder: 'Rakstīt ziņu',
  empty: 'Sarakstē vēl nav ziņu',
  emptyDescription: 'Nosūtiet pirmo ziņu, lai sāktu sarunu',
  send: 'Sūtīt',
  answerSubmit: 'Apstiprināt',
  error: 'Kļūda!',
  ai: 'Mākslīgais intelekts',
  reasoning: 'Domāšanas process',
  scrollToBottom: 'Atgriezties pie jaunākajām ziņām',
  statusTextSingular: 'domā',
  statusTextPlural: 'domā',
  and: 'un',
  messageTimeLabel: 'Ziņas laiks',
  descriptionLabel: 'Apraksts',
  roleLabel: 'Loma',
  institutionLabel: 'Iestāde',
  overflowMenu: 'Atvērt papildu iespējas',
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxChat'));

const emits = defineEmits([
  'send',
  'clarifying-questions-submit',
  'message-action-click',
  'typing-action-click',
]);

function send(value) {
  emits('send', value);
}

// Responsiveness is based on the component's own width, not the viewport.
const wrapperRef = ref(null);
const size = ref('l');
let observer = null;
let frame = null;

function resolveSize(width) {
  return width > 900 ? 'l' : 'm';
}

function updateSize(width) {
  if (width) {
    size.value = resolveSize(width);
  }
}

onMounted(() => {
  if (!wrapperRef.value) {
    return;
  }

  // Set the correct size immediately so the first paint is not stuck on the default.
  updateSize(wrapperRef.value.getBoundingClientRect().width);

  if (typeof ResizeObserver === 'undefined') {
    return;
  }

  observer = new ResizeObserver(([entry]) => {
    if (frame) {
      globalThis.cancelAnimationFrame(frame);
    }
    frame = globalThis.requestAnimationFrame(() => {
      updateSize(entry.borderBoxSize?.[0]?.inlineSize ?? entry.contentRect.width);
    });
  });
  observer.observe(wrapperRef.value);
});

onBeforeUnmount(() => {
  if (frame) {
    globalThis.cancelAnimationFrame(frame);
  }
  observer?.disconnect();
});

// The page is as wide as a large screen, so the chat keeps the large layout whatever screen it prints from
const printMode = usePrintMode();
const layoutSize = computed(() => (printMode.value ? 'l' : size.value));

const dataState = computed(() =>
  JSON.stringify({
    kind: props.kind,
    mode: props.mode,
    size: layoutSize.value,
  })
);

const sizeClass = computed(() => `lx-chat-${layoutSize.value}`);
const kindClass = computed(() => `lx-chat-${props.kind}`);
const modeClass = computed(() => `lx-chat-mode-${props.mode}`);

// Scroll-to-bottom button + footer shadow opacity (state lives in MessageList; rendered here above the composer).
const messageListRef = ref(null);
const showScrollDown = ref(false);
const scrollShadowOpacity = ref(0);
const topShadowOpacity = ref(0);

function scrollToBottom(event) {
  messageListRef.value?.scrollToBottom();
  if (event?.detail === 0) {
    messageListRef.value?.focusLastMessage();
  }
}

const footerRef = ref(null);
const footerHeight = ref(0);
let footerObserver = null;

onMounted(() => {
  if (typeof ResizeObserver === 'undefined' || !footerRef.value) {
    return;
  }
  footerObserver = new ResizeObserver(([entry]) => {
    footerHeight.value = entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height;
  });
  footerObserver.observe(footerRef.value);
});

onBeforeUnmount(() => {
  footerObserver?.disconnect();
});

// Consumer-defined actions rendered per bubble; click hands back the action id + message id as itemId (consumer looks up the message itself).
provide('lxChatMessageActionDefinitions', () => props.messageActionDefinitions);
provide('lxChatMessageActionGroupDefinitions', () => props.messageActionGroupDefinitions);
provide('lxChatMessageActionClick', (id, message, context = {}) =>
  emits('message-action-click', id, { ...context, itemId: message.id })
);

// Expose the optional form builder (as a getter, to stay reactive) and a submit callback.
provide('lxChatClarifyingQuestionsBuilder', () => props.clarifyingQuestionsBuilder);
provide('lxChatSubmitClarifyingQuestions', (message, values, actionName) =>
  emits('clarifying-questions-submit', { message, values, actionName })
);

// Actions rendered alongside the (message-independent) typing indicator.
provide('lxChatTypingActionDefinitions', () => props.typingActionDefinitions);
provide('lxChatTypingActionGroupDefinitions', () => props.typingActionGroupDefinitions);
provide('lxChatTypingActionClick', (id, context = {}) => emits('typing-action-click', id, context));
</script>

<template>
  <div
    ref="wrapperRef"
    class="lx-chat-wrapper lx-shadow-top lx-shadow-inset"
    :class="[sizeClass, kindClass, modeClass]"
    :style="{ '--lx-shadow-top-opacity': topShadowOpacity }"
    :id="id"
    data-component="lx-chat"
    :data-id="id"
    :data-state="dataState"
  >
    <LxButton
      v-if="showScrollDown"
      :id="`${id}-scroll-down`"
      class="lx-chat-scroll-down"
      kind="ghost"
      variant="icon-only"
      icon="scroll-down"
      :label="displayTexts.scrollToBottom"
      :style="{ '--lx-chat-footer-height': `${footerHeight}px` }"
      @click="scrollToBottom"
    />

    <MessageList
      ref="messageListRef"
      :id="id"
      :items="items"
      :userDefinitions="userDefinitions"
      :avatarKind="avatarKind"
      :size="layoutSize"
      :kind="kind"
      :messageGrouping="messageGrouping"
      :messageGroupingInterval="messageGroupingInterval"
      :busy="busy"
      :loading="loading"
      :typing="typing"
      :typingUsers="typingUsers"
      :texts="displayTexts"
      @scrollDownChange="(value) => (showScrollDown = value)"
      @scrollShadowChange="(value) => (scrollShadowOpacity = value)"
      @topShadowChange="(value) => (topShadowOpacity = value)"
    />

    <div
      ref="footerRef"
      class="lx-chat-footer lx-shadow-top"
      :style="{ '--lx-shadow-top-opacity': scrollShadowOpacity }"
    >
      <MessageComposer
        :id="id"
        :text="messageText"
        :loading="loading"
        :busy="busy"
        :texts="displayTexts"
        @send="send"
      />
    </div>
  </div>
</template>
