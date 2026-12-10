<script setup>
import { computed, inject, ref, provide, useSlots, onBeforeUpdate } from 'vue';
import { generateUUID } from '@/utils/stringUtils';
import { flattenNestedActions, resolveActionGroups } from '@/utils/actionDefinitionsUtils';
import LxInfoWrapper from '@/components/InfoWrapper.vue';
import LxIcon from '@/components/Icon.vue';
import LxButton from '@/components/Button.vue';
import LxActionButton from '@/components/ActionButton.vue';
import LxToggle from '@/components/Toggle.vue';
import LxDropDownMenu from '@/components/DropDownMenu.vue';
import { lxDevUtils } from '@/utils';
import useLx from '@/hooks/useLx';
import { useBuilderRegistration } from '@/utils/builderUtils';

/**
 * Represents a row component used in forms.
 *
 * @property {String} id - The unique identifier for the row. If not provided, a UUID will be generated.
 * @property {String} label - The label for the row.
 * @property {String} description - The description for the row.
 * @property {Boolean} hideLabel - Determines whether to hide the label.
 * @property {Number|String} columnSpan - The number of columns the row should take up.
 * @property {Number|String} rowSpan - The number of rows the row should take up.
 * @property {String} orientation - The orientation of the row. Can be 'vertical' or 'horizontal'.
 * @property {Boolean} required - Determines whether the row is required.
 * @property {String} inputId - The ID of the input element associated with the row.
 *
 * @example
 * <Row
 *   id="my-row"
 *   label="Name"
 *   description="Enter your name"
 *   hideLabel="false"
 *   columnSpan="2"
 *   rowSpan="1"
 *   orientation="horizontal"
 *   required="true"
 *   inputId="name-input"
 * >
 *   <input type="text" id="name-input" />
 * </Row>
 */
const props = defineProps({
  /**
   * The unique identifier for the row.
   *
   * @default generateUUID()
   * @since 0.1.63
   */
  id: {
    type: String,
    default: () => generateUUID(),
  },
  /**
   * The label for the row.
   *
   * @default ''
   * @since 0.1.63
   */
  label: {
    type: String,
    default: '',
    group: 'main',
    sequence: 1,
  },
  /**
   * Description of the component.
   *
   * @default ''
   * @since 0.1.63
   */
  description: {
    type: String,
    default: '',
  },
  /**
   * Determines whether the label should be hidden.
   * @default false
   * @since 0.1.63
   */
  hideLabel: {
    type: Boolean,
    default: false,
    group: 'additional',
    sequence: 2,
  },
  /**
   * The number of columns the row should take up.
   * @default 1
   * @since 0.1.63
   */
  columnSpan: {
    type: [Number, String],
    default: 1,
    options: [1, 2, 3, 4, 8],
    group: 'main',
    sequence: 2,
  },
  /**
   * The number of rows that the component should take up.
   * @default 1
   * @since 0.1.63
   */
  rowSpan: {
    type: [Number, String],
    default: 1,
    options: [1, 2, 3, 4, 8],
    group: 'main',
    sequence: 3,
  },
  /**
   * The orientation of the row.
   * @default null
   * @since 0.1.63
   */
  orientation: {
    type: String,
    default: null,
    options: [null, 'vertical', 'horizontal'],
    group: 'main',
    sequence: 4,
  },
  /**
   * Determines whether the row is required.
   * @default null
   * @since 0.3.11
   */
  required: { type: Boolean, default: null },
  /**
   * The unique identifier for the input element.
   * @default null
   * @since 0.4.0
   */
  inputId: { type: String, default: null, group: 'additional', sequence: 3 },
  /**
   * The action definitions for the row.
   * @default []
   * @since 1.5.0
   */
  actionDefinitions: { type: Array, default: () => [], group: 'main', sequence: 5 },
  actionGroupDefinitions: { type: Array, default: null, group: 'main', sequence: 6 },
  builderOptions: {
    type: Object,
    default: () => ({
      schemaPath: null,
      componentStack: null,
      useRegistry: false,
    }),
  },
});

const emits = defineEmits(['actionClick']);

const slots = useSlots();

const tooltip = computed(() => {
  if (props.description) {
    return `${props.label}\n${props.description}`;
  }
  return props.label;
});

