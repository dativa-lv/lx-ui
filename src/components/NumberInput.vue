<script setup>
import { ref, computed, watch, inject, onBeforeUnmount } from 'vue';
import LxTextInput from '@/components/TextInput.vue';
import LxButton from '@/components/Button.vue';
import LxIcon from '@/components/Icon.vue';
import LxInfoWrapper from '@/components/InfoWrapper.vue';
import LxEmptyValue from '@/components/EmptyValue.vue';
import { clampText, getDisplayTexts, isDefined, isNil } from '@/utils/generalUtils';
import { useBuilderRegistration } from '@/utils/builderUtils';
import usePrintMode from '@/hooks/usePrintMode';
import { makeIntegerValidator } from '@/utils/numberInputUtils';
import { generateUUID } from '@/utils/stringUtils';
import { ARIA_LIVE_ANNOUNCEMENT_CONSTANTS } from '@/constants';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  modelValue: {
    type: Number,
    default: 0,
    validator: makeIntegerValidator('modelValue'),
  },
  kind: {
    type: String,
    default: 'slider',
    options: ['slider', 'stepper'],
    group: 'main',
    sequence: 1,
  },
  min: {
    type: Number,
    default: 0,
    group: 'main',
    sequence: 2,
    validator: makeIntegerValidator('min'),
  },
  max: {
    type: Number,
    default: 9999,
    group: 'main',
    sequence: 3,
    validator: makeIntegerValidator('max'),
  },
  step: {
    type: Number,
    default: 1,
    group: 'additional',
    sequence: 3,
    validator: makeIntegerValidator('step'),
  },
  stepMultiplier: {
    type: Number,
    default: 5,
    group: 'additional',
    sequence: 4,
    validator: makeIntegerValidator('stepMultiplier'),
  },
  hasInput: { type: Boolean, default: false, group: 'main', sequence: 4 },
  disabled: { type: Boolean, default: false, group: 'mode', sequence: 2 },
  required: { type: Boolean, default: null, group: 'additional', sequence: 1 },
  readOnly: { type: Boolean, default: false, group: 'mode', sequence: 1 },
  helperText: { type: String, default: null, group: 'main', sequence: 5 },
  helperTextKind: {
    type: String,
    default: 'label',
    options: ['label', 'icon'],
    group: 'main',
    sequence: 6,
  },
  labelId: { type: String, default: null, group: 'additional', sequence: 5 },
  disableArrowKeys: { type: Boolean, default: false, group: 'main', sequence: 7 },
  texts: { type: Object, default: () => ({}), group: 'additional', sequence: 2 },
  builderOptions: {
    type: Object,
    default: () => ({
      innerComponent: false,
      componentStack: null,
      schemaPath: null,
      useRegistry: false,
    }),
  },
});

