<!-- eslint-disable no-param-reassign -->
<script setup>
import { computed, useSlots, ref, watch, onMounted, nextTick, provide, onUnmounted } from 'vue';
import {
  useElementBounding,
  useElementSize,
  useWindowSize,
  useMutationObserver,
} from '@vueuse/core';
import LxButton from '@/components/Button.vue';
import LxActionButton from '@/components/ActionButton.vue';
import LxInfoWrapper from '@/components/InfoWrapper.vue';
import LxDropDownMenu from '@/components/DropDownMenu.vue';
import LxSection from '@/components/forms/Section.vue';
import LxTabControl from '@/components/TabControl.vue';
import LxWizard from '@/components/Wizard.vue';
import LxIcon from '@/components/Icon.vue';
import { generateUUID } from '@/utils/stringUtils';
import { flattenNestedActions, resolveActionGroups } from '@/utils/actionDefinitionsUtils';
import LxSkipLink from '@/components/SkipLink.vue';
import {
  clampText,
  focusNextFocusableElement,
  getDisplayTexts,
  remToPx,
} from '@/utils/generalUtils';
import { useBuilderRegistration } from '@/utils/builderUtils';
import { shadowOpacity } from '@/utils/shadowUtils';

const slots = useSlots();
const emits = defineEmits(['actionClick', 'update:index']);

/**
 * The Form component represents a form with various sections and rows.
 *
 * @property {String} id - The unique identifier for the form. Defaults to a generated UUID.
 * @property {Number} columnCount - The number of columns in the form. Defaults to 1.
 * @property {Boolean} showHeader - Determines whether to show the form header. Defaults to true.
 * @property {Boolean} stickyHeader - Determines whether the form header should be sticky. Defaults to true.
 * @property {Boolean} showFooter - Determines whether to show the form footer. Defaults to true.
 * @property {Boolean} stickyFooter - Determines whether the form footer should be sticky. Defaults to true.
 * @property {Boolean} showPreHeaderInfo - Determines whether to show the preHeader information slot. Defaults to true.
 * @property {Boolean} showPostHeaderInfo - Determines whether to show the postHeader information slot. Defaults to true.
 * @property {Array} index - The array of sections in the form. Defaults to an empty array.
 * @property {String} indexType - The type of index for the form. Can be 'default', 'tabs', 'expanders', 'wizard' or 'none'. Defaults to 'default'.
 * @property {Array} actionDefinitions - The array of buttons for the form. Defaults to an empty array. With indexType 'wizard', actions with id '_lx_prev_step' / '_lx_next_step' override properties (e.g. disabled, busy, name) of the built-in wizard buttons.
 * @property {String} requiredMode - The required mode for the form. Can be 'required', 'required-asterisk', or 'optional'. Defaults to 'optional'.
 * @property {String} kind - The kind of form. Can be 'default', 'compact', or 'stripped'. Defaults to 'default'.
 * @property {Object} texts - The object containing text translations for the form.
 *
 * @fires actionClick - Emitted when a button in the form is clicked.
 * @fires update:index - Emitted when index is updated.
 *
 * @function highlightRow - Highlights a row in the form.
 * @function clearHighlights - Clears all highlights in the form.
 * @function setSelectedIndex - Selects index item (wizard step, tab or section) by id.
 * @function getSelectedIndex - Returns id of the current wizard step or selected tab.
 *
 * @example
 * <Form
 *   id="myForm"
 *   columnCount="2"
 *   showHeader="true"
 *   stickyHeader="true"
 *   showFooter="true"
 *   stickyFooter="true"
 *   showPreHeaderInfo="true"
 *   showPostHeaderInfo="true"
 *   :index="[{ id: 'section1', name: 'Section 1' }, { id: 'section2', name: 'Section 2' }]"
 *   indexType="default"
 *   :actionDefinitions="[{ actionName: 'save', name: 'Save', icon: 'save', kind: 'primary' }]"
 *   requiredMode="optional"
 *   kind="default"
 *   :texts="{ otherActions: 'Other Actions' }"
 *   @actionClick="handleActionClick"
 *   @highlightRow="handleHighlightRow"
 *   @clearHighlights="handleClearHighlights"
 * >
 *   <template #preHeader>
 *     <p>Pre-Header Content</p>
 *   </template>
 *
 *   <template #postHeaderInfo>
 *     <p>Pre-Header Information Content</p>
 *   </template>
 *
 *   <template #header>
 *     <p>Form Header</p>
 *   </template>
 *
 *   <template #postHeader>
 *     <p>Post-Header Content</p>
 *   </template>
 *
 *   <template #postHeaderInfo>
 *     <p>Post-Header Information Content</p>
 *   </template>
 * </Form>
 */

