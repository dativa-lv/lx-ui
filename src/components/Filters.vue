<script setup>
import { computed, ref } from 'vue';
import { useElementSize } from '@vueuse/core';
import LxExpander from '@/components/Expander.vue';
import LxButton from '@/components/Button.vue';
import LxDropDownMenu from '@/components/DropDownMenu.vue';
import LxForm from '@/components/forms/Form.vue';
import { getDisplayTexts } from '@/utils/generalUtils';
import useLx from '@/hooks/useLx';
import { lxDevUtils } from '@/utils';
import { useBuilderRegistration } from '@/utils/builderUtils';
import { generateUUID } from '@/utils/stringUtils';

const emits = defineEmits([
  'filter',
  'resetFilters',
  'update:expanded',
  'fastFilterClick',
  'saveFilter',
  'editFilter',
]);

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  label: { type: String, default: null, group: 'main', sequence: 1 },
  description: { type: String, default: null, group: 'main', sequence: 2 },
  usesFilters: { type: Boolean, default: false, group: 'additional', sequence: 1 },
  filterButtonKind: {
    type: String,
    default: 'tertiary',
    group: 'main',
    sequence: 3,
    options: ['primary', 'secondary', 'tertiary'],
  },
  columnCount: { type: Number, default: 1 },
  expanded: { type: Boolean, default: false, group: 'additional', sequence: 3 },
  disabled: { type: Boolean, default: false, group: 'mode', sequence: 1 },
  fastFilters: { type: Array, default: () => [], group: 'main', sequence: 6 },
  enableFilterEditing: { type: Boolean, default: false, group: 'additional', sequence: 2 },
  fastIdAttribute: { type: String, default: 'id', group: 'additional', sequence: 5 },
  fastNameAttribute: { type: String, default: 'name', group: 'additional', sequence: 6 },
  hasShortlistReset: { type: Boolean, default: false, group: 'main', sequence: 4 },
  badge: { type: String, default: '', group: 'additional', sequence: 7 },
  badgeIcon: { type: String, default: null, group: 'additional', sequence: 8 },
  badgeType: {
    type: String,
    default: 'default',
    options: ['default', 'info', 'success', 'warning', 'error'],
    group: 'additional',
    sequence: 9,
  },
  badgeTitle: {
    type: String,
    default: null,
    validator: (v, p) => {
      // If badge or badgeIcon is non-empty, badgeTitle must be non-empty
      if ((p.badge || p.badgeIcon) && !v) {
        lxDevUtils.logWarn(
          `LxFilters [${p.id}]: "badgeTitle" is required when "badge" or "badgeIcon" is provided`,
          useLx().getGlobals()?.environment
        );
        return false;
      }
      return true;
    },
    group: 'additional',
    sequence: 10,
  },
  shortlistColumnCount: { type: Number, default: 1 },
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

const defaultTexts = {
  filters: 'Filtri',
  search: 'Atlasīt',
  searchTitle: '',
  clear: 'Notīrīt',
  clearTitle: '',
  fastFiltersLabel: 'Ātrie filtri',
  filtersApplied: 'Filtri tiek piemēroti',
  saveFilter: 'Saglabāt',
  editFilter: 'Rediģēt',
  badgeTypes: {
    default: 'informatīvs paziņojums',
    info: 'informatīvs paziņojums',
    success: 'sekmīgs paziņojums',
    warning: 'brīdinājums',
    error: 'svarīgs paziņojums',
  },
};

const displayTexts = computed(() => getDisplayTexts(props.texts, defaultTexts, 'LxFilters'));

const filterSearch = (e) => {
  emits('filter', e);
};
const filterReset = (e) => {
  emits('resetFilters', e);
};

function fastFilterClick(e) {
  if (e === 'saveFilter') {
    emits('saveFilter', e);
  } else if (e === 'editFilter') {
    emits('editFilter', e);
  } else {
    emits('fastFilterClick', e);
  }
}

const isExpanded = computed({
  get() {
    return props.expanded;
  },
  set(value) {
    emits('update:expanded', value);
  },
});

function toggleExpander(value = null) {
  if (value === null) {
    isExpanded.value = !isExpanded.value;
  } else {
    isExpanded.value = value;
  }
}

const filterBody = ref();
const filterSize = useElementSize(filterBody);

const labelText = computed(() => {
  const baseLabel = props.label ? props.label : displayTexts.value.filters;
  return baseLabel;
});

const ariaLabel = computed(() => {
  const baseLabel = labelText.value;
  let label = baseLabel;

  if (props.usesFilters) {
    label = `${baseLabel} (${displayTexts.value.filtersApplied})`;
  }

  if (props.badge || props.badgeIcon) {
    const badgeTypeText =
      displayTexts.value.badgeTypes[props.badgeType] || displayTexts.value.badgeTypes.default;

    if (props.badge && props.badge.trim() !== '') {
      if (props.badgeType === 'default') {
        label = `${label} (${props.badge})`;
      } else {
        label = `${label} (${badgeTypeText}, ${props.badge})`;
      }
    } else {
      label = `${label} (${badgeTypeText})`;
    }
  }

  return label;
});