const textsDefault = {
  decreaseValue: 'Samazināt vērtību',
  increaseValue: 'Palielināt vērtību',
  helperTextLabel: 'Papildinformācija',
  emptyValue: 'Nav norādīts',
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxNumberInput'));

const dataState = computed(() =>
  JSON.stringify({
    kind: props.kind,
    hasInput: props.hasInput,
    readOnly: props.readOnly,
  })
);

const hasHelperText = computed(() => isDefined(props.helperText) && props.helperText !== '');
const helperTextClamped = computed(() => clampText(props.helperText));
const showInlineHelper = computed(() => hasHelperText.value && props.helperTextKind === 'label');
const showInfoHelper = computed(() => hasHelperText.value && props.helperTextKind === 'icon');
const describedBy = computed(() => {
  if (showInlineHelper.value || showInfoHelper.value) return `${props.id}-helper`;
  return null;
});

const emits = defineEmits(['update:modelValue']);

function toWholeNumberOrNull(value) {
  if (isNil(value) || value === '') return null;
  const numeric = Number(value);
  return Number.isNaN(numeric) ? null : Math.round(numeric);
}

const printMode = usePrintMode();

const model = computed({
  get() {
    return toWholeNumberOrNull(props.modelValue);
  },
  set(value) {
    emits('update:modelValue', toWholeNumberOrNull(value));
  },
});

const hasValue = computed(() => !isNil(model.value));

const toWholeNumber = (value, fallback) => toWholeNumberOrNull(value) ?? fallback;

const stepValue = computed(() => toWholeNumber(props.step, 1));
const stepMultiplierValue = computed(() => toWholeNumber(props.stepMultiplier, 5));
const minValue = computed(() => toWholeNumber(props.min, 0));
const maxValue = computed(() => toWholeNumber(props.max, 9999));

const clampToRange = (value) => Math.min(Math.max(value, minValue.value), maxValue.value);

watch(
  () => model.value,
  (newValue) => {
    if (isNil(newValue)) return;
    const clamped = clampToRange(newValue);
    if (clamped !== newValue) {
      model.value = clamped;
    }
  },
  { immediate: true }
);

const typedValue = ref(undefined);

const inputModel = computed({
  get() {
    return typedValue.value === undefined ? model.value : typedValue.value;
  },
  set(value) {
    const typed = toWholeNumberOrNull(value);
    typedValue.value = typed;
    if (isNil(typed) || typed === clampToRange(typed)) model.value = typed;
  },
});

function commitTypedValue() {
  if (typedValue.value === undefined) return;
  const typed = typedValue.value;
  typedValue.value = undefined;
  if (isNil(typed)) return;
  const clamped = clampToRange(typed);
  if (clamped !== model.value) model.value = clamped;
}

watch(
  () => model.value,
  (newValue) => {
    if (typedValue.value !== undefined && newValue !== typedValue.value) {
      typedValue.value = undefined;
    }
  }
);

const tooltip = computed(() =>
  hasValue.value ? model.value.toString() : displayTexts.value.emptyValue
);
const liveAnnouncement = ref(tooltip.value);
let announcementTimeout;

// An unspecified value can only be stepped up - going down would read as picking zero
const stepBy = (delta) => {
  const base = inputModel.value;
  typedValue.value = undefined;
  if (isNil(base) && delta < 0) return;
  const next = clampToRange((base ?? 0) + delta);
  if (next !== model.value) model.value = next;
};

const onIncreaseMultiplier = () => stepBy(stepMultiplierValue.value);
const onDecreaseMultiplier = () => stepBy(-stepMultiplierValue.value);
const onIncreaseStep = () => stepBy(stepValue.value);
const onDecreaseStep = () => stepBy(-stepValue.value);

const pageStep = computed(() =>
  Math.max(stepValue.value, Math.round((maxValue.value - minValue.value) / 10))
);

const onIncreasePage = () => stepBy(pageStep.value);
const onDecreasePage = () => stepBy(-pageStep.value);

function onStepperButtonMouseDown(event) {
  if (props.hasInput) event.preventDefault();
}

const isDecreaseDisabled = computed(
  () => props.disabled || !hasValue.value || model.value <= minValue.value
);
const isIncreaseDisabled = computed(
  () => props.disabled || (hasValue.value && model.value >= maxValue.value)
);

const sliderModel = computed({
  get() {
    return hasValue.value ? model.value : minValue.value;
  },
  set(value) {
    model.value = value;
  },
});

const fillingUp = computed(() => {
  const range = maxValue.value - minValue.value;

  if (!Number.isFinite(range) || range === 0) return 0;

  return Math.min(100, Math.max(0, ((sliderModel.value - minValue.value) / range) * 100));
});

const rowId = inject('rowId', ref(null));
const labelledBy = computed(() => props.labelId || rowId.value);
const rowRequired = inject('rowRequired', ref(null));
const ariaRequired = computed(() => {
  const value = isNil(props.required) ? rowRequired.value : props.required;
  return value ? true : null;
});

const onMouseDown = () => {
  globalThis.getSelection()?.removeAllRanges();
};

watch(
  tooltip,
  (newValue) => {
    clearTimeout(announcementTimeout);
    announcementTimeout = globalThis.setTimeout(() => {
      liveAnnouncement.value = newValue;
    }, ARIA_LIVE_ANNOUNCEMENT_CONSTANTS.DELAY);
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  clearTimeout(announcementTimeout);
});

useBuilderRegistration('LxNumberInput', props, { texts: textsDefault });
</script>
<template>
  <div
    class="lx-field-wrapper"
    data-component="lx-number-input"
    :data-id="id"
    :data-state="dataState"
  >
    <p
      v-if="readOnly || printMode"
      class="lx-data"
      :class="{ 'lx-number-slider': printMode }"
      :aria-labelledby="labelledBy"
    >
      <LxEmptyValue v-if="!hasValue" :texts="{ emptyValue: displayTexts.emptyValue }" />
      <template v-else>{{ model }}</template>
    </p>
    <template v-else-if="kind === 'stepper'">
      <div class="lx-number-stepper-container-wrapper">
        <div
          class="lx-number-stepper lx-input-wrapper"
          :class="[{ 'lx-disabled': disabled }, { 'lx-number-stepper-no-input': !hasInput }]"
        >
          <LxTextInput
            v-if="hasInput"
            :id="id"
            v-model="inputModel"
            mask="integer"
            class="lx-number-stepper-text-input"
            :labelId="labelledBy"
            :disabled
            :required="required"
            :builderOptions="{ innerComponent: true }"
            @keydown.up.exact.prevent="!props.disableArrowKeys && onIncreaseStep()"
            @keydown.down.exact.prevent="!props.disableArrowKeys && onDecreaseStep()"
            @keydown.shift.up.exact.prevent="!props.disableArrowKeys && onIncreaseMultiplier()"
            @keydown.shift.down.exact.prevent="!props.disableArrowKeys && onDecreaseMultiplier()"
            @keydown.page-up.prevent="onIncreasePage"
            @keydown.page-down.prevent="onDecreasePage"
            @focusout="commitTypedValue"
          />
          <div
            v-else
            class="lx-number-stepper-value lx-input-area"
            role="spinbutton"
            :aria-labelledby="labelledBy"
            :aria-required="ariaRequired"
            :aria-describedby="describedBy"
            :aria-valuenow="hasValue ? model : null"
            :aria-valuetext="hasValue ? null : displayTexts.emptyValue"
            :aria-valuemin="minValue"
            :aria-valuemax="maxValue"
          >
            {{ model }}
          </div>
          <LxButton
            :id="`${id}-decrease`"
            customClass="lx-number-stepper-decrease"
            kind="ghost"
            variant="icon-only"
            icon="subtract"
            :label="displayTexts.decreaseValue"
            :disabled="isDecreaseDisabled"
            :tabindex="hasInput ? -1 : 0"
            @mousedown="onStepperButtonMouseDown"
            @click="onDecreaseStep"
          />
          <LxButton
            :id="`${id}-increase`"
            customClass="lx-number-stepper-increase"
            kind="ghost"
            variant="icon-only"
            icon="add"
            :label="displayTexts.increaseValue"
            :disabled="isIncreaseDisabled"
            :tabindex="hasInput ? -1 : 0"
            @mousedown="onStepperButtonMouseDown"
            @click="onIncreaseStep"
          />
        </div>
        <div v-if="showInfoHelper" class="lx-number-input-helper-wrapper">
          <LxInfoWrapper placement="top" :disabled="disabled" :label="displayTexts.helperTextLabel">
            <LxIcon customClass="lx-helper-icon" value="info" />
            <template #panel>
              <div class="lx-data">{{ helperTextClamped }}</div>
            </template>
          </LxInfoWrapper>
        </div>
      </div>
      <div
        v-if="!hasInput"
        class="lx-invisible"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {{ liveAnnouncement }}
      </div>
    </template>
    <div v-else class="lx-number-slider-wrapper" :class="{ 'lx-disabled': disabled }">
      <div class="lx-number-slider-range-label">{{ minValue }}</div>

      <div
        class="lx-number-slider-container"
        v-tooltip="tooltip"
        :style="{ '--fill': `${fillingUp}%` }"
      >
        <input
          v-model="sliderModel"
          type="range"
          class="lx-number-slider lx-number-input"
          :class="{ 'lx-disabled': disabled }"
          :tabindex="disabled ? -1 : 0"
          :id="id"
          :min="minValue"
          :max="maxValue"
          :step="stepValue"
          :value="sliderModel"
          :aria-labelledby="labelledBy"
          :aria-required="ariaRequired"
          :aria-describedby="describedBy"
          :disabled
          @mousedown="onMouseDown"
          @keydown.up.exact.prevent="!props.disableArrowKeys && onIncreaseStep()"
          @keydown.right.exact.prevent="onIncreaseStep"
          @keydown.down.exact.prevent="!props.disableArrowKeys && onDecreaseStep()"
          @keydown.left.exact.prevent="onDecreaseStep"
          @keydown.shift.up.exact.prevent="!props.disableArrowKeys && onIncreaseMultiplier()"
          @keydown.shift.right.exact.prevent="onIncreaseMultiplier"
          @keydown.shift.down.exact.prevent="!props.disableArrowKeys && onDecreaseMultiplier()"
          @keydown.shift.left.exact.prevent="onDecreaseMultiplier"
        />
        <div class="lx-number-slider-track">
          <div class="lx-number-slider-track-unfilled" />
          <div class="lx-number-slider-track-filled" />
          <span class="lx-number-slider-track-stop-indicator" aria-hidden="true" />
        </div>
      </div>
      <div class="lx-invisible" role="status" aria-live="polite" aria-atomic="true">
        {{ liveAnnouncement }}
      </div>

      <div class="lx-number-slider-range-label">{{ maxValue }}</div>
      <div
        class="lx-number-slider-range-text"
        v-show="hasInput"
        @keydown.up.exact.prevent="!props.disableArrowKeys && onIncreaseStep()"
        @keydown.down.exact.prevent="!props.disableArrowKeys && onDecreaseStep()"
        @keydown.shift.up.exact.prevent="!props.disableArrowKeys && onIncreaseMultiplier()"
        @keydown.shift.down.exact.prevent="!props.disableArrowKeys && onDecreaseMultiplier()"
        @keydown.page-up.prevent="onIncreasePage"
        @keydown.page-down.prevent="onDecreasePage"
      >
        <LxTextInput
          :id="`${id}-text`"
          type="text"
          v-model="inputModel"
          mask="integer"
          :labelId="labelledBy"
          :disabled
          :required="required"
          :builderOptions="{ innerComponent: true }"
          @focusout="commitTypedValue"
        />
      </div>
      <div v-if="showInfoHelper" class="lx-number-input-helper-wrapper">
        <LxInfoWrapper placement="top" :disabled="disabled" :label="displayTexts.helperTextLabel">
          <LxIcon customClass="lx-helper-icon" value="info" />
          <template #panel>
            <div class="lx-data">{{ helperTextClamped }}</div>
          </template>
        </LxInfoWrapper>
      </div>
    </div>
    <div class="lx-helper-text" v-if="showInlineHelper && !readOnly" :id="`${id}-helper`">
      {{ helperTextClamped }}
    </div>
    <div class="lx-invisible" v-else-if="showInfoHelper && !readOnly" :id="`${id}-helper`">
      {{ helperTextClamped }}
    </div>
  </div>
</template>
