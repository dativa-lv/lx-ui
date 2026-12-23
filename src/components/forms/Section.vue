<script setup>
import {
  provide,
  inject,
  computed,
  onMounted,
  onBeforeUnmount,
  ref,
  getCurrentInstance,
  watch,
} from 'vue';
import { generateUUID } from '@/utils/stringUtils';
import { flattenNestedActions, resolveActionGroups } from '@/utils/actionDefinitionsUtils';
import LxExpander from '@/components/Expander.vue';
import { lxDevUtils } from '@/utils';
import useLx from '@/hooks/useLx';
import LxButton from '@/components/Button.vue';
import LxActionButton from '@/components/ActionButton.vue';
import LxDropDownMenu from '@/components/DropDownMenu.vue';
import { getDisplayTexts } from '@/utils/generalUtils';
import { registerBuilderInstance } from '@/utils/builderUtils';
import { builderRegistry } from '@/stores';
import { objectClone } from '@/utils/format/object';

/**
 * Represents a section component that can be used inside form.
 *
 * @property {Number} columnCount - The number of columns in the section. Default is 1.
 * @property {String} label - The label of the section. Default is null.
 * @property {String} description - The description of the section. Default is null.
 * @property {String} id - The unique identifier of the section. Default is a generated UUID.
 * @property {String} requiredMode - The required mode of the section. Possible values are 'required', 'required-asterisk', 'optional'. Default is 'optional'.
 *
 * @example
 * <Section
 *   columnCount="2"
 *   label="Personal Information"
 *   description="Please provide your personal details."
 *   id="section1"
 *   requiredMode="required"
 * >
 *   <!-- Section content goes here -->
 * </Section>
 */
const props = defineProps({
  /**
   * The number of columns to display in the section.
   * @default 1
   * @since 0.1.63
   */
  columnCount: {
    type: Number,
    default: 1,
    options: [1, 2, 3, 4, 8],
    group: 'main',
    sequence: 1,
  },
  /**
   * The label of the section.
   * @default null
   * @since 0.1.63
   */
  label: {
    type: String,
    default: null,
    group: 'main',
    sequence: 2,
  },
  /**
   * The description of the section.
   * @default null
   * @since 0.1.63
   */
  description: {
    type: String,
    default: null,
    group: 'main',
    sequence: 3,
  },
  /**
   * The unique identifier of the section.
   * @default generateUUID()
   * @since 0.1.63
   */
  id: {
    type: String,
    default: () => generateUUID(),
  },
  /**
   * The required mode of the section.
   * @default 'optional'
   * @since 0.3.11
   */
  requiredMode: {
    type: String,
    default: 'none',
    options: ['none', 'required', 'required-asterisk', 'optional'],
    group: 'main',
    sequence: 4,
  }, // none || required || required-asterisk || optional
  /**
   * The icon at start of section header.
   * @default null
   * @since 1.6.0-beta.5
   */
  icon: { type: String, default: null, group: 'main', sequence: 5 },
  /**
   * The icon set for icon at start of section header.
   * @default
   * @since 1.6.0-beta.5
   */
  iconSet: {
    type: String,
    default: () => useLx().getGlobals()?.iconSet,
    options: ['cds', 'material', 'phosphor'],
    group: 'main',
    sequence: 6,
  },
  /**
   * The custom css class for expander.
   * @default 'default'
   * @since 1.6.0-beta.5
   */
  customClass: {
    type: String,
    default: '',
    group: 'additional',
    sequence: 3,
  },
  /**
   * The badge for header section.
   * @default
   * @since 1.6.0-beta.5
   */
  badge: { type: String, default: '', group: 'main', sequence: 7 },
  /**
   * The badge icon for header section.
   * @default
   * @since 1.9.0-beta.8
   */
  badgeIcon: { type: String, default: null, group: 'main', sequence: 9 },
  /**
   * The badge type for header section.
   * @default
   * @since 1.9.0-beta.8
   */
  badgeType: {
    type: String,
    default: 'default',
    options: ['default', 'info', 'success', 'warning', 'error'],
    group: 'main',
    sequence: 10,
  }, // default, info, success, warning, error
  /**
   * The badge title for header section if badge is provided.
   * @default
   * @since 1.9.0-beta.8
   */
  badgeTitle: {
    type: String,
    default: null,
    validator: (v, p) => {
      // If badge or badgeIcon is non-empty, badgeTitle must be non-empty
      if ((p.badge || p.badgeIcon) && !v) {
        lxDevUtils.logWarn(
          `LxSection [${p.id}]: "badgeTitle" is required when "badge" or "badgeIcon" is provided`,
          useLx().getGlobals()?.environment
        );
        return false;
      }
      return true;
    },
    group: 'main',
    sequence: 11,
  },
  /**
   * Defines the action definitions for the section.
   *
   * @default []
   * @since 1.7.0-beta.8
   */
  actionDefinitions: {
    type: Array,
    default: () => [],
    group: 'additional',
    sequence: 1,
  },
  actionGroupDefinitions: { type: Array, default: null, group: 'additional', sequence: 2 },
  /**
   * The orientation of the sections rows
   * @default null
   * @since 1.7.0-beta.13
   */
  orientation: {
    type: String,
    default: null,
    options: [null, 'vertical', 'horizontal'],
    group: 'main',
    sequence: 8,
  }, // vertical || horizontal
  /**
   * The rendering mode for expander.
   * @since 1.9.0
   */
  expanderRenderMode: {
    type: String,
    default: 'default',
    options: ['default', 'dynamic'],
    group: 'additional',
    sequence: 5,
  }, // 'default' or 'dynamic'
  /**
   * The object containing text translations for the section.
   * @since 1.2.3
   */
  texts: {
    type: Object,
    default: () => ({}),
    group: 'additional',
    sequence: 4,
  },

  builderOptions: {
    type: Object,
    default: () => ({
      schemaPath: null,
      componentStack: null,
      useRegistry: false,
    }),
  },
});

