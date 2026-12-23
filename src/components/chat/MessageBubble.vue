<script setup>
import { computed, inject, ref } from 'vue';
import { generateUUID } from '@/utils/stringUtils';
import { formatFull } from '@/utils/date/format';
import { humanizeDate } from '@/utils/date/humanize';
import { extractTimeFromDate } from '@/utils/date/intl';
import { formatDateJSON, isDateValid, parseDate } from '@/utils/date/parse';
import { sanitizeToPlainText } from '@/utils/sanitizeUtils';
import { flattenNestedActions, resolveActionGroups } from '@/utils/actionDefinitionsUtils';
import useLx from '@/hooks/useLx';
import LxPersonDisplay from '@/components/PersonDisplay.vue';
import LxBadge from '@/components/Badge.vue';
import LxIcon from '@/components/Icon.vue';
import LxDropDownMenu from '@/components/DropDownMenu.vue';
import LxActionButton from '@/components/ActionButton.vue';
import LxForm from '@/components/forms/Form.vue';
import LxRichTextDisplay from '@/components/RichTextDisplay.vue';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  message: { type: Object, required: true },
  isMe: { type: Boolean, default: false },
  isAi: { type: Boolean, default: false },
  category: { type: String, default: null },
  messageGrouping: { type: Boolean, default: true },
  showPersonHeader: { type: Boolean, default: false },
  showTimestamp: { type: Boolean, default: false },
  avatarKind: { type: String, default: null },
  size: { type: String, default: 'l' },
  kind: { type: String, default: 'chat' },
  busy: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  texts: { type: Object, default: () => ({}) },
});

const messageActionDefinitionsGetter = inject('lxChatMessageActionDefinitions', null);
const messageActionGroupDefinitionsGetter = inject('lxChatMessageActionGroupDefinitions', null);
const messageActionClick = inject('lxChatMessageActionClick', null);
const clarifyingQuestionsBuilderGetter = inject('lxChatClarifyingQuestionsBuilder', null);
const submitClarifyingQuestions = inject('lxChatSubmitClarifyingQuestions', null);

const timeText = computed(() => {
  const parsedDate = parseDate(props.message.createdAt);
  if (!isDateValid(parsedDate)) {
    return '';
  }

  const createdAtString = parsedDate.toISOString();
  const date = humanizeDate(createdAtString, { limitDays: 2 });
  const localeId = useLx().getGlobals()?.locale?.locale || 'lv-LV';
  const time = extractTimeFromDate(localeId, createdAtString);
  const showDate = formatDateJSON(parsedDate) !== formatDateJSON(new Date());

  return showDate ? `${date} ${time}` : time;
});

const fullTimeText = computed(() => {
  const parsedDate = parseDate(props.message.createdAt);
  return isDateValid(parsedDate) ? formatFull(parsedDate) : '';
});

const personValue = computed(() => ({
  id: props.message.userId,
  name: props.message.userName,
  fullTime: fullTimeText.value,
  description: props.message.description,
  role: props.message.role,
  institution: props.message.institution,
}));
const personCustomAttributes = computed(() => {
  const attributes = [{ name: props.texts.messageTimeLabel, attributeName: 'fullTime' }];
  if (props.message.description) {
    attributes.push({ name: props.texts.descriptionLabel, attributeName: 'description' });
  }
  if (props.message.role) {
    attributes.push({ name: props.texts.roleLabel, attributeName: 'role' });
  }
  if (props.message.institution) {
    attributes.push({ name: props.texts.institutionLabel, attributeName: 'institution' });
  }
  return attributes;
});

// Receivers show full header at cluster starts; current user shows it only in comments mode or large size.
const showFullPerson = computed(
  () =>
    (!props.isMe && !props.messageGrouping) ||
    (props.showPersonHeader && (!props.isMe || props.kind === 'comments' || props.size === 'l'))
);
const isCollapsedHeader = computed(() => props.showPersonHeader && !showFullPerson.value);

