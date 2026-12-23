<script setup>
import { computed, ref, watch, onMounted, useSlots, inject, nextTick } from 'vue';
import { generateUUID } from '@/utils/stringUtils';
import LxIcon from '@/components/Icon.vue';
import LxEmptyValue from '@/components/EmptyValue.vue';
import LxInfoWrapper from '@/components/InfoWrapper.vue';
import { formatValueBool } from '@/utils/format/value';
import { clampText, getDisplayTexts, isDefined, isNil } from '@/utils/generalUtils';
import { useBuilderRegistration } from '@/utils/builderUtils';
import usePrintMode from '@/hooks/usePrintMode';
import useHotkeys, { isHotkeyTarget } from '@/hooks/useHotkeys';
import { getAriaKeyShortcuts, isHotkeyDisplayOnly } from '@/utils/hotkeyUtils';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  modelValue: { type: Boolean, default: null },
  size: { type: String, default: 'm', options: ['s', 'm'], group: 'main', sequence: 1 }, // 's' (small) or 'm' (medium)
  disabled: { type: Boolean, default: false, group: 'mode', sequence: 2 },
  required: { type: Boolean, default: null, group: 'additional', sequence: 1 },
  invalid: { type: Boolean, default: false },
  invalidationMessage: { type: String, default: null },
  helperText: { type: String, default: null, group: 'main', sequence: 3 },
  helperTextKind: {
    type: String,
    default: 'label',
    options: ['label', 'icon'],
    group: 'main',
    sequence: 4,
  },
  readOnly: { type: Boolean, default: false, group: 'mode', sequence: 1 },
  tooltip: { type: String, default: null, group: 'main', sequence: 2 },
  label: { type: String, default: null, group: 'main', sequence: 5 },
  labelId: { type: String, default: null, group: 'additional', sequence: 3 },
  texts: { type: Object, default: () => ({}), group: 'additional', sequence: 2 },
  role: { type: String, default: 'switch', group: 'additional', sequence: 4 },
  hotkey: { type: [String, Object], default: null }, // hotkey id or { id, keys, displayOnly }
  builderOptions: {
    type: Object,
    default: () => ({
      innerComponent: true,
      componentStack: null,
      schemaPath: null,
      useRegistry: false,
    }),
  },
});

const slots = useSlots();
const emits = defineEmits(['update:modelValue', 'hotkeyToggle']);

const internalModel = ref(props.modelValue);

const printMode = usePrintMode();
const innerReadOnly = computed(() => props.readOnly || printMode.value);

const model = computed({
  get() {
    return props.modelValue;
  },
  set(value) {
    if (!props.readOnly) {
      emits('update:modelValue', value);
      internalModel.value = value;
    }
  },
});

const textsDefault = {
  valueYes: 'Jā',
  valueNo: 'Nē',
  emptyValue: 'Nav norādīts',
  helperTextLabel: 'Papildinformācija',
};
const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxToggle'));
const invalidationMessageClamped = computed(() => clampText(props.invalidationMessage));
const showInvalidationMessage = computed(
  () => props.invalid && props.invalidationMessage && !props.readOnly
);

const hasHelperText = computed(() => isDefined(props.helperText) && props.helperText !== '');
const helperTextClamped = computed(() => clampText(props.helperText));
const showInlineHelper = computed(
  () => hasHelperText.value && props.helperTextKind === 'label' && !props.invalid
);
const showInfoHelper = computed(
  () => hasHelperText.value && props.helperTextKind === 'icon' && !props.invalid
);
const describedBy = computed(() => {
  const ids = [];
  if (showInlineHelper.value || showInfoHelper.value) ids.push(`${props.id}-helper`);
  if (showInvalidationMessage.value) ids.push(`${props.id}-invalidation-message`);
  if (ids.length) return ids.join(' ');
  return null;
});

const input = ref({});

function checkModelState() {
  if (!input.value) return;

  if (model.value === null) {
    input.value.indeterminate = true;
    input.value.checked = false;
  } else {
    input.value.indeterminate = false;
    input.value.checked = model.value;
  }
  internalModel.value = model.value;
}

