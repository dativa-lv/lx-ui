<script setup>
import { ref, computed, onMounted, watch, nextTick, provide } from 'vue';
import { wordSearch, generateUUID } from '@/utils/stringUtils';
import useLx from '@/hooks/useLx';
import { lxDevUtils } from '@/utils';
import { clampText, getDisplayTexts, isDefined } from '@/utils/generalUtils';

import LxRadioButton from '@/components/RadioButton.vue';
import LxCheckbox from '@/components/Checkbox.vue';
import LxSearchableText from '@/components/SearchableText.vue';
import LxToolbar from '@/components/Toolbar.vue';
import LxEmptyValue from '@/components/EmptyValue.vue';
import LxIcon from '@/components/Icon.vue';
import LxInfoWrapper from '@/components/InfoWrapper.vue';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  modelValue: { type: [Array, String], default: () => [] },
  items: { type: Array, default: () => [] },
  idAttribute: { type: String, default: 'id' },
  nameAttribute: { type: String, default: 'name' },
  descriptionAttribute: { type: String, default: 'description' },
  groupId: { type: String, default: null },
  selectionKind: { type: String, default: 'single' }, // 'single' (with radio buttons; can select one item) or 'multiple' (with checkboxes; can select many items)
  nullable: { type: Boolean, default: false }, // Only if selectionKind === 'single'. If true - adds default radio button 'Not selected'. If false - one item must be already selected.
  variant: { type: String, default: 'default' },
  placeholder: { type: String, default: null },
  hasSearch: { type: Boolean, default: false },
  searchString: { type: String, default: '' },
  tooltip: { type: String, default: null },
  readOnly: { type: Boolean, default: false },
  readOnlyRenderType: { type: String, default: 'row' }, // 'row' || 'column'
  alwaysAsArray: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  invalid: { type: Boolean, default: false },
  invalidationMessage: { type: String, default: null },
  helperText: { type: String, default: null },
  helperTextKind: { type: String, default: 'label', options: ['label', 'icon'] },
  searchAttributes: { type: Array, default: null },
  hasSelectAll: { type: Boolean, default: false },
  labelId: { type: String, default: null },
  stickyToolbar: { type: Boolean, default: false },
  texts: { type: Object, default: () => ({}) },
});

const emits = defineEmits(['update:modelValue', 'update:searchString']);

const textsDefault = {
  emptyValue: 'Nav norādīts',
  clearQuery: 'Notīrīt meklēšanu',
  clearChosen: 'Notīrīt visas izvēlētās vērtības',
  notSelected: 'Nav izvēlēts',
  searchPlaceholder: 'Ievadiet nosaukuma daļu, lai sameklētu vērtības',
  selectAll: 'Izvēlēties visu',
  helperTextLabel: 'Papildinformācija',
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxValuePicker'));
const invalidationMessageClamped = computed(() => clampText(props.invalidationMessage));
const showInvalidationMessage = computed(() => props.invalid && props.invalidationMessage);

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
  return ids.length ? ids.join(' ') : null;
});

const ariaRequired = computed(() =>
  props.required && props.selectionKind === 'single' ? true : null
);
provide('rowRequired', ref(null));

const model = computed({
  get() {
    return props.modelValue;
  },
  set(value) {
    emits('update:modelValue', value);
  },
});

onMounted(() => {
  if (!model.value && props.selectionKind === 'multiple') {
    model.value = [];
  }

  if (
    props.items.length === 0 &&
    model.value !== null &&
    model.value !== undefined &&
    model.value.length > 0
  ) {
    lxDevUtils.log(
      `LxValuePicker [${props.id}]: No items available but v-model value is set`,
      useLx().getGlobals()?.environment,
      'error'
    );
  }
});

const itemsModel = ref({});
const itemsDisplay = computed(() => {
  const res = [...props.items];
  if (props.selectionKind === 'single' && props.nullable)
    res.unshift({
      [props.idAttribute]: 'notSelected',
      [props.nameAttribute]: displayTexts.value.notSelected,
    });

  return res;
});

const notSelectedId = 'notSelected';

function resetSelection() {
  itemsDisplay.value?.forEach((item) => {
    itemsModel.value[item[props.idAttribute]?.toString()] = false;
  });
}

