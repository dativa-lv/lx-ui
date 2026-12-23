<script setup>
import { computed, shallowRef, watch, provide, ref } from 'vue';
import LxButton from '@/components/Button.vue';
import LxActionButton from '@/components/ActionButton.vue';
import LxIcon from '@/components/Icon.vue';
import LxDropDownMenu from '@/components/DropDownMenu.vue';
import LxLoader from '@/components/Loader.vue';
import useLx from '@/hooks/useLx';
import LxCheckbox from '@/components/Checkbox.vue';
import LxRadioButton from '@/components/RadioButton.vue';
import { clampText, getDisplayTexts } from '@/utils/generalUtils';
import { generateUUID } from '@/utils/stringUtils';
import { flattenNestedActions, resolveActionGroups } from '@/utils/actionDefinitionsUtils';
import { useWindowSize } from '@vueuse/core';

const props = defineProps({
  id: { type: [String, Number], default: () => generateUUID() },
  modelValue: { type: Boolean, default: false },
  size: { type: String, default: 'm' }, // 'm' medium or 'l' large
  icon: { type: String, default: null },
  iconSet: {
    type: String,
    default: () => useLx().getGlobals()?.iconSet,
  },
  name: { type: String, default: null },
  description: { type: String, default: null },
  uppercase: { type: Boolean, default: true },
  expandable: { type: Boolean, default: false },
  actionGroupDefinitions: { type: Array, default: null },
  actionDefinitions: { type: Array, default: () => [] },
  disabled: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  busy: { type: Boolean, default: false },
  ariaLabel: { type: String, default: null },
  hasSelecting: { type: Boolean, default: false },
  selectionKind: { type: String, default: 'single' }, // 'single' or 'multiple'
  selectable: { type: Boolean, default: true },
  selected: { type: Boolean, default: false },
  invalid: { type: Boolean, default: false },
  invalidationMessage: { type: String, default: null },
  texts: { type: Object, default: () => ({}) },
});

const { width } = useWindowSize();

