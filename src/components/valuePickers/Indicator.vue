<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue';
import { textSearch, generateUUID } from '@/utils/stringUtils';
import { clampText, getDisplayTexts, isDefined } from '@/utils/generalUtils';

import useLx from '@/hooks/useLx';
import LxIcon from '@/components/Icon.vue';
import LxToolbar from '@/components/Toolbar.vue';
import LxInfoWrapper from '@/components/InfoWrapper.vue';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  modelValue: { type: [Array, String], default: () => [] },
  items: { type: Array, default: () => [] },
  idAttribute: { type: String, default: 'id' },
  nameAttribute: { type: String, default: 'name' },
  iconAttribute: { type: String, default: 'icon' },
  iconSetAttribute: { type: String, default: 'iconSet' },
  categoryAttribute: { type: String, default: 'category' },
  descriptionAttribute: { type: String, default: 'description' },
  groupId: { type: String, default: null },
  variant: { type: String, default: 'indicator' },
  selectionKind: { type: String, default: 'single' }, // 'single' (with radio buttons; can select one item) or 'multiple' (with checkboxes; can select many items)
  nullable: { type: Boolean, default: false }, // Only if selectionKind === 'single'. If true - adds default radio button 'Not selected'. If false - one item must be already selected.
  placeholder: { type: String, default: null },
  hasSearch: { type: Boolean, default: false },
  searchString: { type: String, default: '' },
  alwaysAsArray: { type: Boolean, default: false },
  tooltip: { type: String, default: null },
  readOnly: { type: Boolean, default: false },
  readOnlyRenderType: { type: String, default: 'row' }, // 'row' || 'column'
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

const textsDefault = {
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

const emits = defineEmits(['update:modelValue', 'update:searchString']);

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
});

const highlightedItemId = ref(null);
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