const textsDefault = {
  required: '(obligāts)',
  optional: '(neobligāts)',
  overflowMenu: 'Atvērt papildu iespējas',
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxSection'));

const emits = defineEmits(['actionClick']);

function handleActionClick(actionId) {
  emits('actionClick', actionId);
}

const formMode = inject('formMode', ref('none'));
const sectionIndexType = inject('formIndexType', 'default');
const formIndex = inject('formIndex', null);
const requiredTexts = inject('requiredTexts', ref(textsDefault));
const formOrientation = inject('formOrientation', ref(null));

const sectionPrefix = inject('sectionPrefix');

const sectionUUID = computed(() => `${sectionPrefix}-${props.id}`);

const sectionActions = inject('sectionActions', null);

const actionDefinitionsResolved = computed(
  () =>
    flattenNestedActions(
      resolveActionGroups(props.actionDefinitions, props.actionGroupDefinitions)
    ) || []
);

watch(
  actionDefinitionsResolved,
  (newVal, oldVal) => {
    if (newVal === oldVal) return;
    if (sectionActions && props.id) {
      const clonedActions = objectClone(newVal ?? []);
      const actionGroups = objectClone(props.actionGroupDefinitions ?? []);
      const current = sectionActions.value?.[props.id];

      if (
        JSON.stringify([current?.actions ?? [], current?.actionGroups ?? []]) ===
        JSON.stringify([clonedActions, actionGroups])
      ) {
        return;
      }

      sectionActions.value = {
        ...sectionActions.value,
        [props.id]: {
          actions: clonedActions,
          actionGroups,
          onActionClick: handleActionClick,
        },
      };
    }
  },
  { immediate: true }
);

const exactIndex = computed(() => {
  if (formIndex) return formIndex.value?.find((obj) => obj.id === sectionUUID.value);
  return [];
});

const expandedValue = computed({
  get() {
    if (formIndex)
      return formIndex.value?.find((obj) => obj.id === sectionUUID.value)?.expanded ?? false;
    return false;
  },
  set(value) {
    formIndex.value = formIndex.value?.map((obj) => {
      if (obj.id === sectionUUID.value) {
        return { ...obj, expanded: value };
      }
      return obj;
    });
  },
});

const requiredModeValue = computed(() => {
  if (props.requiredMode !== 'none') {
    return props.requiredMode;
  }
  return formMode.value;
});

const rowRequiredTexts = computed(() => {
  const res = {
    required: requiredTexts.value.required,
    optional: requiredTexts.value.optional,
    overflowMenu: requiredTexts.value.overflowMenu,
  };
  if (displayTexts.value.required !== '(obligāts)' && displayTexts.value.required) {
    res.required = displayTexts.value.required;
  }
  if (displayTexts.value.optional !== '(neobligāts)' && displayTexts.value.optional) {
    res.optional = displayTexts.value.optional;
  }
  return res;
});

const sectionOrientation = computed(() => {
  if (props.orientation) {
    return props.orientation;
  }
  return formOrientation.value;
});

const globalEnvironment = useLx().getGlobals()?.environment;

function checkElements() {
  const elemList = document.querySelectorAll(
    `.lx-form-section#${sectionUUID.value}>:not(.lx-row, .lx-placeholder)`
  );
  if (elemList?.length > 1 || (elemList?.length === 1 && elemList[0].tagName !== 'HEADER')) {
    lxDevUtils.log(
      `LxSection [${sectionUUID.value}]: Contains elements that are not LxRow or LxPlaceholder`,
      globalEnvironment,
      'warn'
    );
  }
}

const columnCountComputed = computed(() => {
  let res = props.columnCount;
  if (sectionOrientation.value === 'horizontal' && props.columnCount > 2) {
    lxDevUtils.log(
      `LxSection [${sectionUUID.value}]: Horizontal orientation should have less than 3 columns`,
      globalEnvironment,
      'warn'
    );
    res = 2;
  }
  return res;
});

const ariaRole = computed(() =>
  props.label &&
  !props.id.endsWith('default') &&
  sectionIndexType !== 'tabs' &&
  sectionIndexType !== 'wizard'
    ? 'region'
    : 'group'
);

onMounted(() => {
  checkElements();
});

const columnCountResolved = computed(() => props.columnCount);

provide('sectionMode', requiredModeValue);
provide('rowRequiredTexts', rowRequiredTexts);
provide('sectionColumnCount', columnCountResolved);
provide('sectionOrientation', sectionOrientation);

const instance = getCurrentInstance();

function registerCurrentInstance() {
  const updatedInstance = instance;
  // Adds default texts to ensure they are available in the builder instance
  updatedInstance.type.props.texts.options = textsDefault;
  registerBuilderInstance({
    name: 'LxSection',
    instance: updatedInstance,
    props,
    builderName: props.builderOptions?.schemaPath,
    componentStack: props.builderOptions?.componentStack?.concat([
      { id: props?.id, name: 'LxSection' },
    ]),
    id: sectionUUID.value,
  });
}

function unregisterCurrentInstance() {
  builderRegistry.unregister(sectionUUID.value);
}

watch(
  () => props.builderOptions?.useRegistry,
  (newValue) => {
    if (newValue) {
      registerCurrentInstance();
    } else {
      unregisterCurrentInstance();
    }
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  unregisterCurrentInstance();
});
</script>
<template>
  <LxExpander
    v-if="sectionIndexType === 'expanders' && !id.endsWith('default')"
    :label="label"
    v-model="expandedValue"
    :invalid="exactIndex?.invalid"
    :invalidationMessage="exactIndex?.invalidationMessage"
    :icon="icon"
    :iconSet="iconSet"
    :badge="badge"
    :badge-icon="badgeIcon"
    :badge-type="badgeType"
    :badge-title="badgeTitle"
    :customClass="customClass"
    :render-mode="expanderRenderMode"
    :id="`${sectionUUID}-expander`"
    :actionDefinitions="actionDefinitionsResolved"
    :actionGroupDefinitions="actionGroupDefinitions"
    @actionClick="(id) => handleActionClick(id)"
    @update:modelValue="
      (val) => {
        expandedValue = val;
      }
    "
  >
    <section
      :id="sectionUUID"
      :data-id="sectionUUID"
      data-component="lx-section"
      class="lx-form-section"
      :class="[
        { 'lx-form-section-1': columnCountComputed === 1 },
        { 'lx-form-section-2': columnCountComputed === 2 },
        { 'lx-form-section-3': columnCountComputed === 3 },
        { 'lx-form-section-4': columnCountComputed === 4 },
        { 'lx-form-section-8': columnCountComputed === 8 },
      ]"
      :role="ariaRole"
      :aria-describedby="description ? `${sectionUUID}-desc` : null"
    >
      <header v-if="description">
        <div :id="`${sectionUUID}-desc`" class="lx-description">
          {{ description }}
        </div>
      </header>
      <slot />
    </section>
  </LxExpander>

  <section
    v-else
    :id="sectionUUID"
    class="lx-form-section"
    :class="[
      { 'lx-form-section-1': columnCountComputed === 1 },
      { 'lx-form-section-2': columnCountComputed === 2 },
      { 'lx-form-section-3': columnCountComputed === 3 },
      { 'lx-form-section-4': columnCountComputed === 4 },
      { 'lx-form-section-8': columnCountComputed === 8 },
    ]"
    :role="ariaRole"
    :aria-labelledby="label ? `${sectionUUID}-label` : null"
    :aria-describedby="description ? `${sectionUUID}-desc` : null"
    :data-id="sectionUUID"
    data-component="lx-section"
  >
    <header v-if="label || description || actionDefinitionsResolved?.length > 0">
      <div>
        <!-- eslint-disable-next-line vuejs-accessibility/role-has-required-aria-props -->
        <div
          :id="`${sectionUUID}-label`"
          v-if="label"
          class="heading-3"
          role="heading"
          aria-level="3"
        >
          {{ label }}
        </div>
        <div :id="`${sectionUUID}-desc`" v-if="description" class="lx-description">
          {{ description }}
        </div>
      </div>
      <div v-if="actionDefinitionsResolved?.length > 0" class="lx-section-action">
        <LxActionButton
          v-if="actionDefinitionsResolved?.length === 1"
          :action="actionDefinitionsResolved?.[0]"
          :id="`${sectionUUID}-action-${actionDefinitionsResolved?.[0]?.id}`"
          variant="icon-only"
          kind="ghost"
          @click="handleActionClick(actionDefinitionsResolved?.[0]?.id)"
        />
        <LxDropDownMenu
          v-else
          :id="`${sectionUUID}-actions-menu`"
          :actionDefinitions="actionDefinitionsResolved"
          :actionGroupDefinitions="actionGroupDefinitions"
          @actionClick="(id) => handleActionClick(id)"
        >
          <LxButton
            :id="`${sectionUUID}-overflow-button`"
            icon="overflow-menu"
            kind="ghost"
            :label="rowRequiredTexts.overflowMenu"
            variant="icon-only"
            tabindex="-1"
          />
        </LxDropDownMenu>
      </div>
    </header>
    <slot />
  </section>
</template>