const expanderTexts = computed(() => ({
  badgeTypes: displayTexts.value.badgeTypes || {},
  clear: displayTexts.value?.clear,
  clearTitle: displayTexts.value?.clearTitle,
}));

const expander = ref();
function focus() {
  expander.value.focus();
}

const fastFilterDisplay = computed(() => {
  const fastFilters = props.fastFilters.map((item) => ({
    id: item[props.fastIdAttribute],
    name: item[props.fastNameAttribute],
  }));

  if (props.enableFilterEditing) {
    const saveButton = {
      id: 'saveFilter',
      label: displayTexts.value.saveFilter,
      icon: 'save',
      groupId: 'savedFilters',
    };

    const editButton = {
      id: 'editFilter',
      label: displayTexts.value.editFilter,
      icon: 'edit',
      groupId: 'savedFilters',
    };

    return [saveButton, editButton, ...fastFilters];
  }
  return fastFilters;
});

const fastFilterGroups = [{ id: 'savedFilters' }];

defineExpose({ toggleExpander, focus });

useBuilderRegistration('LxFilters', props, { texts: defaultTexts, addToStack: false });
</script>
<template>
  <div class="lx-filter-wrapper" :data-id="id">
    <LxExpander
      ref="expander"
      :id="id"
      :label="labelText"
      :description="description"
      :variant="usesFilters ? 'highlighted' : ''"
      v-model="isExpanded"
      :disabled="disabled"
      :badge="badge"
      :badge-icon="badgeIcon"
      :badge-type="badgeType"
      :badge-title="badgeTitle"
      class="lx-filter"
      icon="filter"
      :class="[{ 'has-shortlist': $slots.shortlist }]"
      :ariaLabel="ariaLabel"
      :hasShortlistReset="hasShortlistReset"
      :texts="expanderTexts"
      @resetFilters="filterReset"
    >
      <div ref="filterBody" class="lx-filter-form">
        <LxForm
          :id="`${id}-form`"
          :columnCount="columnCount"
          kind="compact"
          :showHeader="false"
          :stickyFooter="false"
          :builderOptions="{
            schemaPath: builderOptions?.schemaPath,
            componentStack: builderOptions?.componentStack?.concat({
              id: `${id}-form`,
              name: 'LxForm',
            }),
            useRegistry: builderOptions?.useRegistry,
            defaultSectionSchemaPath: builderOptions?.defaultSectionSchemaPath,
          }"
        >
          <slot />

          <template #footer>
            <LxButton
              :id="`${id}-search-button`"
              :kind="filterButtonKind"
              :label="displayTexts.search"
              :title="displayTexts.searchTitle"
              icon="refresh"
              :disabled="disabled"
              @click="filterSearch"
            />
            <LxDropDownMenu
              v-if="(fastFilters && fastFilters.length > 1) || enableFilterEditing"
              :id="`${id}-fast-filters-menu`"
              :actionDefinitions="fastFilterDisplay"
              :actionGroupDefinitions="fastFilterGroups"
              :disabled="disabled"
              @actionClick="(id) => fastFilterClick(id)"
            >
              <LxButton
                :id="`${id}-fast-filter-menu`"
                kind="tertiary"
                icon="flash"
                :label="displayTexts.fastFiltersLabel"
                :disabled="disabled"
                :tabindex="-1"
              />
            </LxDropDownMenu>
            <LxButton
              v-if="fastFilters && fastFilters.length === 1 && !enableFilterEditing"
              :id="`${id}-fast-filter-button`"
              kind="tertiary"
              icon="flash"
              :disabled="disabled"
              :label="fastFilters[0][fastNameAttribute]"
              @click="fastFilterClick(fastFilters[0][fastIdAttribute])"
            />
            <LxButton
              :id="`${id}-clear-button`"
              kind="tertiary"
              :label="displayTexts.clear"
              :title="displayTexts.clearTitle"
              icon="filters-reset"
              :disabled="disabled"
              @click="filterReset"
            />
          </template>
        </LxForm>
      </div>
    </LxExpander>
    <div class="shortlist-wrapper" v-if="$slots.shortlist && filterSize.height.value === 0">
      <LxForm
        :id="`${id}-shortlist-form`"
        kind="compact"
        :column-count="shortlistColumnCount"
        :show-footer="false"
        :show-header="false"
        @keydown.enter="filterSearch"
      >
        <slot name="shortlist" />
      </LxForm>
    </div>
  </div>
</template>