function activate() {
  // First set all items as not selected
  itemsDisplay.value?.forEach((item) => {
    itemsModel.value[item[props.idAttribute]?.toString()] = false;
  });

  // Then set items from model as selected
  if (model.value) {
    if (Array.isArray(model.value)) {
      model.value?.forEach((id) => {
        if (id) {
          itemsModel.value[id?.toString()] = true;
        }
      });
    } else {
      itemsModel.value[model.value?.toString()] = true;
    }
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

function getIcon(item, iconAttribute) {
  return item[iconAttribute] ? item[iconAttribute] : 'none';
}

function getIconSet(item, iconSetAttribute) {
  return item[iconSetAttribute] || (() => useLx().getGlobals()?.iconSet)();
}

function getItemId(id) {
  return `${props.id}-item-${id}`;
}

function selectSingle(id) {
  if (props.disabled || props.readOnly) return;

  highlightedItemId.value = id;

  // Deselect previously selected item
  if (model.value && !Array.isArray(model.value) && model.value !== notSelectedId) {
    itemsModel.value[model.value.toString()] = false;
  } else if (Array.isArray(model.value) && model.value.length > 0) {
    itemsModel.value[model.value[0].toString()] = false;
  }

  // Select the new item
  if (id === notSelectedId) {
    model.value = null;
    itemsModel.value.notSelected = true;
  } else {
    model.value = [id];
    itemsModel.value[id] = true;
  }
}

watch(
  () => props.selectionKind,
  (newKind) => {
    activate();
    itemsModel.value = {};

    if (newKind === 'multiple') {
      model.value = [];
      if (itemsDisplay.value[0][props.idAttribute] === notSelectedId) itemsDisplay.value.shift();
    } else if (newKind === 'single') {
      if (props.nullable) {
        selectSingle(notSelectedId);
      } else {
        selectSingle(itemsDisplay.value[0][props.idAttribute]);
      }
    }
  }
);

function selectMultiple(id) {
  if (props.disabled || props.readOnly) {
    return;
  }

  const idModel = ref(itemsModel.value[id]);

  idModel.value = !idModel.value;

  const res = [...model.value];

  if (idModel.value) {
    // Check if item already exists in model
    const index = res?.indexOf(id);
    if (index === -1) {
      // Add item to model
      res?.push(id);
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
    if (textSearch(query.value, attrValue)) {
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
      !textSearch(string, val[props.nameAttribute]) &&
      !textSearch(string, val[props.descriptionAttribute]) &&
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

function checkNull(value) {
  if (!value) return 'notSelected';
  return value;
}

const navigableItems = computed(() => itemsDisplay.value);

function getSelectedSingleId() {
  const value = Array.isArray(model.value) ? model.value[0] : model.value;
  return value ?? null;
}

function getTabIndex(id) {
  const list = navigableItems.value;
  const isFirstItem = list.length > 0 && list[0][props.idAttribute] === id;
  const current = highlightedItemId.value ?? getSelectedSingleId();
  const isValidCurrent = list.some((item) => item[props.idAttribute] === current);
  if (current === id || (isFirstItem && !isValidCurrent)) return '0';
  return '-1';
}

function focusRadio(offset) {
  if (props.disabled || props.readOnly || !navigableItems.value.length) return;
  const list = navigableItems.value;
  const current = highlightedItemId.value ?? getSelectedSingleId();
  const index = Math.max(
    0,
    list.findIndex((item) => item[props.idAttribute] === current)
  );
  const nextId = list[(index + offset + list.length) % list.length][props.idAttribute];
  highlightedItemId.value = nextId;
  selectSingle(nextId);
  nextTick(() => {
    document.getElementById(getItemId(nextId))?.focus();
  });
}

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
function isSelected(item) {
  return (
    itemsModel.value[item[props.idAttribute]] ||
    (!props.alwaysAsArray && item[props.idAttribute] === model.value) ||
    item[props.idAttribute] === checkNull(model.value)
  );
}

const indicatorTooltips = computed(() => {
  const tooltips = {};
  itemsDisplay.value.forEach((item) => {
    tooltips[item[props.idAttribute]] = item[props.descriptionAttribute]
      ? `${item[props.nameAttribute]} : ${item[props.descriptionAttribute]}`
      : item[props.nameAttribute];
  });
  return tooltips;
});
const wrapperRef = ref();

const colorfulCategories = new Set(['red', 'orange', 'green', 'teal', 'yellow', 'blue', 'purple']);

function isColorful(item) {
  return colorfulCategories.has(item[props.categoryAttribute]);
}

const isDisabledOrReadOnly = computed(() => props.disabled || props.readOnly);
</script>

<template>
  <div
    ref="wrapperRef"
    class="lx-value-picker-indicators"
    :class="[
      { 'lx-invalid': invalid },
      { 'lx-disabled': disabled },
      { 'lx-read-only': readOnly },
      { 'lx-inactive': isDisabledOrReadOnly },
    ]"
    v-if="variant === 'indicator'"
    :id="id"
    v-tooltip="tooltip"
    :role="selectionKind === 'single' ? 'radiogroup' : 'group'"
    :aria-invalid="invalid"
    :aria-errormessage="showInvalidationMessage ? `${id}-invalidation-message` : null"
    :aria-describedby="describedBy"
    :aria-labelledby="labelId"
    :aria-required="ariaRequired"
  >
    <LxToolbar
      :id="`${id}-toolbar`"
      v-if="(hasSearch || (hasSelectAll && selectionKind === 'multiple')) && !readOnly"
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
    <ul
      role="presentation"
      v-if="selectionKind === 'single'"
      class="lx-indicator-set"
      data-container="value-picker-items-wrapper"
    >
      <li
        v-for="item in itemsDisplay"
        :key="item[idAttribute]"
        class="lx-indicator"
        :id="getItemId(item[idAttribute])"
        :group-id="groupId"
        :class="{
          'lx-indicator-selected': isSelected(item),
          'lx-value-hidden': isElementHidden(item),
          [`lx-indicator-${item[categoryAttribute]}`]: item[categoryAttribute] && isSelected(item),
          'lx-colorful-indicator': isColorful(item),
        }"
        :disabled="disabled"
        :aria-disabled="disabled"
        :readOnly="readOnly"
        :tabindex="disabled || readOnly ? '-1' : getTabIndex(item[idAttribute])"
        role="radio"
        :aria-checked="
          itemsModel[item[idAttribute]] ||
          (!alwaysAsArray && item[idAttribute] === model) ||
          item[idAttribute] === checkNull(model)
        "
        :aria-label="indicatorTooltips[item[idAttribute]]"
        data-container="value-picker-item"
        @click="selectSingle(item[idAttribute])"
        @keydown.space.prevent="selectSingle(item[idAttribute])"
        @keydown.enter.prevent="selectSingle(item[idAttribute])"
        @keydown.right.prevent="focusRadio(1)"
        @keydown.down.prevent="focusRadio(1)"
        @keydown.left.prevent="focusRadio(-1)"
        @keydown.up.prevent="focusRadio(-1)"
      >
        <template v-if="variant === 'indicator'">
          <LxIcon
            :value="getIcon(item, iconAttribute)"
            :title="indicatorTooltips[item[idAttribute]]"
            :iconSet="getIconSet(item, iconSetAttribute)"
            class="lx-indicator-icon"
          />
        </template>
      </li>
    </ul>
    <ul
      role="presentation"
      v-if="selectionKind === 'multiple'"
      class="lx-indicator-set"
      data-container="value-picker-items-wrapper"
    >
      <li
        v-for="item in itemsDisplay"
        :key="item[idAttribute]"
        class="lx-indicator"
        :id="getItemId(item[idAttribute])"
        :group-id="groupId"
        :class="{
          'lx-indicator-selected': itemsModel[item[idAttribute]],
          'lx-value-hidden': isElementHidden(item),
          [`lx-indicator-${item[categoryAttribute]}`]:
            item[categoryAttribute] && itemsModel[item[idAttribute]],
          'lx-colorful-indicator': isColorful(item),
        }"
        :disabled="disabled"
        :aria-disabled="disabled"
        :readOnly="readOnly"
        :tabindex="disabled || readOnly ? '-1' : '0'"
        role="checkbox"
        :aria-checked="itemsModel[item[idAttribute]]"
        :aria-label="indicatorTooltips[item[idAttribute]]"
        data-container="value-picker-item"
        @click="selectMultiple(item[idAttribute])"
        @keydown.space.prevent="selectMultiple(item[idAttribute])"
      >
        <template v-if="variant === 'indicator'">
          <LxIcon
            :value="getIcon(item, iconAttribute)"
            :title="indicatorTooltips[item[idAttribute]]"
            :iconSet="getIconSet(item, iconSetAttribute)"
            class="lx-indicator-icon"
          />
        </template>
      </li>
    </ul>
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