const sectionRequiredMode = inject('sectionMode', ref('none'));
const formRequiredMode = inject('formMode', ref('none'));
const requiredTexts = inject(
  'rowRequiredTexts',
  ref({
    required: '(obligāts)',
    optional: '(neobligāts)',
    overflowMenu: 'Atvērt papildu iespējas',
  })
);
const sectionColumnCount = inject('sectionColumnCount', ref(1));
const formOrientation = inject('formOrientation', ref(null));
const sectionOrientation = inject('sectionOrientation', ref(null));

// Finds the required mode of the section the row is placed in
const rowRequiredMode = computed(() => {
  if (sectionRequiredMode.value === 'none' || !sectionRequiredMode.value)
    return formRequiredMode.value;
  return sectionRequiredMode.value;
});

const rowOrientation = computed(() => {
  if (props.orientation) return props.orientation;
  if (sectionOrientation.value) return sectionOrientation.value;
  return formOrientation.value;
});

function handleActionClick(id, actionId, value = undefined) {
  emits('actionClick', id, actionId, value);
}

const validatedColumnSpan = computed(() => {
  let res = Number(props.columnSpan);
  if (sectionColumnCount.value && Number(props.columnSpan) > sectionColumnCount.value) {
    lxDevUtils.log(
      `LxRow [${props.id}]: Column span is greater than the section column count`,
      useLx().getGlobals()?.environment,
      'warn'
    );
    res = sectionColumnCount.value;
  }
  return res;
});

const actionDefinitionsResolved = computed(
  () =>
    flattenNestedActions(
      resolveActionGroups(props.actionDefinitions, props.actionGroupDefinitions)
    ) || []
);

const actionDefinitionsDefaults = computed(() => {
  if (!actionDefinitionsResolved.value.length) return [];
  return actionDefinitionsResolved.value.map((action) => ({
    // @ts-ignore
    ...action,
    value: action?.value || false,
  }));
});

const hasInfoSlot = ref(!!slots.info);
onBeforeUpdate(() => {
  hasInfoSlot.value = !!slots.info;
});

const showHeaderWithInfo = computed(
  () => hasInfoSlot.value && (rowOrientation.value === 'horizontal' || !props.hideLabel)
);

const showHeaderWithoutInfo = computed(
  () => !hasInfoSlot.value && (rowOrientation.value === 'horizontal' || !props.hideLabel)
);

const idComputed = computed(() => props.id);
provide('rowId', idComputed);

const rowRequired = computed(() => (props.required ? true : null));
provide('rowRequired', rowRequired);