function updateSelectionFromModel() {
  if (Array.isArray(model.value)) {
    model.value.forEach((id) => {
      if (id) {
        itemsModel.value[id.toString()] = true;
      }
    });
  } else {
    itemsModel.value[model.value.toString()] = true;
  }
}

function handleNoModel() {
  if (props.selectionKind === 'single') {
    const selectedId = props.nullable ? notSelectedId : itemsDisplay.value[0][props.idAttribute];
    itemsModel.value[selectedId] = true;
    selectSingle(selectedId);
  }
}

function activate() {
  // Reset all items as not selected
  resetSelection();

  // Update selection based on the model
  if (model.value) {
    updateSelectionFromModel();
  } else {
    handleNoModel();
  }
}
activate();

watch(
  () => {
    const { value } = model;
    const length = value?.length;
    return { value, length };
  },
  ({ value, length }) => {
    activate();

    if (Array.isArray(value) && length === 0) {
      itemsModel.value.notSelected = true;
    }
  }
);

const selectedItems = computed(() => {
  const ret = [];
  let temp = model.value;
  if (!Array.isArray(model.value)) {
    temp = [temp];
  }
  temp.forEach((id) => {
    itemsDisplay.value.forEach((item) => {
      if (id === item[props.idAttribute]) {
        ret.push(item);
      }
    });
  });
  return ret;
});

function getName(returnPlaceholder = true) {
  let text = '';

  if (model.value && !Array.isArray(model.value)) {
    return selectedItems.value[0]?.[props.nameAttribute];
  }
  if (model.value && model.value.length > 0) {
    text = selectedItems.value?.map((item) => item[props.nameAttribute])?.join(', ');
  } else if (returnPlaceholder) {
    text = props.placeholder;
  }

  return text;
}

function getItemId(id) {
  return `${props.id}-item-${id}`;
}

function getLabelId(id) {
  return `${id}-${props.id}-label`;
}

function selectSingle(id) {
  if (props.disabled) return;

  // Deselect previously selected item
  if (model.value && !Array.isArray(model.value) && model.value !== notSelectedId) {
    itemsModel.value[model.value.toString()] = false;
  } else if (Array.isArray(model.value) && model.value.length > 0) {
    itemsModel.value[model.value[0].toString()] = false;
  }

  // nextTick necessary to fix false to nullable bug
  nextTick(() => {
    // Select the new item
    if (id === notSelectedId) {
      model.value = null;
      itemsModel.value.notSelected = true;
    } else {
      model.value = [id];
      itemsModel.value[id] = true;
    }
  });
}

watch(
  () => props.selectionKind,
  (newValue) => {
    activate();
    itemsModel.value = {};

    if (newValue === 'multiple') {
      model.value = [];
      if (itemsDisplay.value[0][props.idAttribute] === notSelectedId) itemsDisplay.value.shift();
    } else if (newValue === 'single') {
      if (props.nullable) {
        selectSingle(notSelectedId);
      } else {
        selectSingle(itemsDisplay.value[0][props.idAttribute]);
      }
    }
  }
);

function selectMultiple(id) {
  if (props.disabled) return;

  const idModel = ref(itemsModel.value[id]);
  idModel.value = !idModel.value;

  const res = [...model.value];

  if (idModel.value) {
    // Check if item already exists in model
    const index = res?.indexOf(id);
    if (index === -1) {
      // Add item to model
      res.push(id);
      itemsModel.value[id] = true;
    } else {
      // Remove item from model
      res?.splice(index, 1);
    }

    // Sort model according to order of items
    res?.sort(
      (a, b) =>
        Object.keys(itemsModel.value)?.indexOf(a?.toString()) -
        Object.keys(itemsModel.value)?.indexOf(b?.toString())
    );
  } else {
    itemsModel.value[id] = false;
    // Remove item from model
    const index = res?.indexOf(id);
    if (index > -1 && Array.isArray(res)) {
      res?.splice(index, 1);
    }
  }
  model.value = res;
}

const query = ref(props.hasSearch ? props.searchString : '');

const hiddenValues = ref([]);

function attributesSearch(item) {
  let found = false;
  props.searchAttributes?.forEach((attrName) => {
    const attrValue = item[attrName];
    if (wordSearch(query.value, attrValue)) {
      found = true;
    }
  });
  return found;
}