const booleanTexts = computed(() => ({
  yes: displayTexts.value.valueYes,
  no: displayTexts.value.valueNo,
}));

const tooltipValue = computed(() => {
  let res = '';

  if (!props.tooltip && (!slots.on || !slots.off)) {
    res = formatValueBool(internalModel.value, booleanTexts.value);
  } else if (props.tooltip && (!slots.on || !slots.off)) {
    res = `${props.tooltip}: ${formatValueBool(internalModel.value, booleanTexts.value)}`;
  } else if (props.tooltip) {
    res = props.tooltip;
  }
  return res;
});

const accessibleLabel = computed(() =>
  props.label ? `${props.label}: ${tooltipValue.value}` : null
);

const hasSlots = computed(() => !!(slots.on || slots.off || slots.indeterminate || slots.default));

function toggleValue() {
  input.value?.click();
}

watch(model, () => {
  checkModelState();
});

watch(
  () => innerReadOnly.value,
  () => {
    nextTick(() => {
      checkModelState();
    });
  }
);

const rowId = inject('rowId', ref(null));
const labelledBy = computed(() => props.labelId || rowId.value);
const rowRequired = inject('rowRequired', ref(null));
const ariaRequired = computed(() => {
  const value = isNil(props.required) ? rowRequired.value : props.required;
  return value ? true : null;
});

onMounted(() => {
  checkModelState();
});

const hotkeys = useHotkeys();
const wrapperRef = ref(null);
const shownHotkey = computed(() => (hotkeys.enabled.value ? props.hotkey : null));
const ariaKeyShortcuts = computed(() =>
  shownHotkey.value ? getAriaKeyShortcuts(shownHotkey.value) : null
);
const tooltipBinding = computed(() => ({
  value: tooltipValue.value,
  hotkey: props.disabled ? null : shownHotkey.value,
}));

const ownHotkey = computed(() => (isHotkeyDisplayOnly(props.hotkey) ? null : props.hotkey));
const ownHotkeyId = computed(() =>
  typeof ownHotkey.value === 'string' ? ownHotkey.value : ownHotkey.value?.id
);
const hotkeyLabel = computed(() => props.label || props.tooltip || null);

watch(
  [ownHotkey, hotkeyLabel],
  ([hotkey, label], _, onCleanup) => {
    if (!ownHotkeyId.value) return;
    const definition = typeof hotkey === 'string' ? { id: hotkey } : hotkey;
    onCleanup(hotkeys.register({ label, ...definition, target: () => wrapperRef.value }));
  },
  { immediate: true }
);

// Separate from the label, so a label change does not move the listener behind later ones
watch(
  ownHotkeyId,
  (hotkeyId, _, onCleanup) => {
    if (!hotkeyId) return;
    onCleanup(
      hotkeys.on(hotkeyId, (detail) => {
        const blocked = detail.handled || props.disabled || innerReadOnly.value;
        if (blocked || !input.value || !isHotkeyTarget(wrapperRef.value)) return;
        // eslint-disable-next-line no-param-reassign
        detail.handled = true;
        input.value.click();
        emits('hotkeyToggle', {
          hotkeyId,
          id: props.id,
          label: hotkeyLabel.value,
          value: input.value.checked,
        });
      })
    );
  },
  { immediate: true }
);

useBuilderRegistration('LxToggle', props, { texts: textsDefault, skipInnerComponent: true });

const dataState = computed(() =>
  JSON.stringify({
    readOnly: props.readOnly,
  })
);
</script>