useBuilderRegistration('LxRow', props, { addToStack: false });
</script>
<template>
  <div
    class="lx-row"
    :id="`${id}-wrapper`"
    :data-id="id"
    data-component="lx-row"
    :class="[
      { 'lx-row-column-2': validatedColumnSpan === 2 },
      { 'lx-row-column-3': validatedColumnSpan === 3 },
      { 'lx-row-column-4': validatedColumnSpan === 4 },
      { 'lx-row-column-6': validatedColumnSpan === 6 },
      { 'lx-row-column-8': validatedColumnSpan === 8 },
      { 'lx-row-row-2': Number(rowSpan) === 2 },
      { 'lx-row-row-3': Number(rowSpan) === 3 },
      { 'lx-row-row-4': Number(rowSpan) === 4 },
      { 'lx-row-row-6': Number(rowSpan) === 6 },
      { 'lx-row-row-8': Number(rowSpan) === 8 },
      { 'lx-row-horizontal': rowOrientation === 'horizontal' },
    ]"
  >
    <div v-if="showHeaderWithoutInfo" class="lx-row-header">
      <label v-tooltip="!$slots.info ? tooltip : ''" :for="inputId" v-if="!hideLabel" :id="id">
        {{ label ? label : '&nbsp;' }}
        <span class="lx-required" v-if="rowRequiredMode === 'required' && required && !hideLabel">
          {{ requiredTexts.required }}
        </span>
        <span
          class="lx-required-asterisk"
          v-if="rowRequiredMode === 'required-asterisk' && required && !hideLabel"
        >
          *
        </span>
        <span
          class="lx-optional"
          v-if="rowRequiredMode === 'optional' && required === false && !hideLabel"
        >
          {{ requiredTexts.optional }}
        </span>
      </label>

      <div v-if="!hideLabel" class="lx-row-action">
        <template v-if="actionDefinitionsResolved?.length === 1">
          <LxToggle
            v-if="actionDefinitionsResolved?.[0]?.kind === 'toggle'"
            :id="`${id}-action-${actionDefinitionsResolved?.[0]?.id}`"
            size="s"
            :modelValue="actionDefinitionsResolved?.[0]?.value || false"
            :tooltip="actionDefinitionsResolved?.[0].name"
            :disabled="actionDefinitionsResolved?.[0]?.disabled"
            @update:modelValue="
              (newValue) => {
                handleActionClick(id, actionDefinitionsResolved?.[0].id, newValue);
              }
            "
          />
          <LxActionButton
            v-else
            :action="actionDefinitionsResolved?.[0]"
            :id="`${id}-action-${actionDefinitionsResolved?.[0]?.id}`"
            kind="ghost"
            variant="icon-only"
            :icon="actionDefinitionsResolved?.[0]?.icon || 'default'"
            @click="handleActionClick(id, actionDefinitionsResolved?.[0].id)"
          />
        </template>

        <LxDropDownMenu
          v-else-if="actionDefinitionsResolved?.length > 1"
          :id="`${id}-actions-menu`"
          :actionDefinitions="actionDefinitionsDefaults"
          :actionGroupDefinitions="actionGroupDefinitions"
          @actionClick="(actionId, value) => handleActionClick(id, actionId, value)"
        >
          <LxButton
            :id="`${id}-overflow-button`"
            icon="overflow-menu"
            kind="ghost"
            :label="requiredTexts?.overflowMenu"
            variant="icon-only"
            tabindex="-1"
          />
        </LxDropDownMenu>
      </div>
    </div>

    <div v-if="showHeaderWithInfo" class="lx-row-header">
      <LxInfoWrapper class="lx-info-slot-wrapper" placement="right" v-if="!hideLabel">
        <label v-tooltip="!$slots.info ? tooltip : ''" :for="inputId" :id="id">
          {{ label ? label : '&nbsp;' }}
          <span class="lx-required" v-if="rowRequiredMode === 'required' && required && !hideLabel">
            {{ requiredTexts.required }}
          </span>
          <span
            class="lx-required-asterisk"
            v-if="rowRequiredMode === 'required-asterisk' && required && !hideLabel"
          >
            *
          </span>
          <span
            class="lx-optional"
            v-if="rowRequiredMode === 'optional' && required === false && !hideLabel"
          >
            {{ requiredTexts.optional }}
          </span>
          <LxIcon value="info" v-if="$slots.info" />
        </label>
        <template #panel>
          <slot name="info" />
        </template>
      </LxInfoWrapper>

      <div v-if="!hideLabel" class="lx-row-action">
        <template v-if="actionDefinitionsResolved?.length === 1">
          <LxToggle
            v-if="actionDefinitionsResolved?.[0]?.kind === 'toggle'"
            :id="`${id}-action-${actionDefinitionsResolved?.[0]?.id}`"
            size="s"
            :modelValue="actionDefinitionsResolved?.[0].value || false"
            :tooltip="actionDefinitionsResolved?.[0].name"
            :disabled="actionDefinitionsResolved?.[0]?.disabled"
            @update:modelValue="
              (newValue) => {
                handleActionClick(id, actionDefinitionsResolved?.[0].id, newValue);
              }
            "
          />
          <LxActionButton
            v-else
            :action="actionDefinitionsResolved?.[0]"
            :id="`${id}-action-${actionDefinitionsResolved?.[0]?.id}`"
            kind="ghost"
            variant="icon-only"
            :icon="actionDefinitionsResolved?.[0]?.icon || 'default'"
            @click="handleActionClick(id, actionDefinitionsResolved?.[0].id)"
          />
        </template>

        <LxDropDownMenu
          v-else-if="actionDefinitionsResolved?.length > 1"
          :id="`${id}-actions-menu`"
          :actionDefinitions="actionDefinitionsDefaults"
          :actionGroupDefinitions="actionGroupDefinitions"
          @actionClick="(actionId, value) => handleActionClick(id, actionId, value)"
        >
          <LxButton
            :id="`${id}-overflow-button`"
            icon="overflow-menu"
            kind="ghost"
            :label="requiredTexts?.overflowMenu"
            variant="icon-only"
            tabindex="-1"
          />
        </LxDropDownMenu>
      </div>
    </div>
    <div
      :class="[
        { 'lx-vertical': !rowOrientation || rowOrientation === 'vertical' },
        { 'lx-horizontal': rowOrientation === 'horizontal' },
        {
          'lx-content-aligned': !showHeaderWithInfo || !showHeaderWithoutInfo,
        },
      ]"
    >
      <slot />
    </div>
  </div>
</template>