function search(string) {
  query.value = string;
  emits('update:searchString', string);
  hiddenValues.value = [];
  itemsDisplay.value?.forEach((val) => {
    if (props.searchAttributes) {
      if (!attributesSearch(val) && string.length !== 0) {
        hiddenValues.value.push(val);
      }
    } else if (
      !wordSearch(string, val[props.nameAttribute]) &&
      !wordSearch(string, val[props.descriptionAttribute]) &&
      string.length !== 0
    ) {
      hiddenValues.value.push(val);
    }
  });
}

watch(
  () => props.hasSearch,
  () => {
    query.value = '';
    emits('update:searchString', '');
  }
);

watch(
  () => props.searchString,
  (value) => {
    if (!props.hasSearch) return;
    if (value !== query.value) {
      search(value || '');
    }
  }
);

function isElementHidden(item) {
  if (query.value?.length > 0) {
    return hiddenValues.value.some(
      (obj) =>
        obj[props.idAttribute] === item[props.idAttribute] &&
        obj[props.nameAttribute] === item[props.nameAttribute]
    );
  }
  return false;
}

const columnReadOnly = computed(() =>
  selectedItems.value?.map((item) => item[props.nameAttribute])
);

const areSomeSelected = computed(() => {
  let res = false;
  props.items.forEach((item) => {
    if (Array.isArray(model.value) && model.value?.includes(item[props.idAttribute])) res = true;
    return true;
  });
  return res;
});

const areAllSelected = computed(() => {
  let res = props.items?.length > 0;
  props.items.forEach((item) => {
    if (Array.isArray(model.value)) {
      if (!model.value.includes(item[props.idAttribute])) {
        res = false;
      }
    }
  });
  return res;
});

const selectionState = computed(() => {
  if (!areSomeSelected.value) {
    return 'checkbox';
  }

  if (areAllSelected.value) {
    return 'checkbox-filled';
  }

  return 'checkbox-indeterminate';
});

function selectAll() {
  if (areAllSelected.value) {
    model.value = [];
  } else if (areSomeSelected.value) {
    model.value = [];
  } else {
    const res = [];
    const states = {};
    props.items.forEach((item) => {
      res.push(item[props.idAttribute]);
      states[item[props.idAttribute]] = true;
    });
    model.value = res;
    itemsModel.value = states;
  }
}