// Badge from user definition; AI users fall back to the default AI badge when none is specified.
const badgeTypes = new Set(['info', 'success', 'warning', 'error']);
const personBadge = computed(() => {
  const { badge, badgeIcon, badgeType, badgeTitle } = props.message;
  if (badge || badgeIcon) {
    return {
      icon: badgeIcon ?? null,
      value: badge ?? null,
      tooltip: badgeTitle ?? null,
      class: badgeTypes.has(badgeType) ? `lx-badge-${badgeType}` : null,
    };
  }
  if (props.isAi) {
    return { icon: 'ai', value: null, tooltip: props.texts.ai, class: 'lx-badge-default-ai' };
  }
  return null;
});

const showTimeLabel = computed(() => isCollapsedHeader.value || props.showTimestamp);

const timeOnly = computed(() => {
  const parsedDate = parseDate(props.message.createdAt);
  if (!isDateValid(parsedDate)) {
    return '';
  }
  const localeId = useLx().getGlobals()?.locale?.locale || 'lv-LV';
  return extractTimeFromDate(localeId, parsedDate.toISOString());
});

const timeLabelText = computed(() => (isCollapsedHeader.value ? timeText.value : timeOnly.value));

const chatDisabled = computed(() => props.busy || props.loading);

const messageActionGroupDefinitions = computed(
  () => messageActionGroupDefinitionsGetter?.() || null
);
const messageActions = computed(() =>
  resolveActionGroups(messageActionDefinitionsGetter?.() || [], messageActionGroupDefinitions.value)
);
// Item value is the message enriched with isAi/isMe (so visibleByAttribute can gate on role too)
// and notBusy (so an action opts into busy/loading gating with `enableByAttribute: 'notBusy'`).
const listItemValue = computed(() => ({
  ...props.message,
  isAi: props.isAi,
  isMe: props.isMe,
  notBusy: !chatDisabled.value,
}));

const visibleMessageActions = computed(() => {
  const actions = (flattenNestedActions(messageActions.value) || [])
    .filter((action) =>
      action.visibleByAttribute ? listItemValue.value[action.visibleByAttribute] : true
    )
    .map((action) => ({
      ...action,
      disabled:
        action.disabled ||
        (action.enableByAttribute ? !listItemValue.value[action.enableByAttribute] : false),
    }));

  if (actions.length > 1) {
    actions.unshift({
      id: `${props.id}-action-open-menu`,
      label: props.texts.overflowMenu,
      icon: 'overflow-menu',
      kind: 'main',
      variant: 'icon-only',
    });
  }

  return actions;
});

const messageActionSingle = computed(() =>
  visibleMessageActions.value.length === 1 ? visibleMessageActions.value[0] : null
);

const bubbleCategoryClass = computed(() =>
  props.category ? `lx-category-${props.category}` : null
);

const isInvalid = computed(() => Boolean(props.message.invalid));
const invalidationMessage = computed(() => props.message.invalidationMessage || props.texts.error);
const messageText = computed(() => String(props.message.text ?? ''));

// A schema renders as a form via the injected builder (ignored when absent); otherwise text renders as markdown.
const builder = computed(() => clarifyingQuestionsBuilderGetter?.() || null);
const showForm = computed(() => Boolean(props.message.schema) && Boolean(builder.value));

const formModel = ref({});
const formBuilderRef = ref(null);

function primaryToSecondary(definition) {
  return definition.kind === 'primary' ? { ...definition, kind: 'secondary' } : definition;
}

function getFormActionDefinitions(message) {
  if (!message.actionDefinitions || !Array.isArray(message.actionDefinitions)) {
    return [
      {
        id: 'lx_submit_default',
        name: props.texts.answerSubmit,
        icon: 'accept',
        kind: 'secondary',
        disabled: chatDisabled.value,
      },
    ];
  }

  return message.actionDefinitions.map(primaryToSecondary);
}