const props = defineProps({
  /**
   * The unique identifier for the form.
   * @default generateUUID()
   * @since 0.1.63
   */
  id: {
    type: String,
    default: () => generateUUID(),
  },
  /**
   * The number of columns to display in the form.
   * @default 1
   * @since 0.1.63
   */
  columnCount: {
    type: Number,
    default: 1,
    options: [1, 2, 3, 4, 8],
  },
  /**
   * Determines whether to show the header of the form.
   * @default true
   * @since 0.1.63
   */
  showHeader: {
    type: Boolean,
    default: true,
    group: 'main',
    sequence: 2,
  },
  /**
   * Determines whether the header should be sticky or not.
   * @default true
   * @since 0.1.63
   */
  stickyHeader: {
    type: Boolean,
    default: true,
    group: 'main',
    sequence: 3,
  },
  /**
   * Determines whether to show the footer of the form.
   * @default true
   * @since 0.1.63
   */
  showFooter: {
    type: Boolean,
    default: true,
    group: 'main',
    sequence: 4,
  },
  /**
   * Determines whether the footer should be sticky or not.
   * @default true
   * @since 0.1.63
   */
  stickyFooter: {
    type: Boolean,
    default: true,
    group: 'main',
    sequence: 5,
  },
  /**
   * Determines whether to show preHeader information slot.
   * @default true
   * @since 0.1.63
   */
  showPreHeaderInfo: {
    type: Boolean,
    default: true,
    group: 'main',
    sequence: 6,
  },
  /**
   * Determines whether to show postHeader information slot.
   * @default true
   * @since 0.1.63
   */
  showPostHeaderInfo: {
    type: Boolean,
    default: true,
    group: 'main',
    sequence: 7,
  },
  /**
   * The array of sections in the form.
   * @default []
   * @since 0.1.63
   */
  index: {
    type: Array,
    default: () => [],
    group: 'main',
    sequence: 10,
  },
  /**
   * The type of index for the form.
   * @default 'default'
   * @since 0.3.0
   */
  indexType: {
    type: String,
    default: 'default', // 'default' or 'tabs' or 'expanders' or 'wizard' or 'none'
    options: ['none', 'default', 'tabs', 'expanders', 'wizard'],
    group: 'main',
    sequence: 11,
  },
  /**
   * An array of buttons for the form.
   * @default []
   * @since 0.1.63
   */
  actionDefinitions: {
    type: Array,
    default: () => [], // { actionName: '', name: '', icon: '', kind: 'primary'/'secondary'/'tertiary'/'additional' }
    group: 'main',
    sequence: 8,
  },
  actionGroupDefinitions: { type: Array, default: null, group: 'main', sequence: 9 },
  /**
   * The required mode for the form.
   * @default 'optional'
   * @since 0.3.11
   */
  requiredMode: {
    type: String,
    default: 'none',
    options: ['none', 'required', 'required-asterisk', 'optional'],
    group: 'main',
    sequence: 12,
  }, // none || required || required-asterisk || optional
  /**
   * Determines spacings between, before, after rows and sections in form.
   * @default 'default'
   * @since 0.3.11
   */
  kind: {
    type: String,
    default: 'default',
    options: ['default', 'compact', 'stripped'],
    group: 'main',
    sequence: 13,
  }, // default || compact || stripped
  /**
   * The orientation of the forms rows
   * @default null
   * @since 1.7.0-beta.13
   */
  orientation: {
    type: String,
    default: null,
    options: ['vertical', 'horizontal'],
    group: 'main',
    sequence: 14,
  }, // vertical || horizontal
  /**
   * Show skip link to skip form
   * @default false
   * @since 1.8.0-beta.10
   */
  hasSkipLink: {
    type: Boolean,
    default: false,
    group: 'additional',
    sequence: 1,
  },
  /**
   * The object containing text translations for the form.
   * @since 0.3.5
   */
  texts: { type: Object, default: () => ({}), group: 'additional', sequence: 2 },
  role: {
    type: String,
    default: 'form',
    options: ['form', 'group'],
    group: 'additional',
    sequence: 3,
  },
  builderOptions: {
    type: Object,
    default: () => ({
      schemaPath: null,
      componentStack: null,
      useRegistry: false,
      defaultSectionSchemaPath: null,
    }),
  },
});

const textsDefault = {
  otherActions: 'Citas darbības',
  required: '(obligāts)',
  optional: '(neobligāts)',
  skipLinkLabel: 'Izlaist formu',
  skipLinkTitle: 'Izlaist formu',
  previous: 'Iepriekšējais',
  next: 'Nākamais',
  overflowMenu: 'Atvērt papildu iespējas',
  additionalActions: 'Papildu darbības',
  tableOfContents: 'Satura rādītājs',
  tabSelected: 'Tika izvēlēta cilne',
  printStepLabel: 'Procesa posms:',
};

// Merge texts prop with defaults
const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxForm'));

const { width } = useWindowSize();
const form = ref();
const formHeader = ref();
const formFooter = ref();
const insideForm = ref(true);

const bounding = useElementBounding(form);
const windowSize = useWindowSize();
const headerSize = useElementSize(formHeader);
const footerSize = useElementSize(formFooter);
const isInsideRegionContainer = ref(false);

const shellLayoutMode = computed(() => {
  const layoutElement = document.querySelector('.lx-layout');
  if (!layoutElement) {
    return 'default';
  }

  const siblingElements = Array.from(layoutElement.parentElement.children);
  const hasPublicClass = siblingElements.some((sibling) =>
    sibling.classList.contains('lx-layout-public')
  );

  return hasPublicClass ? 'public' : 'default';
});

const layoutElement = document.querySelector('.lx-layout');

const headerElement = layoutElement?.querySelector(':scope > header');

function publicShellOffset(el) {
  const navPx = remToPx(
    Number.parseFloat(getComputedStyle(el).getPropertyValue('--nav-row-size').trim())
  );
  const rowPx = remToPx(
    Number.parseFloat(getComputedStyle(el).getPropertyValue('--row-size').trim())
  );

  const publicNavElement = layoutElement?.querySelector(':scope > nav');
  const isNavVisible = publicNavElement
    ? getComputedStyle(publicNavElement).display !== 'none'
    : false;

  if (!isNavVisible) {
    return navPx;
  }

  if (globalThis.innerHeight > remToPx(40)) {
    return globalThis.innerWidth > 900 ? navPx + rowPx : rowPx;
  }
  return globalThis.innerWidth > 900 ? rowPx : 0;
}

// Calculates the offset for the form header and footer
function calculateOffset(el, considerRow = true) {
  let offset = 0;

  if (props.showHeader && props.stickyHeader && formHeader.value) {
    offset += formHeader.value.offsetHeight;
  }

  if (considerRow) {
    const navRems = Number.parseFloat(
      getComputedStyle(el).getPropertyValue('--nav-row-size').trim()
    );
    let navPx = remToPx(navRems);

    if (shellLayoutMode.value === 'public') {
      navPx = publicShellOffset(el);
    }

    offset += navPx;
  }

  return offset;
}