function getTabIndex(id) {
  const isFirstItem =
    itemsDisplay.value.length > 0 && itemsDisplay.value[0][props.idAttribute] === id;
  const isValidModel = itemsDisplay.value.some((item) => item[props.idAttribute] === model.value);
  if (model.value === id || (isFirstItem && !isValidModel)) {
    return '0';
  }
  return '-1';
}
const wrapperRef = ref();
</script>
<template>
  <div
    ref="wrapperRef"
    class="lx-value-picker-default-wrapper"
    :class="[
      { 'lx-invalid': invalid },
      { 'select-all': hasSelectAll && selectionKind === 'multiple' },
    ]"
    :aria-invalid="invalid"
    :aria-errormessage="showInvalidationMessage ? `${id}-invalidation-message` : null"
    :aria-describedby="describedBy"
    role="radiogroup"
    :aria-labelledby="labelId"
    :aria-required="ariaRequired"
    v-tooltip="tooltip"
    :id="id"
    data-container="value-picker-items-wrapper"
  >
    <template v-if="readOnly">
      <p v-if="readOnlyRenderType === 'row'" class="lx-data">
        {{ getName(false) }}
        <LxEmptyValue
          v-if="model === null || model === undefined || model?.length < 1"
          :texts="{ emptyValue: displayTexts.emptyValue }"
        />
      </p>
      <ul v-if="readOnlyRenderType === 'column'" class="lx-column-read-only-data">
        <li v-for="(item, index) in columnReadOnly" :key="index">{{ item }}</li>
      </ul>
    </template>

    <template v-else>
      <LxToolbar
        :id="`${id}-toolbar`"
        v-if="hasSearch || (hasSelectAll && selectionKind === 'multiple')"
        class="lx-floating-toolbar"
        :disabled="disabled"
        :hasSearch="hasSearch"
        :searchString="query"
        searchMode="defaultForce"
        :hasSelectAll="hasSelectAll && selectionKind === 'multiple'"
        :selectionState="selectionState"
        selectAllSide="left"
        :selectAllVariant="hasSearch ? 'icon-only' : 'default'"
        :texts="{
          placeholder: displayTexts.searchPlaceholder,
          clear: displayTexts.clearQuery,
          selectAllRows: displayTexts.selectAll,
          clearSelected: displayTexts.clearChosen,
        }"
        :sticky="stickyToolbar"
        :wrapperRef="wrapperRef"
        @update:searchString="search"
        @selectAll="selectAll"
        @deselectAll="selectAll"
      />
      <div
        v-for="(item, index) in itemsDisplay"
        :id="`${id}-${index}`"
        :key="item[idAttribute]"
        class="lx-value-picker-default-item"
        :class="[
          { 'lx-value-hidden': isElementHidden(item) },
          { 'lx-value-picker-item-disabled': disabled },
        ]"
        data-container="value-picker-item"
      >
        <LxRadioButton
          v-if="selectionKind === 'single'"
          v-model="itemsModel[item[idAttribute]]"
          :id="getItemId(item[idAttribute])"
          :group-id="groupId"
          :disabled="disabled"
          :value="item[idAttribute].toString()"
          :tabindex="getTabIndex(item[idAttribute])"
          :label-id="`${getLabelId(item[idAttribute])}`"
          @click="selectSingle(item[idAttribute])"
        >
          <div
            class="lx-value-picker-default-item-container"
            :id="`${getLabelId(item[idAttribute])}`"
            v-if="variant === 'default'"
          >
            <div class="lx-value-picker-default-item-label">
              <LxSearchableText mode="words" :value="item[nameAttribute]" :search-string="query" />
            </div>
            <div class="lx-value-picker-default-item-description">
              <LxSearchableText
                mode="words"
                :value="item[descriptionAttribute]"
                :search-string="query"
              />
            </div>
          </div>
          <div
            class="lx-value-picker-default-item-container"
            :id="`${getLabelId(item[idAttribute])}`"
            v-else-if="variant === 'default-custom'"
          >
            <div>
              <slot name="customItem" v-bind="item"></slot>
            </div>
          </div>
        </LxRadioButton>

        <LxCheckbox
          v-if="selectionKind === 'multiple'"
          :id="getItemId(item[idAttribute])"
          :group-id="groupId"
          v-model="itemsModel[item[idAttribute]]"
          :disabled="disabled"
          :value="item[idAttribute]?.toString()"
          :label-id="`${getLabelId(item[idAttribute])}`"
          :builderOptions="{ innerComponent: true }"
          @click="selectMultiple(item[idAttribute])"
          @keydown.space.prevent="selectMultiple(item[idAttribute])"
        >
          <div
            class="lx-value-picker-default-item-container"
            :id="`${getLabelId(item[idAttribute])}`"
            v-if="variant === 'default'"
          >
            <div class="lx-value-picker-default-item-label">
              <LxSearchableText mode="words" :value="item[nameAttribute]" :search-string="query" />
            </div>
            <div class="lx-value-picker-default-item-description">
              <LxSearchableText
                mode="words"
                :value="item[descriptionAttribute]"
                :search-string="query"
              />
            </div>
          </div>
          <div
            class="lx-value-picker-default-item-container"
            :id="`${getLabelId(item[idAttribute])}`"
            v-else-if="variant === 'default-custom'"
          >
            <div>
              <slot name="customItem" v-bind="item"></slot>
            </div>
          </div>
        </LxCheckbox>
      </div>

      <div
        v-if="showInvalidationMessage"
        class="lx-invalidation-message"
        :id="`${id}-invalidation-message`"
      >
        {{ invalidationMessageClamped }}
      </div>
      <div class="lx-helper-text" v-if="showInlineHelper" :id="`${id}-helper`">
        {{ helperTextClamped }}
      </div>
      <template v-else-if="showInfoHelper">
        <div class="lx-helper-info-row">
          <LxInfoWrapper
            placement="bottom"
            offset-distance="6"
            :disabled="disabled"
            :label="displayTexts.helperTextLabel"
          >
            <LxIcon customClass="lx-helper-icon" value="info" />
            <span>{{ displayTexts.helperTextLabel }}</span>
            <template #panel>
              <p class="lx-data">{{ helperTextClamped }}</p>
            </template>
          </LxInfoWrapper>
        </div>
        <div class="lx-invisible" :id="`${id}-helper`">
          {{ helperTextClamped }}
        </div>
      </template>
    </template>
  </div>
</template>