<template>
  <div class="lx-field-wrapper" :data-id="id" data-component="lx-toggle" :data-state="dataState">
    <div v-if="innerReadOnly" class="lx-toggle-label-wrapper lx-toggle-read-only">
      <span
        class="lx-toggle-text"
        v-if="!$slots.on && !$slots.off && !$slots.indeterminate && !$slots.default"
      >
        <p class="lx-data">
          <LxEmptyValue
            v-if="formatValueBool(internalModel, booleanTexts) === '—'"
            :texts="{ emptyValue: displayTexts.emptyValue }"
          />
          <template v-else>{{ formatValueBool(internalModel, booleanTexts) }}</template>
        </p>
      </span>
      <span class="lx-toggle-text" v-else>
        <span v-show="!$slots.on && !$slots.off && !$slots.indeterminate">
          <p class="lx-data">
            <slot />:
            <LxEmptyValue
              v-if="formatValueBool(internalModel, booleanTexts) === '—'"
              :texts="{ emptyValue: displayTexts.emptyValue }"
            />
            <template v-else>{{ formatValueBool(internalModel, booleanTexts) }}</template>
          </p>
        </span>
        <span v-show="internalModel === null">
          <slot name="indeterminate" />
        </span>
        <span v-show="internalModel === false">
          <slot name="off" />
        </span>
        <span v-show="internalModel === true">
          <slot name="on" />
        </span>
      </span>
    </div>
    <div
      v-else
      ref="wrapperRef"
      class="lx-toggle-wrapper"
      :class="{
        'lx-small': size === 's',
        'lx-checked': internalModel === true,
        'lx-indeterminate': internalModel === null,
        'lx-invalid': invalid,
        'lx-disabled': disabled,
      }"
      :data-disabled="disabled ? '' : null"
      :data-invalid="invalid ? '' : null"
      v-tooltip="tooltipBinding"
    >
      <!-- it's labelled by the label below, or if that's absent, by aria-label -->
      <!-- eslint-disable-next-line vuejs-accessibility/form-control-has-label-->
      <input
        ref="input"
        v-model="model"
        type="checkbox"
        class="lx-toggle"
        :id="id"
        :name="id"
        :checked="model"
        :disabled="disabled"
        :role="role"
        :aria-checked="model"
        :aria-invalid="invalid"
        :aria-errormessage="showInvalidationMessage ? `${id}-invalidation-message` : null"
        :aria-describedby="describedBy"
        :aria-label="accessibleLabel || (!(size !== 's' && hasSlots) ? tooltipValue : null)"
        :aria-labelledby="accessibleLabel ? null : labelledBy"
        :aria-required="ariaRequired"
        :aria-keyshortcuts="ariaKeyShortcuts"
        tabindex="0"
      />
      <!-- it's fine, because key events are being caught by the input above, clicks aren't -->
      <!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events-->
      <div class="lx-toggle-label-wrapper" @click.stop.prevent="toggleValue">
        <div
          class="lx-toggle-appearance"
          :class="{ 'lx-first-line-icon': size !== 's' && hasSlots }"
          role="presentation"
        >
          <LxIcon
            v-if="internalModel && size === 'm'"
            customClass="lx-toggle-checkmark"
            value="check"
          />
          <span class="lx-toggle-thumb" />
        </div>

        <label class="lx-toggle-text lx-first-line-text" v-if="size !== 's' && hasSlots" :for="id">
          <span v-show="!$slots.on && !$slots.off && !$slots.indeterminate"> <slot /> </span>
          <span v-show="internalModel === null">
            <slot name="indeterminate" />
          </span>
          <span v-show="internalModel === false">
            <slot name="off" />
          </span>
          <span v-show="internalModel === true">
            <slot name="on" />
          </span>
        </label>
      </div>
      <div v-show="invalid && !hasSlots" class="lx-invalidation-icon-wrapper">
        <LxIcon customClass="lx-invalidation-icon" value="invalid" />
      </div>
      <div v-if="showInfoHelper" class="lx-toggle-helper-wrapper">
        <LxInfoWrapper placement="top" :disabled="disabled" :label="displayTexts.helperTextLabel">
          <LxIcon customClass="lx-helper-icon" value="info" />
          <template #panel>
            <p class="lx-data">{{ helperTextClamped }}</p>
          </template>
        </LxInfoWrapper>
      </div>
    </div>
    <div
      v-if="showInvalidationMessage"
      class="lx-invalidation-message"
      :id="`${id}-invalidation-message`"
    >
      {{ invalidationMessageClamped }}
    </div>
    <div class="lx-helper-text" v-if="showInlineHelper && !readOnly" :id="`${id}-helper`">
      {{ helperTextClamped }}
    </div>
    <div class="lx-invisible" v-else-if="showInfoHelper && !readOnly" :id="`${id}-helper`">
      {{ helperTextClamped }}
    </div>
  </div>
</template>