// Scrolls to the element with the specified ID
function scrollTo(id) {
  const elementForm = document.getElementById(props.id);
  const element = elementForm?.querySelector(`#${id}`);
  if (!element) return;

  const topPosition = (element?.getBoundingClientRect().top ?? 0) + globalThis.scrollY;
  const offset = calculateOffset(element);

  const targetPosition = topPosition - offset;

  globalThis.scrollTo({
    top: targetPosition,
    behavior: 'smooth',
  });
}

const formHeaderSize = computed(() => {
  const header = formHeader.value;
  const measuredHeight = headerSize.height.value ?? 0;

  if (!header) return measuredHeight;

  const before = getComputedStyle(header, '::before');
  if (before.display === 'none') return measuredHeight;

  return measuredHeight + Number.parseFloat(before.borderBottomWidth || '0');
});

/**
 * Computed property that calculates the CSS properties for the top out of bounds effect.
 * @returns {string} The CSS properties for the top out of bounds effect.
 * @since 1.2.2
 */
const topOutOfBounds = computed(() => {
  if (!form.value || !formHeader.value)
    return '--form-top-shadow-opacity: 0; --form-header-size: var(--row-size);';
  const v = bounding.top ? bounding.top.value - calculateOffset(form.value, false) : 0;
  return `--form-top-shadow-opacity: ${shadowOpacity(-v)}; --form-header-size: ${
    formHeaderSize.value
  }px;`;
});
/**
 * Computes the CSS properties for the bottom shadow and footer size of the form component.
 * @returns {string} The computed CSS properties as a string.
 * @since 1.2.2
 */
const bottomOutOfBounds = computed(() => {
  if (!form.value || !formFooter.value)
    return '--form-bottom-shadow-opacity: 0; --form-footer-size: var(--row-size);';
  const v =
    bounding.bottom && windowSize.height ? bounding.bottom.value - windowSize.height.value : 0;
  return `--form-bottom-shadow-opacity: ${shadowOpacity(v)}; --form-footer-size: ${
    footerSize.height?.value
  }px;`;
});

const indexTypeRef = computed(() => props.indexType);
const modifiedIndexRef = computed({
  get() {
    return props.index?.map((item) => ({
      ...item,
      id: item.id?.startsWith(`${props.id}-`) ? item.id : `${props.id}-${item.id}`,
    }));
  },
  set(value) {
    emits('update:index', value);
  },
});
const textsComp = computed(() => ({
  required: displayTexts.value.required,
  optional: displayTexts.value.optional,
  overflowMenu: displayTexts.value.overflowMenu,
}));
const requiredMode = computed(() => props.requiredMode);
const formOrientation = computed(() => props.orientation);
const sectionActions = ref({});

// eslint-disable-next-line vue/no-setup-props-destructure
provide('requiredTexts', textsComp);
provide('formMode', requiredMode);
provide('formIndexType', indexTypeRef);
provide('formIndex', modifiedIndexRef);
provide('formOrientation', formOrientation);
provide('sectionPrefix', props.id);
provide('insideForm', insideForm);
provide('sectionActions', sectionActions);

const wizardModel = ref(null);
const tabModel = ref(null);

const itemsCopy = ref(props.index);

const currentStepIndex = computed(() => itemsCopy.value.findIndex((item) => item.isCurrentStep));
const currentStepId = computed(() => itemsCopy.value[currentStepIndex.value]?.id || null);

const WIZARD_ACTION_IDS = new Set(['_lx_prev_step', '_lx_next_step']);

const actionDefinitionsFlat = computed(
  () =>
    flattenNestedActions(
      resolveActionGroups(props.actionDefinitions, props.actionGroupDefinitions),
      { inheritKind: true }
    ) || []
);

function getWizardActionOverride(id) {
  return actionDefinitionsFlat.value.find((action) => action?.id === id) || {};
}

const actionDefinitionsWizardSteps = computed(() => {
  const prevOverride = getWizardActionOverride('_lx_prev_step');
  const nextOverride = getWizardActionOverride('_lx_next_step');
  return [
    {
      icon: 'back',
      name: displayTexts.value.previous,
      ...prevOverride,
      id: '_lx_prev_step',
      kind: 'primary',
      disabled: currentStepIndex.value === 0 || !!prevOverride.disabled,
    },
    {
      icon: 'next',
      name: displayTexts.value.next,
      ...nextOverride,
      id: '_lx_next_step',
      kind: 'primary',
      disabled: currentStepIndex.value === itemsCopy.value.length - 1 || !!nextOverride.disabled,
    },
  ];
});

function applyWizardStep(stepId) {
  const selectedIndex = itemsCopy.value.findIndex((item) => item?.id === stepId);
  if (selectedIndex === -1) return;

  itemsCopy.value.forEach((item, index) => {
    // eslint-disable-next-line no-param-reassign
    item.isCurrentStep = index === selectedIndex;
    if (item.state === 'invalid') return;

    // eslint-disable-next-line no-param-reassign
    if (index === selectedIndex) item.state = 'current';
    // eslint-disable-next-line no-param-reassign
    else if (index < selectedIndex) item.state = 'complete';
    // eslint-disable-next-line no-param-reassign
    else item.state = undefined;
  });
}

function nextStep() {
  const target = itemsCopy.value[currentStepIndex.value + 1];
  if (target) applyWizardStep(target.id);
}

function prevStep() {
  const target = itemsCopy.value[currentStepIndex.value - 1];
  if (target) applyWizardStep(target.id);
}

const actionDefinitionsResolved = computed(() => {
  if (indexTypeRef.value !== 'wizard') return actionDefinitionsFlat.value;
  return actionDefinitionsFlat.value.filter((action) => !WIZARD_ACTION_IDS.has(action?.id));
});

const hasNoKind = computed(() =>
  actionDefinitionsResolved.value?.every(
    (action) =>
      action.kind !== 'primary' &&
      action.kind !== 'secondary' &&
      action.kind !== 'tertiary' &&
      action.kind !== 'additional'
  )
);