function sanitizeForm(value) {
  if (typeof value === 'string') {
    return sanitizeToPlainText(value);
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForm(item));
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => [key, sanitizeForm(nestedValue)])
    );
  }

  return value;
}

function submitForm(actionName) {
  const errors = formBuilderRef.value?.validateModel?.();
  if (Array.isArray(errors) && errors.length > 0) {
    return;
  }
  const sanitizedModel = sanitizeForm(formModel.value);
  submitClarifyingQuestions?.(props.message, sanitizedModel, actionName);
}

function onFormAction(actionName) {
  submitForm(actionName);
}

function onActionClick(actionId) {
  messageActionClick?.(actionId, props.message);
}

const listItemRef = ref(null);
const personDisplayRef = ref(null);
function focus(options) {
  if (showFullPerson.value) {
    personDisplayRef.value?.focus(options);
    return;
  }
  listItemRef.value?.focus(options);
}
defineExpose({ focus });
</script>

<template>
  <div class="lx-chat-bubble-wrapper">
    <div v-if="showFullPerson" class="lx-chat-bubble-header">
      <LxPersonDisplay
        ref="personDisplayRef"
        size="l"
        :kind="avatarKind"
        :value="personValue"
        :description="timeText"
        :customAttributes="personCustomAttributes"
        :icon="message.avatarIcon"
        :iconSet="message.avatarIconSet"
      />
      <LxBadge
        v-if="personBadge"
        :icon="personBadge.icon"
        :value="personBadge.value"
        :tooltip="personBadge.tooltip"
        :class="personBadge.class"
      />
    </div>

    <div v-else-if="showTimeLabel" class="lx-chat-bubble-time">{{ timeLabelText }}</div>

    <div class="lx-chat-bubble-content">
      <div class="lx-chat-bubble lx-list-item-wrapper" :id="`${id}-item`">
        <div
          ref="listItemRef"
          class="lx-list-item"
          :class="[bubbleCategoryClass, { 'lx-invalid': isInvalid }]"
          tabindex="-1"
          :aria-invalid="isInvalid"
        >
          <div class="lx-category-displayer" />
          <header>
            <template v-if="showForm">
              <LxRichTextDisplay
                v-if="message.text"
                class="lx-chat-form-prompt"
                :value="messageText"
                escape-html
              />
              <LxForm
                :id="`${id}-form`"
                :column-count="1"
                kind="compact"
                :showHeader="false"
                :stickyFooter="false"
                :actionDefinitions="getFormActionDefinitions(message)"
                :actionGroupDefinitions="message.actionGroupDefinitions?.map(primaryToSecondary)"
                @actionClick="onFormAction"
              >
                <component
                  :is="builder"
                  ref="formBuilderRef"
                  v-model="formModel"
                  :schema="message.schema"
                />
              </LxForm>
            </template>
            <LxRichTextDisplay v-else :value="messageText" escape-html />
          </header>

          <div v-if="isInvalid" class="lx-invalidation-icon-wrapper">
            <LxIcon value="invalid" customClass="lx-invalidation-icon" />
          </div>
        </div>

        <div v-if="messageActionSingle" class="lx-list-item-actions" @click.stop>
          <LxActionButton
            :action="messageActionSingle"
            :id="`${id}-item-action-${messageActionSingle.id}`"
            kind="ghost"
            variant="icon-only"
            @click.prevent.stop="onActionClick(messageActionSingle.id)"
          />
        </div>

        <div v-else-if="visibleMessageActions.length > 1" class="lx-list-item-actions" @click.stop>
          <LxDropDownMenu
            :actionDefinitions="visibleMessageActions"
            :actionGroupDefinitions="messageActionGroupDefinitions"
            @actionClick="(actionId) => onActionClick(actionId)"
          />
        </div>
      </div>
    </div>

    <div v-if="isInvalid" :id="`${id}-error`" class="lx-chat-invalid-message" role="alert">
      {{ invalidationMessage }}
    </div>
  </div>
</template>
