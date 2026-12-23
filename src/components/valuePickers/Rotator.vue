<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue';
import { generateUUID } from '@/utils/stringUtils';
import { clampText, getDisplayTexts, isDefined } from '@/utils/generalUtils';
import { logError } from '@/utils/devUtils';
import useLx from '@/hooks/useLx';
import LxDropDownMenu from '@/components/DropDownMenu.vue';
import LxButton from '@/components/Button.vue';
import LxIcon from '@/components/Icon.vue';
import LxEmptyValue from '@/components/EmptyValue.vue';
import LxInfoWrapper from '@/components/InfoWrapper.vue';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  modelValue: { type: [Array, String], default: () => [] },
  items: { type: Array, default: () => [] },
  idAttribute: { type: String, default: 'id' },
  nameAttribute: { type: String, default: 'name' },
  descriptionAttribute: { type: String, default: 'description' },
  groupId: { type: String, default: null },
  variant: { type: String, default: 'tile' },
  selectionKind: { type: String, default: 'single' }, // 'single' || 'multiple'
  nullable: { type: Boolean, default: false },
  placeholder: { type: String, default: null },
  hasSearch: { type: Boolean, default: false },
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
  labelId: { type: String, default: null },
  texts: { type: Object, default: () => ({}) },
});

const textsDefault = {
  emptyValue: 'Nav norādīts',
  clearQuery: 'Notīrīt meklēšanu',
  clearChosen: 'Notīrīt visas atlasītās vērtības',
  notSelected: 'Nav izvēlēts',
  searchPlaceholder: 'Ievadiet nosaukuma daļu, lai sameklētu vērtības',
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

const emits = defineEmits(['update:modelValue']);

const notSelectedId = 'notSelected';

const rotatorItemsArray = computed(() => {
  if (!props.nullable) {
    return props.items;
  }
  return [
    {
      [props.idAttribute]: notSelectedId,
      [props.nameAttribute]: displayTexts.value.notSelected,
    },
    ...props.items,
  ];
});

const model = computed({
  get() {
    return props.modelValue;
  },
  set(value) {
    emits('update:modelValue', value);
  },
});

const currentIndex = ref(0);
const itemsModel = ref({});
const highlightedItemId = ref(null);
const dropdownMenuRef = ref(null);
const rotatorFieldRef = ref(null);
const suppressTransition = ref(false);

function focusRotatorField() {
  nextTick(() => {
    rotatorFieldRef.value?.focus();
  });
}

function activate() {
  rotatorItemsArray.value?.forEach((item) => {
    itemsModel.value[item[props.idAttribute]?.toString()] = false;
  });

  if (props.nullable) {
    itemsModel.value[notSelectedId] = !model.value || model.value.length === 0;
  }
  if (Array.isArray(model.value)) {
    model.value?.forEach((id) => {
      if (id) {
        itemsModel.value[id.toString()] = true;
      }
    });
  } else if (model.value) {
    itemsModel.value[model.value.toString()] = true;
  }
}
activate();

function deactivate() {
  if (props.selectionKind === 'single' && !props.nullable) {
    if (rotatorItemsArray.value[0][props.idAttribute] === notSelectedId)
      rotatorItemsArray.value.shift();
  }
}

watch(
  () => props.nullable,
  (newValue) => {
    if (newValue) activate();
    else if (!newValue) deactivate();
  }
);

function recalculateIndex() {
  if (
    (model.value === null && props.nullable) ||
    (Array.isArray(model.value) && model.value.length === 0 && props.nullable)
  ) {
    currentIndex.value = 0;
    return;
  }

  let selectedId;
  if (!props.alwaysAsArray && !Array.isArray(model.value)) {
    selectedId = model.value;
  } else if (model.value && model.value.length > 0) {
    [selectedId] = model.value;
  }

  if (selectedId !== undefined) {
    const selectedIndex = rotatorItemsArray.value?.findIndex(
      (item) => item[props.idAttribute] === selectedId
    );
    currentIndex.value = Math.max(0, selectedIndex);
  }
}

watch(
  () => {
    const { value } = model;
    const length = value?.length;
    return { value, length };
  },
  ({ value, length }) => {
    if (!props.nullable && !value) {
      suppressTransition.value = true;
      model.value = rotatorItemsArray.value[0]?.[props.idAttribute];
      nextTick(() => {
        suppressTransition.value = false;
      });
    }
    activate();
    if (Array.isArray(value) && length === 0) {
      itemsModel.value.notSelected = true;
    }
    recalculateIndex();
  },
  { immediate: true }
);

const selectedItems = computed(() => {
  const ret = [];
  if (!model.value || model.value.length === 0) {
    if (props.nullable) {
      ret.push({
        [props.idAttribute]: notSelectedId,
        [props.nameAttribute]: displayTexts.value.notSelected,
      });
    }
    return ret;
  }

  const temp = Array.isArray(model.value) ? model.value : [model.value];
  temp.forEach((id) => {
    const selectedItem = rotatorItemsArray.value.find((item) => item[props.idAttribute] === id);
    if (selectedItem) {
      ret.push(selectedItem);
    }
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

function selectSingle(id) {
  if (!props.disabled && rotatorItemsArray.value.length > 0) {
    if (id) {
      const selectedIndex = rotatorItemsArray.value?.findIndex(
        (item) => item[props.idAttribute] === id
      );
      currentIndex.value = selectedIndex % rotatorItemsArray.value.length;
    } else {
      currentIndex.value = (currentIndex.value + 1) % rotatorItemsArray.value.length;
    }
    const currentItemId = rotatorItemsArray.value[currentIndex.value][props.idAttribute];
    model.value = [currentItemId];
    highlightedItemId.value = currentItemId;
    if (dropdownMenuRef.value && dropdownMenuRef.value.menuOpen) {
      dropdownMenuRef.value.closeMenu({ source: 'keyboard' });
    }
  }
}

const columnReadOnly = computed(() =>
  selectedItems.value?.map((item) => item[props.nameAttribute])
);

onMounted(() => {
  let selectedId;
  if (Array.isArray(model.value) && model.value.length > 0) {
    [selectedId] = model.value;
  } else {
    selectedId = model.value;
  }

  const initialIndex = rotatorItemsArray.value?.findIndex(
    (item) => item[props.idAttribute] === selectedId
  );
  currentIndex.value = Math.max(0, initialIndex);
});

const keyedItemsArray = computed(() => {
  let items = rotatorItemsArray.value;

  // Nothing to rotate through - avoid the infinite loop below (concatenating an
  // empty array never reaches length 3, which freezes the page).
  if (!items || items.length === 0) {
    return [];
  }

  while (items.length < 3) {
    items = items.concat(rotatorItemsArray.value);
  }

  // Add a unique key to each item (need for normal transition between items)
  return items.map((item) => ({
    ...item,
    key: generateUUID(),
  }));
});

// A short list repeats its items in the queue, so only the current one has the plain item id
const QUEUE_ID_SUFFIXES = ['-previous', '', '-next'];

const queueItems = computed(() => {
  const itemsLength = keyedItemsArray.value.length;

  if (itemsLength === 0) {
    return [];
  }

  const last = (currentIndex.value - 1 + itemsLength) % itemsLength;
  const current = currentIndex.value;
  const next = (currentIndex.value + 1) % itemsLength;

  const elements = [
    keyedItemsArray.value[last],
    keyedItemsArray.value[current],
    keyedItemsArray.value[next],
  ];

  return elements;
});

function getItemId(id) {
  return `${props.id}-item-${id}`;
}

function isActive(item) {
  const id = item[props.idAttribute];

  if (props.selectionKind === 'multiple') {
    if (!Array.isArray(model.value)) {
      return model.value === id;
    }
    return model.value.includes(id);
  }

  return model.value === id;
}

const getIdAttributeString = (item) => {
  const attribute = item[props.idAttribute];

  if (attribute === undefined || attribute === null) {
    logError(
      `LxRotator [${props.id}]: "idAttribute" (${
        props.idAttribute
      }) is not defined for item ${JSON.stringify(item)}`,
      useLx().getGlobals().environment
    );
  }

  return attribute;
};

function onDown() {
  const wasMenuOpen = dropdownMenuRef.value?.menuOpen;

  if (!wasMenuOpen && rotatorItemsArray.value.length > 0) {
    dropdownMenuRef.value.openMenu();
    if (!highlightedItemId.value) {
      highlightedItemId.value = getIdAttributeString(rotatorItemsArray.value[0]);
    }
  } else {
    const currentBaseId =
      highlightedItemId.value || getIdAttributeString(rotatorItemsArray.value[0]);
    const index = rotatorItemsArray.value.findIndex(
      (x) => getIdAttributeString(x) === currentBaseId
    );
    highlightedItemId.value =
      index === -1 || index >= rotatorItemsArray.value.length - 1
        ? getIdAttributeString(rotatorItemsArray.value[0])
        : getIdAttributeString(rotatorItemsArray.value[index + 1]);
  }

  nextTick(() => {
    document.getElementById(`${getItemId(highlightedItemId.value)}-button`)?.focus();
  });
}

function onUp() {
  const wasMenuOpen = dropdownMenuRef.value?.menuOpen;

  if (!wasMenuOpen && rotatorItemsArray.value.length > 0) {
    dropdownMenuRef.value.openMenu();
    if (!highlightedItemId.value) {
      highlightedItemId.value = getIdAttributeString(
        rotatorItemsArray.value[rotatorItemsArray.value.length - 1]
      );
    }
  } else {
    const currentBaseId =
      highlightedItemId.value ||
      getIdAttributeString(rotatorItemsArray.value[rotatorItemsArray.value.length - 1]);
    const index = rotatorItemsArray.value.findIndex(
      (x) => getIdAttributeString(x) === currentBaseId
    );

    highlightedItemId.value =
      index === -1 || index === 0
        ? getIdAttributeString(rotatorItemsArray.value[rotatorItemsArray.value.length - 1])
        : getIdAttributeString(rotatorItemsArray.value[index - 1]);
  }

  nextTick(() => {
    document.getElementById(`${getItemId(highlightedItemId.value)}-button`)?.focus();
  });
}

// TODO: better refactor rotation logic for smarter solution
</script>

<template>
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
    <div
      v-if="rotatorItemsArray"
      :id="id"
      class="lx-value-picker-tags lx-rotator"
      :class="[{ 'lx-invalid': invalid }]"
      v-tooltip="tooltip"
    >
      <LxDropDownMenu
        ref="dropdownMenuRef"
        triggerClick="right"
        :disabled="disabled"
        :tabindex="-1"
      >
        <div
          ref="rotatorFieldRef"
          class="lx-rotator-dropdown-wrapper lx-input-wrapper"
          :class="[{ 'lx-invalid': invalid }, { 'lx-disabled': disabled }]"
          :aria-invalid="invalid"
          :aria-errormessage="showInvalidationMessage ? `${id}-invalidation-message` : null"
          :aria-describedby="describedBy"
          :tabindex="disabled ? -1 : 0"
          :aria-labelledby="labelId"
          :aria-disabled="disabled"
          @click="!disabled && selectSingle(null)"
          @contextmenu.prevent
          @keyup.space.stop="selectSingle(null)"
          @keyup.enter.stop="selectSingle(null)"
          @keyup.down.prevent="onDown"
          @keyup.up.prevent="onUp"
          @keydown.down.prevent
          @keydown.up.prevent
          @keydown.esc.prevent="focusRotatorField"
        >
          <div class="pseudo-input" />

          <TransitionGroup
            name="rotator"
            :css="!suppressTransition"
            tag="ul"
            class="lx-rotator-set lx-input-area"
            :class="[{ 'lx-rotator-set-custom': variant === 'rotator-custom' }]"
            tabindex="-1"
            role="button"
            aria-live="polite"
          >
            <li
              v-for="(item, index) in queueItems"
              :key="item.key"
              :id="`${getItemId(item[idAttribute])}${QUEUE_ID_SUFFIXES[index]}`"
              class="lx-rotator-tag"
            >
              <template v-if="variant === 'rotator'"> {{ item[nameAttribute] }}</template>
              <template v-if="variant === 'rotator-custom'">
                <slot name="customItem" v-bind="item"></slot>
              </template>
            </li>
          </TransitionGroup>

          <div
            v-if="showInfoHelper"
            class="lx-input-helper-wrapper"
            @click.stop
            @contextmenu.stop
            @keyup.space.stop
            @keyup.enter.stop
            @keyup.up.stop
            @keyup.down.stop
            @keydown.space.stop
            @keydown.enter.stop
            @keydown.up.stop
            @keydown.down.stop
          >
            <LxInfoWrapper
              placement="top"
              :disabled="disabled"
              :label="displayTexts.helperTextLabel"
            >
              <LxIcon customClass="lx-helper-icon" value="info" />
              <template #panel>
                <p class="lx-data">{{ helperTextClamped }}</p>
              </template>
            </LxInfoWrapper>
          </div>

          <div class="lx-input-icon-wrapper">
            <LxIcon customClass="lx-modifier-icon thumb" value="rotator" />
          </div>
        </div>

        <template #panel>
          <div
            @keydown.prevent
            @keyup.down.prevent="onDown"
            @keyup.up.prevent="onUp"
            @keydown.tab="skipTab"
          >
            <LxButton
              v-for="item in rotatorItemsArray"
              :id="`${getItemId(item[idAttribute])}-button`"
              :key="item[idAttribute]"
              :label="item[nameAttribute]"
              kind="ghost"
              :active="isActive(item)"
              @click="selectSingle(item[idAttribute])"
            />
          </div>
        </template>
      </LxDropDownMenu>

      <div
        v-if="showInvalidationMessage"
        class="lx-invalidation-message"
        :id="`${id}-invalidation-message`"
        @contextmenu.stop
      >
        {{ invalidationMessageClamped }}
      </div>
      <div class="lx-helper-text" v-if="showInlineHelper" :id="`${id}-helper`" @contextmenu.stop>
        {{ helperTextClamped }}
      </div>
      <div class="lx-invisible" v-else-if="showInfoHelper" :id="`${id}-helper`">
        {{ helperTextClamped }}
      </div>
    </div>
  </template>
</template>