const primaryButtons = computed(() => {
  if (indexTypeRef.value === 'wizard') {
    return actionDefinitionsWizardSteps.value;
  }

  // If no actions have kind attribute, treat first action as primary
  if (hasNoKind.value && actionDefinitionsResolved.value?.length > 0) {
    return [actionDefinitionsResolved.value[0]];
  }

  const ret = actionDefinitionsResolved.value?.filter((x) => x.kind === 'primary');
  if (ret?.length > 2) {
    return ret.slice(0, 2);
  }
  return ret;
});

const secondaryButtons = computed(() => {
  if (indexTypeRef.value === 'wizard') {
    return actionDefinitionsResolved.value
      ?.map((x) => (x.kind === 'primary' ? { ...x, kind: 'secondary' } : x))
      .filter((x) => x.kind === 'secondary');
  }
  return actionDefinitionsResolved.value?.filter((x) => x.kind === 'secondary');
});

const tertiaryButtons = computed(() =>
  actionDefinitionsResolved.value?.filter((x) => x.kind === 'tertiary')
);

const additionalButtons = computed(() =>
  actionDefinitionsResolved.value?.filter((x) => x.kind === 'additional')
);

function getActionGroupLabel(groupId) {
  const group = props.actionGroupDefinitions?.find((g) => g?.id === groupId);
  return group?.name || group?.label || null;
}

const isIndexInMenu = computed(
  () => props.indexType === 'default' && props.index?.length > 0 && width.value <= 800
);

function getAdditionalGroupLabel(groupName, groupIndex) {
  const label = getActionGroupLabel(groupName);
  if (label) {
    return label;
  }
  return isIndexInMenu.value && groupIndex === 0 ? displayTexts.value.additionalActions : null;
}

const additionalButtonsGrouped = computed(() =>
  additionalButtons.value.reduce((acc, action) => {
    if (action?.groupId) {
      if (!acc[action?.groupId]) {
        acc[action?.groupId] = [];
      }
      acc[action?.groupId].push(action);
    } else {
      if (!acc.lx_group) {
        acc.lx_group = [];
      }
      acc.lx_group.push(action);
    }
    return acc;
  }, {})
);

const hasPreHeaderInfoSlot = computed(
  () => props.showPreHeaderInfo && slots.preHeaderInfo !== undefined
);

const hasPostHeaderInfoSlot = computed(
  () => props.showPostHeaderInfo && slots.postHeaderInfo !== undefined
);
// TODO: computed for all button tooltips

const combinedFooterActions = computed(() => secondaryButtons.value.concat(tertiaryButtons.value));

const allNotPrimaryButtonsDisabled = computed(() =>
  combinedFooterActions.value.every((button) => button.disabled || button.loading || button.busy)
);

const allAdditionalButtonsDisabled = computed(() =>
  additionalButtons.value.every((button) => button.disabled || button.loading || button.busy)
);

const additionalMenuButtonDisabled = computed(
  () =>
    allAdditionalButtonsDisabled.value &&
    !(props.indexType === 'default' && props.index?.length > 0)
);

const visibilities = ref({});

const clickHandler = (actionName) => {
  if (props.indexType === 'wizard') {
    if (actionName === '_lx_next_step') nextStep();
    else if (actionName === '_lx_prev_step') prevStep();
  }
  emits('actionClick', actionName);
};

const selectedSection = computed(() => {
  const ret = [];
  Object.keys(visibilities.value).forEach((key) => {
    if (visibilities.value[key]) {
      ret.push(key);
    }
  });
  return ret;
});

function findIfSectionSelected(id) {
  const res = selectedSection.value?.find((x) => x === id);
  return res !== undefined;
}

const selectedTabValue = computed(() => {
  let res = props.index[0]?.id;
  if (props.indexType === 'wizard' && wizardModel.value) {
    res = wizardModel.value;
  } else if (props.indexType === 'tabs' && tabModel.value) {
    res = tabModel.value;
  }
  return res;
});
// Hides all sections in the form. Necessary for indexType 'tabs' & 'wizard'
function hideAll() {
  const idValue = document.getElementById(props.id);
  let allElements = null;
  if (props.indexType === 'tabs') {
    allElements = idValue.querySelectorAll(`.lx-tab-body > div.lx-main > .lx-form-section`);
  } else if (props.indexType === 'wizard') {
    allElements = idValue.querySelectorAll(`.lx-wizard-body > div.lx-main > .lx-form-section`);
  }
  allElements?.forEach((element) => {
    // eslint-disable-next-line no-param-reassign
    element.style.display = 'none';
  });

  const selectedForm = document.getElementById(props.id);

  const selectedElement = selectedForm?.querySelector(`#${props.id}-${selectedTabValue.value}`);
  if (selectedElement) {
    selectedElement.style.display = 'grid';
  }
}

const notPrimaryButtonCount = computed(() => {
  const secondary = secondaryButtons.value?.length ? secondaryButtons.value?.length : 0;
  const tertiary = tertiaryButtons.value?.length ? tertiaryButtons.value?.length : 0;
  return secondary + tertiary;
});

/**
 * Highlights a row in the form.
 * @param {string} rowId - The ID of the row element to highlight.
 * @param {string} kind - The kind of highlight to apply (default is 'default').
 * @param {number} duration - The duration of the highlight animation in milliseconds (default is 500).
 * @since 1.1.0
 */
function highlightRow(rowId, kind = 'default', duration = 500) {
  const element = document.getElementById(rowId);
  if (kind === 'default') {
    element.classList.add('lx-highlight');
    setTimeout(() => {
      element.classList.remove('lx-highlight');
    }, duration);
  }
}

/**
 * Removes  the lx-highlight class from all rows in the form.
 * @since 1.1.0
 */
function clearHighlights() {
  const element = document.getElementsByClassName('lx-highlight');
  while (element[0]) {
    element[0].classList.remove('lx-highlight');
  }
}

const indexHasIcons = computed(() =>
  props.index.some((obj) => Object.prototype.hasOwnProperty.call(obj, 'icon'))
);

