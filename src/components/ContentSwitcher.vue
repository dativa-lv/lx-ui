<script setup>
import { computed, ref, onMounted, inject } from 'vue';
import LxIcon from '@/components/Icon.vue';
import useLx from '@/hooks/useLx';
import usePrintMode from '@/hooks/usePrintMode';
import { useWindowSize } from '@vueuse/core';
import { lxDevUtils, lxStringUtils } from '@/utils';
import LxBadge from '@/components/Badge.vue';
import { useBuilderRegistration } from '@/utils/builderUtils';

const props = defineProps({
  id: { type: String, default: () => lxStringUtils.generateUUID() },
  modelValue: { type: String, default: null },
  items: { type: Array, default: () => [], group: 'main', sequence: 1 },
  idAttribute: { type: String, default: 'id', group: 'additional', sequence: 1 },
  nameAttribute: { type: String, default: 'name', group: 'additional', sequence: 2 },
  readOnly: { type: Boolean, default: false, group: 'mode', sequence: 1 },
  disabled: { type: Boolean, default: false, group: 'mode', sequence: 2 },
  kind: {
    type: String,
    default: 'default',
    options: ['default', 'icon-only', 'combo'],
    group: 'main',
    sequence: 2,
  }, // default, icon-only, combo
  icon: { type: String, default: null, group: 'main', sequence: 4 },
  iconSet: {
    type: String,
    default: () => useLx().getGlobals()?.iconSet,
    group: 'main',
    sequence: 5,
  },
  tooltip: { type: String, default: null, group: 'main', sequence: 3 },
  labelId: { type: String, default: null, group: 'additional', sequence: 3 },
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

const emits = defineEmits(['update:modelValue']);

const globalEnvironment = useLx().getGlobals()?.environment;
const windowSize = useWindowSize();
const isWideScreen = computed(() => windowSize.width.value > 800);
const printMode = usePrintMode();

const model = computed({
  get() {
    return props.modelValue;
  },
  set(value) {
    if (!props.disabled) emits('update:modelValue', value);
  },
});

const highlightedItemId = ref(null);
function getName() {
  const result = props.items?.find((obj) => obj[props.idAttribute] === model.value);
  if (result) {
    return result[props.nameAttribute];
  }
  return null;
}

function selectTab() {
  model.value = highlightedItemId.value;
}

function focusPreviousTab() {
  const index = props.items.findIndex((obj) => obj[props.idAttribute] === highlightedItemId.value);
  if (index > 0) {
    highlightedItemId.value = props.items[index - 1][props.idAttribute];
  } else {
    highlightedItemId.value = props.items[props.items.length - 1][props.idAttribute];
  }
  document.getElementById(`${props.id}-${highlightedItemId.value}`).focus();
}
function focusNextTab() {
  const index = props.items.findIndex((obj) => obj[props.idAttribute] === highlightedItemId.value);
  if (index < props.items.length - 1) {
    highlightedItemId.value = props.items[index + 1][props.idAttribute];
  } else {
    highlightedItemId.value = props.items[0][props.idAttribute];
  }
  document.getElementById(`${props.id}-${highlightedItemId.value}`).focus();
}

const showIconsMode = computed(
  () =>
    props.kind === 'iconOnly' ||
    props.kind === 'icon-only' ||
    props.kind === 'combo' ||
    (props.kind === 'default' && !isWideScreen.value)
);

const rowId = inject('rowId', ref(null));
const labelledBy = computed(() => props.labelId || rowId.value);

onMounted(() => {
  if (model.value) {
    highlightedItemId.value = model.value;
  } else {
    highlightedItemId.value = props.items[0][props.idAttribute];
  }
  if (props.items.length > 4) {
    lxDevUtils.logWarn(
      `LxContentSwitcher [${props.id}]: There are more than 4 items`,
      globalEnvironment
    );
  }
});

function checkIfHighlighted(id) {
  if (highlightedItemId.value === id) {
    return 0;
  }
  return -1;
}

useBuilderRegistration('LxContentSwitcher', props, { skipInnerComponent: true });

const dataState = computed(() =>
  JSON.stringify({
    readOnly: props.readOnly,
  })
);
</script>

<template>
  <!-- The tabs can't be used on paper, and their names are only rendered on wide screens; read-only prints the same -->
  <div
    v-if="printMode"
    :id="id"
    class="lx-content-switcher-wrapper"
    :data-id="id"
    data-component="lx-content-switcher"
  >
    <p v-if="getName()" class="lx-content-switcher-print-name">{{ getName() }}</p>
  </div>
  <div
    v-else-if="readOnly"
    :id="id"
    class="lx-field-wrapper"
    :data-id="id"
    data-component="lx-content-switcher"
    :data-state="dataState"
  >
    <p class="lx-data">{{ getName() }}</p>
  </div>
  <div
    v-else
    :id="id"
    class="lx-content-switcher-wrapper"
    :data-id="id"
    data-component="lx-content-switcher"
  >
    <div
      class="lx-content-switcher"
      :class="[{ 'lx-disabled': disabled }]"
      tabindex="-1"
      role="tablist"
      :style="`grid-template-columns: repeat(${props.items.length}, 1fr)`"
      :aria-labelledby="labelledBy"
    >
      <div
        v-for="(item, index) in items"
        :key="item[props.idAttribute]"
        :id="`${id}-${item[props.idAttribute]}`"
        :disabled="disabled"
        :tabindex="disabled ? '-1' : checkIfHighlighted(item[props.idAttribute])"
        v-tooltip="props.tooltip ? `${props.tooltip}: ${item.name}` : item.name"
        role="tab"
        class="lx-content-switcher-item"
        :class="[{ 'lx-selected': modelValue === item[props.idAttribute] }]"
        :aria-selected="modelValue === item[props.idAttribute]"
        @keydown.enter.prevent="selectTab"
        @keydown.space.prevent="selectTab"
        @keydown.right.prevent="focusNextTab"
        @keydown.left.prevent="focusPreviousTab"
        @click="model = item[props.idAttribute]"
      >
        <!--Fade-in strādā, fade-out vajag noņemt-->
        <Transition :name="`icon-default`">
          <div class="index-icon" v-if="showIconsMode && !item.icon && icon === null">
            {{ index + 1 }}
          </div>
        </Transition>

        <LxIcon
          :value="item.icon || icon"
          :iconSet="item.iconSet ? item.iconSet : iconSet"
          :title="item[props.nameAttribute]"
          v-if="(showIconsMode && item.icon) || (icon && showIconsMode)"
        />
        <div
          class="lx-content-switcher-text"
          v-if="
            (kind === 'default' || kind === 'combo') && isWideScreen && item[props.nameAttribute]
          "
        >
          {{ item[props.nameAttribute] }}
        </div>
        <LxBadge
          :id="`${id}-${item[props.idAttribute]}-badge`"
          :icon="isWideScreen ? item.badgeIcon : null"
          :icon-set="item.badgeIconSet ? item.badgeIconSet : iconSet"
          :value="isWideScreen ? item.badge : ' '"
          :tooltip="isWideScreen ? item.badgeTitle : item.badgeTitle ? item.badgeTitle : item.badge"
          :class="[
            { 'lx-badge-info': item.badgeType === 'info' },
            { 'lx-badge-success': item.badgeType === 'success' },
            { 'lx-badge-warning': item.badgeType === 'warning' },
            { 'lx-badge-error': item.badgeType === 'error' },
          ]"
          v-if="item.badge || item.badgeIcon"
        />
      </div>
    </div>
  </div>
</template>
