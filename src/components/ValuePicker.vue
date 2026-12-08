<script setup>
import { computed, onMounted, ref, inject, watch } from 'vue';
import { generateUUID, stringifyItemsByIdAttribute } from '@/utils/stringUtils';
import { clampText, getDisplayTexts, isNil } from '@/utils/generalUtils';
import LxEmptyValue from '@/components/EmptyValue.vue';

import LxValuePickerDefault from '@/components/valuePickers/Default.vue';
import LxValuePickerDropDown from '@/components/valuePickers/DropDown.vue';
import LxValuePickerTileTag from '@/components/valuePickers/TileTag.vue';
import LxValuePickerRotator from '@/components/valuePickers/Rotator.vue';
import LxValuePickerIndicator from '@/components/valuePickers/Indicator.vue';
import LxValuePickerHorizontal from '@/components/valuePickers/Horizontal.vue';
import usePrintMode from '@/hooks/usePrintMode';
import { useBuilderRegistration } from '@/utils/builderUtils';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  modelValue: { type: [Array, String, Number], default: () => [] },
  items: { type: Array, default: () => [], group: 'main', sequence: 1 },
  idAttribute: { type: String, default: 'id', group: 'additional', sequence: 5 },
  nameAttribute: { type: String, default: 'name', group: 'additional', sequence: 6 },
  iconAttribute: { type: String, default: 'icon', group: 'additional', sequence: 7 },
  iconSetAttribute: { type: String, default: 'iconSet', group: 'additional', sequence: 8 },
  categoryAttribute: { type: String, default: 'category', group: 'additional', sequence: 9 },
  descriptionAttribute: { type: String, default: 'description', group: 'additional', sequence: 10 },
  groupId: { type: String, default: () => generateUUID(), group: 'additional', sequence: 11 },
  variant: {
    type: String,
    default: 'default',
    options: [
      'default',
      'dropdown',
      'tiles',
      'tags',
      'rotator',
      'default-custom',
      'dropdown-custom',
      'tiles-custom',
      'tags-custom',
      'rotator-custom',
      'indicator',
      'horizontal',
      'horizontal-custom',
    ],
    group: 'main',
    sequence: 2,
  }, // 'default' || 'dropdown' || 'tiles' || 'tags' || 'rotator' || 'default-custom' || 'dropdown-custom' || 'tiles-custom' || 'tags-custom'|| 'rotator-custom' || 'indicator' || 'horizontal' || 'horizontal-custom'
  selectionKind: {
    type: String,
    default: 'single',
    options: ['single', 'multiple'],
    group: 'main',
    sequence: 3,
  }, // 'single' (with radio buttons; can select one item) or 'multiple' (with checkboxes; can select many items)
  nullable: { type: Boolean, default: false, group: 'main', sequence: 5 }, // Only if selectionKind === 'single'. If true - adds default radio button 'Not selected'. If false - one item must be already selected.
  standalone: { type: Boolean, default: true, group: 'additional', sequence: 12 }, // If false, radio items (selectionKind 'single') behave like checkboxes for navigation: every item gets its own tab stop instead of the roving tabindex, and arrow keys no longer move focus/selection - only Tab does. Used by LxDropDownMenu's 'tags' groups.
  placeholder: { type: String, default: null, group: 'main', sequence: 7 },
  hasSearch: { type: Boolean, default: false, group: 'main', sequence: 6 },
  searchString: { type: String, default: '', group: 'additional', sequence: 13 },
  tooltip: { type: String, default: null, group: 'main', sequence: 8 },
  readOnly: { type: Boolean, default: false, group: 'mode', sequence: 1 },
  readOnlyRenderType: {
    type: String,
    default: 'row',
    options: ['row', 'column'],
    group: 'mode',
    sequence: 3,
  }, // 'row' || 'column'
  alwaysAsArray: { type: Boolean, default: false, group: 'additional', sequence: 2 },
  disabled: { type: Boolean, default: false, group: 'mode', sequence: 2 },
  required: { type: Boolean, default: null, group: 'additional', sequence: 1 },
  invalid: { type: Boolean, default: false },
  invalidationMessage: { type: String, default: null },
  helperText: { type: String, default: null, group: 'main', sequence: 9 },
  helperTextKind: {
    type: String,
    default: 'label',
    options: ['label', 'icon'],
    group: 'main',
    sequence: 10,
  },
  searchAttributes: { type: Array, default: null, group: 'additional', sequence: 14 },
  hasSelectAll: { type: Boolean, default: false, group: 'main', sequence: 4 },
  labelId: { type: String, default: null, group: 'additional', sequence: 15 },
  stickyToolbar: { type: Boolean, default: false, group: 'additional', sequence: 3 },
  texts: { type: Object, default: () => ({}), group: 'additional', sequence: 4 },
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
  emptyValue: 'Nav norādīts',
  clearQuery: 'Notīrīt meklēšanu',
  clearChosen: 'Notīrīt visas izvēlētās vērtības',
  notSelected: 'Nav izvēlēts',
  searchPlaceholder: 'Ievadiet nosaukuma daļu, lai sameklētu vērtības',
  selectAll: 'Izvēlēties visu',
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxValuePicker'));