function setInitialWizardStates(currentStep) {
  let currentItem = currentStep;

  // If there's no current step, set the first item as the current one & give it 'current' state...
  // ('invalid' state is never overriden)
  if (!currentItem && itemsCopy.value[0]) {
    const [firstItem] = itemsCopy.value;
    firstItem.isCurrentStep = true;
    currentItem = firstItem;
    if (firstItem.state !== 'invalid') {
      firstItem.state = 'current';
    }
  }
  // ...otherwise give current step 'current' state
  else if (currentItem && currentItem.state !== 'invalid') {
    currentItem.state = 'current';
  }

  for (let i = 0; i < itemsCopy.value.length; i += 1) {
    // All valid step states before current step are set to 'complete'
    if (i < itemsCopy.value.indexOf(currentItem) && itemsCopy.value[i].state !== 'invalid') {
      itemsCopy.value[i].state = 'complete';
    } else if (
      (itemsCopy.value[i].state === 'current' && itemsCopy.value[i] !== currentItem) || // If item has 'current' state, but it's not the current step OR...
      (itemsCopy.value[i].state === 'complete' && i > itemsCopy.value.indexOf(currentItem)) // ...if item has state 'complete', but it comes after the current step...
    ) {
      itemsCopy.value[i].state = undefined; // ...reset the item's state
      itemsCopy.value[i].isCurrentStep = undefined;
    }
  }
}

function focusFirstFocusableElementAfter() {
  if (form.value) {
    focusNextFocusableElement(form.value);
  }
}

function isElementVisible(el) {
  if (!el) return false;
  const formHeaderHeight = props.showHeader && props.stickyHeader && formHeader.value ? 0 : -30;
  const bottomMargin =
    props.showFooter && props.stickyFooter && formFooter.value ? formFooter.value.offsetHeight : 0;

  const headerHeight = headerElement ? headerElement.offsetHeight : 0;

  let extraMargin = 5;

  let topMargin = 0;

  if (shellLayoutMode.value === 'public') {
    extraMargin += publicShellOffset(el);
    topMargin = formHeaderHeight + extraMargin;
  } else {
    topMargin = formHeaderHeight + headerHeight + extraMargin;
  }

  const rect = el?.getBoundingClientRect();
  const viewportHeight = globalThis.innerHeight || document.documentElement.clientHeight;
  const isVisible = rect.top <= viewportHeight - bottomMargin && rect.bottom >= topMargin;
  return isVisible;
}

watch(
  () => props.index,
  (value) => {
    nextTick(() => {
      const elementForm = document.getElementById(props.id);
      props.index?.forEach((o) => {
        const sectionId = `${props.id}-${o.id}`;
        const el = elementForm?.querySelector(`#${sectionId}`);
        visibilities.value[sectionId] = isElementVisible(el);
      });
    });
    const previousStepId = currentStepId.value;
    itemsCopy.value = value;
    if (props.indexType === 'wizard') {
      const markedStep = itemsCopy.value?.find((item) => item?.isCurrentStep)?.id;
      applyWizardStep(markedStep || previousStepId || itemsCopy.value[0]?.id);
    }
  }
);

watch(
  () => currentStepId.value,
  (value) => {
    wizardModel.value = value;
  },
  { immediate: true }
);

watch(
  () => selectedTabValue.value,
  () => {
    if (props.indexType === 'tabs' || props.indexType === 'wizard') {
      nextTick(() => {
        hideAll();
      });
    }
  }
);

watch(
  () => props.indexType,
  (newValue) => {
    if (newValue === 'default' || newValue === 'expanders') {
      const allElements = document
        .getElementById(props.id)
        .getElementsByClassName('lx-form-section');
      Array.from(allElements).forEach((element) => {
        element.style.display = 'grid';
      });
      nextTick(() => {
        const elementForm = document.getElementById(props.id);
        props.index?.forEach((o) => {
          const sectionId = `${props.id}-${o.id}`;
          const el = elementForm?.querySelector(`#${sectionId}`);
          visibilities.value[sectionId] = isElementVisible(el);
        });
      });
    } else {
      nextTick(() => {
        hideAll();
      });
    }
  }
);

function getSelectedIndex() {
  if (props.indexType === 'wizard') return currentStepId.value;
  if (props.indexType === 'tabs') return selectedTabValue.value ?? null;
  return null;
}

/**
 * Sets the selected index for the forms based on the provided index ID.
 * @param {string} indexId - The identifier(id) of the index to select.
 */
function setSelectedIndex(indexId) {
  const indexExists = props.index.some((o) => o?.id === indexId);
  if (!indexExists) return;

  if (props.indexType === 'tabs') {
    tabModel.value = indexId;
    hideAll();
  } else if (props.indexType === 'wizard') {
    wizardModel.value = indexId;
    applyWizardStep(indexId);
    hideAll();
  } else if (props.indexType === 'default') {
    scrollTo(`${props.id}-${indexId}`);
  }
}

const isHeaderScrolled = computed(() => {
  if (!form.value) return false;
  const v = bounding.top ? bounding.top.value - calculateOffset(form.value, false) : 0;
  return v < 0;
});

const isFooterScrolled = computed(() => {
  if (!form.value) return false;
  const v =
    bounding.bottom && windowSize.height ? bounding.bottom.value - windowSize.height.value : 0;
  return v > 0;
});

watch(width, () => {
  nextTick(() => {
    const elementForm = document.getElementById(props.id);
    props.index?.forEach((o) => {
      const sectionId = `${props.id}-${o.id}`;
      const el = elementForm?.querySelector(`#${sectionId}`);
      visibilities.value[sectionId] = isElementVisible(el);
    });
  });
});

const indexDefault = ref(null);

const { height } = useElementSize(indexDefault);

watch(height, () => {
  const heightElementForm = document?.getElementById(props.id);
  props.index?.forEach((o) => {
    const sectionId = `${props.id}-${o.id}`;
    const el = heightElementForm?.querySelector(`#${sectionId}`);
    visibilities.value[sectionId] = isElementVisible(el);
  });
});

useMutationObserver(
  document.body,
  () => {
    isInsideRegionContainer.value = !!form.value?.parentElement?.closest(
      '#modals, .lx-data-block-wrapper, .lx-region, .lx-form-grid, .lx-card, .lx-appendable-list'
    );
  },
  { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }
);