const textsDefault = {
  overflowMenu: 'Atvērt papildu iespējas',
  expand: 'Atvērt',
  collapse: 'Aizvērt',
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxDataBlock'));
const invalidationMessageClamped = computed(() => clampText(props.invalidationMessage));
const showInvalidationMessage = computed(() => props.invalid && props.invalidationMessage);

const emits = defineEmits([
  'actionClick',
  'update:modelValue',
  'selectingClick',
  'update:selected',
]);

function handleActionClick(actionName, selectedItemId = 'default') {
  emits('actionClick', actionName, selectedItemId);
}

provide('rowRequired', ref(null));

const isDisabled = computed(() => {
  let res = false;
  if (props.disabled || props.busy || props.loading) {
    res = true;
  }
  return res;
});
const expanded = shallowRef(props.modelValue);

// Provides a way to toggle the expanded state of the component
function toggleExpander() {
  if (!isDisabled.value) {
    if (expanded.value !== null && props.expandable) {
      expanded.value = !expanded.value;
      emits('update:modelValue', expanded.value);
    }
  }
}

// Prevent page scrolling on space for non-checkbox/radio elements
function handleKeyDown(event) {
  const { target } = event;
  if (
    !(target instanceof HTMLInputElement) ||
    (target.type !== 'checkbox' && target.type !== 'radio')
  ) {
    event.preventDefault();
  }
}
watch(
  () => props.modelValue,
  (newValue) => {
    if (expanded.value !== newValue && props.expandable && !isDisabled.value) {
      expanded.value = newValue;
    }
  }
);
watch(
  () => props.expandable,
  (newValue) => {
    if (!newValue) {
      expanded.value = false;
      emits('update:modelValue', expanded.value);
    } else if (newValue && props.modelValue) {
      expanded.value = true;
    }
  }
);
const actionDefinitionsResolved = computed(
  () =>
    flattenNestedActions(
      resolveActionGroups(props.actionDefinitions, props.actionGroupDefinitions)
    ) || []
);
const actionDefinitionsLength = computed(() => actionDefinitionsResolved.value.length);

const selected = computed({
  get() {
    return props.selected;
  },
  set(value) {
    emits('update:selected', value);
  },
});

const expandIcon = computed(() => {
  if (props.invalid) {
    return 'invalid';
  }
  if (expanded.value) {
    return 'chevron-up';
  }
  return 'chevron-down';
});

const expandIconTitle = computed(() => {
  if (props.invalid) {
    return invalidationMessageClamped.value;
  }
  if (expanded.value) {
    return displayTexts.value.collapse;
  }
  return displayTexts.value.expand;
});

const dataState = computed(() =>
  JSON.stringify({
    hasSelecting: props.hasSelecting,
    selectionKind: props.selectionKind,
  })
);
</script>
<template>
  <div
    :id="id"
    data-component="lx-data-block"
    :data-state="dataState"
    class="lx-data-block-wrapper lx-region-component"
    :class="[
      { 'lx-data-block-wrapper-m': size === 'm' },
      { 'lx-data-block-wrapper-l': size === 'l' },
      { 'lx-data-block-expander': expandable },
      { 'lx-data-block-expanded': expanded },
      { 'lx-data-block-disabled': isDisabled },
      { 'lx-data-block-custom-header': $slots.customHeader },
      { 'lx-data-block-invalid': invalid },
      { 'lx-data-block-selected': selected },
      { 'lx-data-block-busy': busy },
    ]"
    role="group"
  >
    <div class="lx-data-block">
      <header
        class="lx-data-block-header"
        :for="id"
        :role="expandable ? 'button' : null"
        :tabindex="expandable && !isDisabled ? 0 : null"
        :aria-expanded="expandable ? expanded : null"
        :aria-invalid="invalid"
        :aria-errormessage="showInvalidationMessage ? `${id}-invalidation-message` : null"
        :aria-label="ariaLabel"
        :aria-describedby="
          [
            width <= 500 || expanded ? null : `data-block-${id}-desc`,
            showInvalidationMessage ? `${id}-invalidation-message` : null,
          ]
            .filter(Boolean)
            .join(' ') || null
        "
        @click="toggleExpander"
        @keydown.space="handleKeyDown"
        @keyup.space="toggleExpander"
        @keyup.enter="toggleExpander"
      >
        <slot name="customHeader" v-if="$slots.customHeader" />
        <template v-else>
          <div class="lx-icons" v-if="hasSelecting && selectable" @click.stop>
            <LxRadioButton
              v-if="selectionKind === 'single'"
              :id="`${id}-select`"
              v-model="selected"
              :disabled="isDisabled"
              @keyup.space.stop="emits('selectingClick', id)"
              @click="emits('selectingClick', id)"
            />
            <LxCheckbox
              v-else-if="selectionKind === 'multiple'"
              :id="`${id}-select`"
              v-model="selected"
              :disabled="isDisabled"
              @keyup.space.stop="emits('selectingClick', id)"
              @click="emits('selectingClick', id)"
            />
          </div>
          <div class="lx-icons" v-else-if="hasSelecting && !selectable" aria-hidden="true">
            <span />
          </div>
          <div class="lx-icons" v-else>
            <LxIcon v-if="icon && !busy" :value="icon" customClass="lx-icon" :iconSet="iconSet" />
            <div class="lx-loader-container" v-if="busy">
              <LxLoader :loading="true" size="s" />
            </div>
          </div>
          <div class="lx-content">
            <div
              :class="[{ 'lx-primary-uppercase': uppercase }]"
              class="lx-primary lx-title"
              v-tooltip="name"
            >
              {{ name }}
            </div>
            <div
              class="lx-secondary"
              :id="`data-block-${id}-desc`"
              v-tooltip="description"
              :aria-hidden="width <= 500 || expanded ? 'true' : null"
              v-show="description"
            >
              {{ description }}
            </div>
          </div>
          <div class="lx-indications">
            <LxIcon
              v-if="expandable || invalid"
              :value="expandIcon"
              :title="expandIconTitle"
              :meaningful="invalid"
            />
          </div>
        </template>
        <div v-if="showInvalidationMessage" class="lx-invisible" :id="`${id}-invalidation-message`">
          {{ invalidationMessageClamped }}
        </div>
      </header>
      <div class="additional-buttons" v-if="Number(actionDefinitionsLength) > 0">
        <LxActionButton
          v-if="actionDefinitionsResolved.length === 1"
          :action="actionDefinitionsResolved[0]"
          :id="`${id}-action-${actionDefinitionsResolved[0].id}`"
          kind="ghost"
          :disabled="isDisabled || actionDefinitionsResolved[0].disabled"
          variant="icon-only"
          @click="handleActionClick(actionDefinitionsResolved[0].id, props.id)"
        />
        <LxDropDownMenu
          v-else
          :id="`${id}-actions-menu`"
          :actionDefinitions="actionDefinitionsResolved"
          :actionGroupDefinitions="actionGroupDefinitions"
          :disabled="isDisabled"
          @actionClick="(id) => handleActionClick(id, props.id)"
        >
          <LxButton
            :id="`${id}-overflow-button`"
            icon="overflow-menu"
            kind="ghost"
            :disabled="isDisabled"
            :label="displayTexts.overflowMenu"
            variant="icon-only"
            tabindex="-1"
          />
        </LxDropDownMenu>
      </div>
      <div v-if="Number(actionDefinitionsLength) === 0" />
    </div>
    <article class="lx-data-block-content">
      <transition name="expander-transition">
        <div class="lx-main" v-show="expanded">
          <slot />

          <footer v-show="$slots.toolbar" class="lx-button-set">
            <slot name="toolbar" />
          </footer>
        </div>
      </transition>
    </article>
  </div>
</template>