const dataState = computed(() =>
  JSON.stringify({
    variant: props.variant,
    selectionKind: props.selectionKind,
    hasSearch: props.hasSearch,
    readOnly: props.readOnly,
    readOnlyRenderType: props.readOnlyRenderType,
  })
);

const emits = defineEmits(['update:modelValue', 'update:searchString']);

const stringifiedItems = computed(() =>
  stringifyItemsByIdAttribute(props.items, props.idAttribute)
);

function isDropdownVariant() {
  return props.variant === 'dropdown' || props.variant === 'dropdown-custom';
}

function isNotSelectedValue(value) {
  return Boolean(value) && (value === 'notSelected' || value[0] === 'notSelected');
}

function getClearedValue() {
  return props.alwaysAsArray ? [] : null;
}

function getSingleSelectionValue(value) {
  return props.selectionKind === 'single' && value ? value[0] : value;
}

function getDropdownArrayValue(value) {
  if (!value) return null;
  return props.selectionKind === 'single' ? [value] : value;
}

function normalizeModelValue(value) {
  if (!props.alwaysAsArray && !isDropdownVariant()) {
    return getSingleSelectionValue(value);
  }

  if (props.alwaysAsArray && isDropdownVariant()) {
    return getDropdownArrayValue(value);
  }

  return value;
}

const internalSearchString = ref(props.searchString);

const reactiveSearchString = computed({
  get() {
    return internalSearchString.value;
  },
  set(value) {
    internalSearchString.value = value;
    emits('update:searchString', value);
  },
});

watch(
  () => props.searchString,
  (val) => {
    internalSearchString.value = val;
  }
);

const model = computed({
  get() {
    if (typeof props.modelValue === 'number') {
      return String(props.modelValue);
    }
    return props.modelValue;
  },
  set(value) {
    if (isNotSelectedValue(value)) {
      emits('update:modelValue', getClearedValue());
    } else {
      emits('update:modelValue', normalizeModelValue(value));
    }
  },
});

const printMode = usePrintMode();

const DROPDOWN_VARIANTS = new Set(['dropdown', 'dropdown-custom']);

// Variants that show item descriptions on screen
const DESCRIBED_VARIANTS = new Set(['default', 'default-custom', 'tiles', 'tiles-custom']);

// Read-only and dropdown items aren't seen on screen, so nothing selected prints as an empty value
const printsEmpty = computed(() => props.readOnly || DROPDOWN_VARIANTS.has(props.variant));

// Reads the model directly, since the variants can write it
const printItems = computed(() => {
  const selectedIds = new Set(
    [model.value]
      .flat()
      .filter((id) => !isNil(id) && id !== '')
      .map(String)
  );
  const items = stringifiedItems.value || [];
  if (!selectedIds.size && printsEmpty.value) return [];
  const selectedItems = selectedIds.size
    ? items.filter((item) => selectedIds.has(String(item[props.idAttribute])))
    : items;
  const described = DESCRIBED_VARIANTS.has(props.variant);
  return selectedItems.map((item) => ({
    name: item[props.nameAttribute],
    description: described ? item[props.descriptionAttribute] : null,
  }));
});

const rowId = inject('rowId', ref(null));
const labelledBy = computed(() => props.labelId || rowId.value);

const rowRequired = inject('rowRequired', ref(null));
const isRequired = computed(() =>
  Boolean(isNil(props.required) ? rowRequired.value : props.required)
);

onMounted(() => {
  const updateModelValue = (value) => emits('update:modelValue', value);

  // Handle existing value
  if (model.value) {
    const shouldBeArray = props.alwaysAsArray || props.selectionKind === 'multiple';
    if (!Array.isArray(model.value) && shouldBeArray) {
      updateModelValue([model.value]);
    }
    return;
  }

  // Handle missing value
  if (props.selectionKind === 'multiple') {
    updateModelValue([]);
  } else if (props.selectionKind === 'single') {
    updateModelValue(null);
  }
});