onMounted(() => {
  const elementForm = document.getElementById(props.id);

  const updateVisibility = () => {
    props.index?.forEach((o) => {
      const sectionId = `${props.id}-${o.id}`;
      const el = elementForm?.querySelector(`#${sectionId}`);
      visibilities.value[sectionId] = isElementVisible(el);
    });
  };

  // Initial visibility check, useElementVisibility with rootMargin doesn't work well without normal root element (and viewPort)
  nextTick(() => {
    updateVisibility();
  });
  globalThis.addEventListener('scroll', updateVisibility);
  onUnmounted(() => {
    globalThis.removeEventListener('scroll', updateVisibility);
  });

  const currentStep = itemsCopy.value.find((item) => item.isCurrentStep === true);
  setInitialWizardStates(currentStep);

  if (currentStepId.value) {
    wizardModel.value = currentStepId.value;
  }
  if (props.indexType === 'tabs' || props.indexType === 'wizard') hideAll();
});

defineExpose({ highlightRow, clearHighlights, setSelectedIndex, getSelectedIndex });

useBuilderRegistration('LxForm', props, { texts: textsDefault, addToStack: false });
</script>
<template>
  <article
    :id="props.id"
    :data-id="id"
    data-component="lx-form"
    class="lx-form-grid"
    :role="role"
    :class="[
      { 'lx-form-grid-compact': kind === 'compact' },
      { 'lx-form-grid-stripped': kind === 'stripped' },
      { 'lx-region-component': !isInsideRegionContainer },
      { 'lx-header-scrolled': isHeaderScrolled },
      { 'lx-footer-scrolled': isFooterScrolled },
      { 'lx-form-with-tabs-steps': props.indexType === 'tabs' || props.indexType === 'wizard' },
    ]"
    ref="form"
    :aria-labelledby="showHeader && kind !== 'stripped' && slots.header ? `${id}-header` : null"
    :style="`${topOutOfBounds}; ${bottomOutOfBounds}`"
  >
    <LxSkipLink
      :id="`${id}-skip-link`"
      v-if="props.hasSkipLink"
      :label="displayTexts.skipLinkLabel"
      :title="displayTexts.skipLinkTitle"
      :tabindex="0"
      @click="focusFirstFocusableElementAfter"
    />

    <aside
      v-if="props.indexType === 'default' && modifiedIndexRef?.length > 0"
      class="lx-index"
      aria-label="navigation block"
      ref="indexDefault"
    >
      <ul class="lx-index-container">
        <li
          v-for="i in modifiedIndexRef"
          :key="i.id"
          :data-id="i.id"
          ref="indexItems"
          class="lx-index-item-wrapper"
          :class="[{ 'lx-selected': findIfSectionSelected(i.id) }]"
        >
          <div
            class="lx-index-item"
            :class="{ 'lx-invalid': i?.invalid }"
            role="button"
            tabindex="0"
            @keyup.enter="scrollTo(i.id)"
            @keydown.space.prevent="scrollTo(i.id)"
            @click="scrollTo(i.id)"
            v-tooltip="i.invalid ? clampText(i.invalidationMessage) : ''"
          >
            <span class="lx-index-label">{{ i.name }}</span>
            <LxIcon value="invalid" customClass="lx-index-icon" v-if="i?.invalid" />
          </div>
        </li>
      </ul>
    </aside>

    <aside
      v-if="props.indexType === 'default' && modifiedIndexRef?.length > 0"
      class="lx-index lx-index-small"
      aria-label="navigation block"
    >
      <ul class="lx-index-container">
        <li
          v-for="(i, index) in modifiedIndexRef"
          :key="i.id"
          :data-id="i.id"
          ref="indexItems"
          class="lx-index-item-wrapper"
          :class="[{ 'lx-selected': findIfSectionSelected(i.id) }]"
        >
          <div
            class="lx-index-item"
            :class="{ 'lx-invalid': i?.invalid }"
            v-tooltip="i.invalid ? clampText(i.invalidationMessage) : ''"
            role="button"
            tabindex="0"
            @keyup.enter="scrollTo(i.id)"
            @keydown.space.prevent="scrollTo(i.id)"
            @click="scrollTo(i.id)"
          >
            <div class="lx-index-item-number">{{ index + 1 }}</div>
            <span class="lx-index-label lx-index-collapsable-label">{{ i.name }}</span>
            <LxIcon value="invalid" customClass="lx-index-icon" v-if="i?.invalid" />
          </div>
        </li>
      </ul>
    </aside>

    <div class="lx-form-grid-content">
      <header
        ref="formHeader"
        class="lx-form-grid-header"
        :class="[
          { 'lx-form-grid-header-sticky lx-shadow-bottom': stickyHeader },
          { 'lx-simple': slots.preHeader === undefined },
          { 'lx-form-with-aside': props.indexType === 'default' && index?.length > 0 },
        ]"
        v-if="showHeader && kind !== 'stripped'"
      >
        <div class="lx-group pre-header-group" v-if="slots.preHeader">
          <LxInfoWrapper
            v-if="hasPreHeaderInfoSlot"
            :id="`${id}-pre-header-info`"
            placement="bottom-start"
          >
            <div class="lx-toolbar-chip">
              <slot name="preHeader" />
            </div>
            <template #panel>
              <slot name="preHeaderInfo" />
            </template>
          </LxInfoWrapper>

          <div class="lx-toolbar-chip" v-else>
            <slot name="preHeader" />
          </div>
        </div>

        <div class="lx-group lx-primary" v-if="slots.header">
          <div class="lx-toolbar-chip" :id="`${id}-header`" role="heading" aria-level="2">
            <slot name="header" />
          </div>
        </div>

        <div class="lx-group post-header-group" v-if="slots.postHeader">
          <LxInfoWrapper
            v-if="hasPostHeaderInfoSlot"
            :id="`${id}-post-header-info`"
            placement="bottom-end"
          >
            <div class="lx-toolbar-chip">
              <slot name="postHeader" />
            </div>
            <template #panel>
              <slot name="postHeaderInfo" />
            </template>
          </LxInfoWrapper>

          <div class="lx-toolbar-chip" v-else>
            <slot name="postHeader" />
          </div>
        </div>

        <div class="responsive-overflow-header" v-if="slots.preHeader || slots.postHeader">
          <div class="overflow-icon-container">
            <LxInfoWrapper v-if="slots.preHeader || slots.postHeader">
              <LxIcon value="info" />
              <template #panel>
                <div class="responsive-slot pre-header" v-if="slots.preHeader">
                  <slot name="preHeader" />
                </div>
                <div class="responsive-slot pre-header-info" v-if="slots.preHeaderInfo">
                  <slot name="preHeaderInfo" />
                </div>
                <div class="responsive-slot post-header" v-if="slots.postHeader">
                  <slot name="postHeader" />
                </div>
                <div class="responsive-slot post-header-info" v-if="slots.postHeaderInfo">
                  <slot name="postHeaderInfo" />
                </div>
              </template>
            </LxInfoWrapper>
          </div>
        </div>

        <div
          class="lx-form-header-actions"
          v-if="
            slots.headerAdditional ||
            additionalButtons?.length > 0 ||
            (props.indexType === 'default' && index?.length > 0)
          "
        >
          <div class="lx-group lx-single-header-button" v-if="additionalButtons?.length === 1">
            <LxActionButton
              v-for="button in additionalButtons"
              :key="button.id"
              :action="button"
              :id="`${id}-action-${button.id}`"
              kind="ghost"
              variant="icon-only"
              @click="clickHandler(button.id)"
            />
          </div>

          <div
            class="lx-group lx-additional-buttons"
            :class="[
              {
                'lx-multiple-header-button':
                  props.indexType === 'default' && additionalButtons?.length === 1,
              },
            ]"
            v-if="
              additionalButtons?.length > 1 ||
              (additionalButtons?.length === 1 &&
                props.indexType === 'default' &&
                index?.length > 0)
            "
          >
            <LxDropDownMenu :id="`${id}-header-actions-menu`">
              <LxButton
                :id="`${id}-header-actions-button`"
                icon="overflow-menu"
                kind="ghost"
                variant="icon-only"
                tabindex="-1"
                customClass="additional-button-icon"
                :label="displayTexts?.otherActions"
                :disabled="allAdditionalButtonsDisabled"
              />
              <LxButton
                :id="`${id}-header-menu-button`"
                :icon="
                  index?.length > 0 && props.indexType === 'default' ? 'menu' : 'overflow-menu'
                "
                kind="ghost"
                variant="icon-only"
                :label="displayTexts.overflowMenu"
                customClass="additional-button-icon-menu"
                :disabled="additionalMenuButtonDisabled"
              />
              <template #panel>
                <div
                  v-for="(group, groupName, groupIndex) in additionalButtonsGrouped"
                  :key="groupName"
                  class="lx-button-set lx-dropdown-menu-group lx-dropdown-menu-no-panel"
                  :role="getAdditionalGroupLabel(groupName, groupIndex) ? 'group' : null"
                  :aria-labelledby="
                    getAdditionalGroupLabel(groupName, groupIndex)
                      ? `${id}-${groupName}-group`
                      : null
                  "
                >
                  <div
                    v-if="getAdditionalGroupLabel(groupName, groupIndex)"
                    :id="`${id}-${groupName}-group`"
                    class="lx-label"
                  >
                    {{ getAdditionalGroupLabel(groupName, groupIndex) }}
                  </div>
                  <template v-for="button in group" :key="button?.id">
                    <LxActionButton
                      :action="button"
                      :omit="['variant']"
                      :id="`${id}-action-${button.id}`"
                      kind="ghost"
                      @click="clickHandler(button.id)"
                    />
                  </template>
                </div>

                <div
                  v-if="isIndexInMenu"
                  class="lx-button-set lx-dropdown-menu-group lx-dropdown-menu-no-panel"
                  role="group"
                  :aria-labelledby="`${id}-table-of-contents-group`"
                >
                  <div :id="`${id}-table-of-contents-group`" class="lx-label">
                    {{ displayTexts.tableOfContents }}
                  </div>
                  <div
                    v-for="i in modifiedIndexRef"
                    class="additional-index-button lx-button lx-button-ghost"
                    :key="i.id"
                    ref="indexItems"
                    :class="[
                      { 'lx-active': findIfSectionSelected(i.id) },
                      { 'lx-invalid': i?.invalid },
                    ]"
                    v-tooltip="i.invalid ? clampText(i.invalidationMessage) : ''"
                    tabindex="0"
                    role="button"
                    @keyup.enter="scrollTo(i.id)"
                    @keyup.space="scrollTo(i.id)"
                    @click="scrollTo(i.id)"
                  >
                    <div class="lx-button-content-wrapper">
                      <span class="lx-button-content">{{ i.name }}</span>
                      <LxIcon value="invalid" v-if="i.invalid" />
                    </div>
                  </div>
                </div>
              </template>
            </LxDropDownMenu>
          </div>

          <div
            class="lx-group lx-single-header-button"
            data-container="form-header-additional-slot"
            v-if="slots.headerAdditional"
          >
            <slot name="headerAdditional" />
          </div>

          <div
            class="responsive-default-index-button"
            v-if="
              additionalButtons?.length === 0 && props.indexType === 'default' && index?.length > 0
            "
          >
            <LxDropDownMenu :id="`${id}-index-menu`">
              <LxButton
                :id="`${id}-index-menu-button`"
                icon="menu"
                kind="ghost"
                variant="icon-only"
                tabindex="-1"
                :label="displayTexts.overflowMenu"
              />
              <template #panel>
                <div class="lx-button-set">
                  <div
                    v-for="i in modifiedIndexRef"
                    :id="`${id}-action-${i.id}`"
                    :key="i.id"
                    class="additional-index-button lx-button lx-button-ghost"
                    ref="indexItems"
                    :class="[
                      { 'lx-active': findIfSectionSelected(i.id) },
                      { 'lx-invalid': i?.invalid },
                    ]"
                    v-tooltip="i.invalid ? clampText(i.invalidationMessage) : ''"
                    tabindex="0"
                    role="button"
                    @keyup.enter="scrollTo(i.id)"
                    @keyup.space="scrollTo(i.id)"
                    @click="scrollTo(i.id)"
                  >
                    <div class="lx-button-content-wrapper">
                      <span class="lx-button-content">{{ i.name }}</span>
                      <LxIcon value="invalid" v-if="i.invalid" />
                    </div>
                  </div>
                </div>
              </template>
            </LxDropDownMenu>
          </div>
        </div>
      </header>

      <LxTabControl
        v-if="props.indexType === 'tabs' && index?.length > 0"
        ref="tabControl"
        :id="`${id}-tab-control`"
        v-model="tabModel"
        :items="itemsCopy"
        :kind="indexHasIcons ? 'combo' : 'default'"
        :texts="displayTexts"
        @actionClick="clickHandler"
      >
        <template #body>
          <div
            class="lx-main"
            :class="[{ 'lx-compact-sections': kind === 'compact' || kind === 'stripped' }]"
          >
            <LxSection
              id="default"
              :columnCount="columnCount"
              :builderOptions="{
                schemaPath: builderOptions?.defaultSectionSchemaPath
                  ? `${builderOptions?.schemaPath}.${builderOptions?.defaultSectionSchemaPath}`
                  : builderOptions?.schemaPath,
                componentStack: builderOptions?.componentStack,
                useRegistry: builderOptions?.useRegistry,
              }"
            >
              <slot />
            </LxSection>
            <slot name="sections" />
          </div>
        </template>
      </LxTabControl>

      <LxWizard
        ref="wizard"
        :id="`${id}-wizard`"
        v-model="wizardModel"
        :items="itemsCopy"
        :texts="{ printStepLabel: displayTexts.printStepLabel }"
        @update:modelValue="hideAll"
        v-else-if="props.indexType === 'wizard' && index?.length > 0"
      >
        <template #body>
          <div
            class="lx-main"
            :class="[{ 'lx-compact-sections': kind === 'compact' || kind === 'stripped' }]"
          >
            <LxSection
              id="default"
              :columnCount="columnCount"
              :builderOptions="{
                schemaPath: builderOptions?.defaultSectionSchemaPath
                  ? `${builderOptions?.schemaPath}.${builderOptions?.defaultSectionSchemaPath}`
                  : builderOptions?.schemaPath,
                componentStack: builderOptions?.componentStack,
                useRegistry: builderOptions?.useRegistry,
              }"
            >
              <slot />
            </LxSection>
            <slot name="sections" />
          </div>
        </template>
      </LxWizard>

      <div
        class="lx-main"
        v-else
        :class="[{ 'lx-compact-sections': kind === 'compact' || kind === 'stripped' }]"
      >
        <LxSection
          id="default"
          :columnCount="columnCount"
          :builderOptions="{
            schemaPath: builderOptions?.defaultSectionSchemaPath
              ? `${builderOptions?.schemaPath}.${builderOptions?.defaultSectionSchemaPath}`
              : builderOptions?.schemaPath,
            componentStack: builderOptions?.componentStack,
            useRegistry: builderOptions?.useRegistry && builderOptions?.defaultSectionSchemaPath,
          }"
        >
          <slot />
        </LxSection>
        <slot name="sections" />
      </div>

      <footer
        class="lx-form-grid-footer"
        :class="[
          { 'lx-form-grid-footer-sticky lx-shadow-top': stickyFooter },
          { 'crowded-primary-buttons': primaryButtons?.length > 1 },
          { 'crowded-not-primary-buttons': notPrimaryButtonCount > 2 },
        ]"
        v-if="showFooter && kind !== 'stripped'"
        ref="formFooter"
      >
        <div
          class="lx-group lx-buttons"
          v-if="primaryButtons?.length || secondaryButtons?.length || notPrimaryButtonCount > 1"
        >
          <LxActionButton
            v-for="button in primaryButtons"
            :key="button.id"
            :action="button"
            :omit="['variant']"
            :id="`${id}-action-${button.id}`"
            kind="primary"
            @click="clickHandler(button.id)"
          />

          <LxDropDownMenu
            custom-class="responsive-overflow"
            v-if="notPrimaryButtonCount > 1"
            :actionDefinitions="combinedFooterActions"
            :actionGroupDefinitions="actionGroupDefinitions"
            @actionClick="(id) => clickHandler(id)"
          >
            <LxButton
              :id="`${id}-footer-overflow-button`"
              kind="secondary"
              icon="overflow-menu"
              :label="displayTexts?.otherActions"
              tabindex="-1"
              :disabled="allNotPrimaryButtonsDisabled"
            />
          </LxDropDownMenu>

          <LxActionButton
            v-for="button in secondaryButtons"
            :key="button.id"
            :action="button"
            :omit="['variant']"
            :id="`${id}-action-${button.id}`"
            kind="secondary"
            :customClass="
              notPrimaryButtonCount === 1 ? 'only-responsive-button' : 'responsive-button'
            "
            @click="clickHandler(button.id)"
          />
        </div>

        <div class="lx-group lx-footer-slot" v-if="$slots.footer">
          <slot name="footer" />
        </div>

        <div class="lx-group lx-responsive-l" v-if="tertiaryButtons?.length">
          <LxActionButton
            v-for="button in tertiaryButtons"
            :key="button.id"
            :action="button"
            :omit="['variant']"
            :id="`${id}-action-${button.id}`"
            :customClass="
              notPrimaryButtonCount === 1 ? 'only-responsive-button' : 'responsive-button'
            "
            kind="tertiary"
            @click="clickHandler(button.id)"
          />
        </div>
      </footer>
    </div>
  </article>
</template>