useBuilderRegistration('LxValuePicker', props, { texts: textsDefault });
</script>

<template>
  <div class="lx-field-wrapper" ref="refRoot">
    <div
      class="lx-value-picker-wrapper"
      data-component="lx-value-picker"
      :data-id="id"
      :data-state="dataState"
    >
      <div v-if="printMode" class="lx-value-picker-print-wrapper">
        <ul class="lx-column-read-only-data">
          <li v-for="(item, index) in printItems" :key="index">
            {{ item.name }}
            <p v-if="item.description" class="lx-description">{{ item.description }}</p>
          </li>
        </ul>
        <p v-if="!printItems.length && printsEmpty" class="lx-data">
          <LxEmptyValue :texts="{ emptyValue: displayTexts.emptyValue }" />
        </p>
        <div v-if="printMode && !readOnly && !invalid && helperText" class="lx-helper-text">
          {{ clampText(helperText) }}
        </div>
      </div>
      <template v-else>
        <LxValuePickerDefault
          v-if="variant === 'default' || variant === 'default-custom'"
          :role="selectionKind === 'single' ? 'radiogroup' : 'group'"
          :id="id"
          v-model="model"
          :items="stringifiedItems"
          :idAttribute="idAttribute"
          :nameAttribute="nameAttribute"
          :descriptionAttribute="descriptionAttribute"
          :groupId="groupId"
          :selectionKind="selectionKind"
          :disabled="disabled"
          :required="isRequired"
          :invalid="invalid"
          :invalidation-message="invalidationMessage"
          :helperText="helperText"
          :helperTextKind="helperTextKind"
          :texts="displayTexts"
          :placeholder="placeholder"
          :tooltip="tooltip"
          :has-search="hasSearch"
          v-model:searchString="reactiveSearchString"
          :always-as-array="alwaysAsArray"
          :nullable="nullable"
          :readOnly="readOnly"
          :readOnlyRenderType="readOnlyRenderType"
          :variant="variant"
          :search-attributes="searchAttributes"
          :hasSelectAll="hasSelectAll"
          :labelId="labelledBy"
          :stickyToolbar="stickyToolbar"
        >
          <template v-slot:customItem="slotData" v-if="$slots.customItem">
            <slot name="customItem" v-bind="slotData" />
          </template>
        </LxValuePickerDefault>

        <LxValuePickerDropDown
          v-if="variant === 'dropdown' || variant === 'dropdown-custom'"
          :id="id"
          v-model="model"
          :items="stringifiedItems"
          :idAttribute="idAttribute"
          :nameAttribute="nameAttribute"
          :descriptionAttribute="descriptionAttribute"
          :groupId="groupId"
          :selectionKind="selectionKind"
          :disabled="disabled"
          :required="isRequired"
          :invalid="invalid"
          :invalidation-message="invalidationMessage"
          :helperText="helperText"
          :helperTextKind="helperTextKind"
          :texts="displayTexts"
          :placeholder="placeholder"
          :tooltip="tooltip"
          :has-search="hasSearch"
          v-model:searchString="reactiveSearchString"
          :always-as-array="alwaysAsArray"
          :nullable="nullable"
          :readOnly="readOnly"
          :readOnlyRenderType="readOnlyRenderType"
          :variant="variant"
          :search-attributes="searchAttributes"
          :hasSelectAll="hasSelectAll"
          :labelId="labelledBy"
        >
          <template v-slot:customItemDropdown="slotData">
            <slot name="customItem" v-bind="slotData" />
          </template>
        </LxValuePickerDropDown>

        <LxValuePickerTileTag
          v-if="
            variant === 'tiles' ||
            variant === 'tags' ||
            variant === 'tiles-custom' ||
            variant === 'tags-custom'
          "
          :id="id"
          v-model="model"
          :items="stringifiedItems"
          :idAttribute="idAttribute"
          :nameAttribute="nameAttribute"
          :descriptionAttribute="descriptionAttribute"
          :groupId="groupId"
          :variant="variant"
          :selectionKind="selectionKind"
          :disabled="disabled"
          :required="isRequired"
          :invalid="invalid"
          :invalidation-message="invalidationMessage"
          :helperText="helperText"
          :helperTextKind="helperTextKind"
          :texts="displayTexts"
          :placeholder="placeholder"
          :tooltip="tooltip"
          :always-as-array="alwaysAsArray"
          :has-search="hasSearch"
          v-model:searchString="reactiveSearchString"
          :nullable="nullable"
          :standalone="standalone"
          :readOnly="readOnly"
          :readOnlyRenderType="readOnlyRenderType"
          :search-attributes="searchAttributes"
          :hasSelectAll="hasSelectAll"
          :labelId="labelledBy"
          :stickyToolbar="stickyToolbar"
        >
          <template v-slot:customItem="slotData" v-if="$slots.customItem">
            <slot name="customItem" v-bind="slotData" />
          </template>
        </LxValuePickerTileTag>

        <LxValuePickerRotator
          v-if="variant === 'rotator' || variant === 'rotator-custom'"
          :id="id"
          v-model="model"
          :items="stringifiedItems"
          :idAttribute="idAttribute"
          :nameAttribute="nameAttribute"
          :descriptionAttribute="descriptionAttribute"
          :groupId="groupId"
          :variant="variant"
          :selectionKind="selectionKind"
          :disabled="disabled"
          :required="isRequired"
          :invalid="invalid"
          :invalidation-message="invalidationMessage"
          :helperText="helperText"
          :helperTextKind="helperTextKind"
          :texts="displayTexts"
          :placeholder="placeholder"
          :tooltip="tooltip"
          :always-as-array="alwaysAsArray"
          :has-search="hasSearch"
          :nullable="nullable"
          :readOnly="readOnly"
          :readOnlyRenderType="readOnlyRenderType"
          :search-attributes="searchAttributes"
          :labelId="labelledBy"
        >
          <template v-slot:customItem="slotData" v-if="$slots.customItem">
            <slot name="customItem" v-bind="slotData" />
          </template>
        </LxValuePickerRotator>

        <LxValuePickerIndicator
          v-if="variant === 'indicator'"
          :id="id"
          v-model="model"
          :items="stringifiedItems"
          :idAttribute="idAttribute"
          :nameAttribute="nameAttribute"
          :iconAttribute="iconAttribute"
          :iconSetAttribute="iconSetAttribute"
          :categoryAttribute="categoryAttribute"
          :descriptionAttribute="descriptionAttribute"
          :groupId="groupId"
          :variant="variant"
          :selectionKind="selectionKind"
          :disabled="disabled"
          :required="isRequired"
          :invalid="invalid"
          :invalidation-message="invalidationMessage"
          :helperText="helperText"
          :helperTextKind="helperTextKind"
          :texts="displayTexts"
          :placeholder="placeholder"
          :tooltip="tooltip"
          :always-as-array="alwaysAsArray"
          :has-search="hasSearch"
          v-model:searchString="reactiveSearchString"
          :nullable="nullable"
          :readOnly="readOnly"
          :readOnlyRenderType="readOnlyRenderType"
          :search-attributes="searchAttributes"
          :hasSelectAll="hasSelectAll"
          :labelId="labelledBy"
          :stickyToolbar="stickyToolbar"
        >
          <template v-slot:customItem="slotData" v-if="$slots.customItem">
            <slot name="customItem" v-bind="slotData" />
          </template>
        </LxValuePickerIndicator>

        <LxValuePickerHorizontal
          v-if="variant === 'horizontal' || variant === 'horizontal-custom'"
          :id="id"
          v-model="model"
          :items="stringifiedItems"
          :idAttribute="idAttribute"
          :nameAttribute="nameAttribute"
          :descriptionAttribute="descriptionAttribute"
          :groupId="groupId"
          :selectionKind="selectionKind"
          :disabled="disabled"
          :required="isRequired"
          :invalid="invalid"
          :invalidation-message="invalidationMessage"
          :helperText="helperText"
          :helperTextKind="helperTextKind"
          :texts="displayTexts"
          :placeholder="placeholder"
          :tooltip="tooltip"
          :has-search="hasSearch"
          v-model:searchString="reactiveSearchString"
          :always-as-array="alwaysAsArray"
          :nullable="nullable"
          :readOnly="readOnly"
          :readOnlyRenderType="readOnlyRenderType"
          :variant="variant"
          :search-attributes="searchAttributes"
          :hasSelectAll="hasSelectAll"
          :labelId="labelledBy"
          :stickyToolbar="stickyToolbar"
        >
          <template v-slot:customItem="slotData" v-if="$slots.customItem">
            <slot name="customItem" v-bind="slotData" />
          </template>
        </LxValuePickerHorizontal>
      </template>
    </div>
  </div>
</template>
