<script setup>
import { ref, computed, provide } from 'vue';
import { useMediaQuery } from '@vueuse/core';
import { generateUUID } from '@/utils/stringUtils';
import useLx from '@/hooks/useLx';
import usePrintMode from '@/hooks/usePrintMode';
import LxListItem from '@/components/list/ListItem.vue';
import LxButton from '@/components/Button.vue';
import LxRadioButton from '@/components/RadioButton.vue';
import LxCheckbox from '@/components/Checkbox.vue';
import LxIcon from '@/components/Icon.vue';
import LxTreeItem from '@/components/list/TreeItem.vue';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  items: { type: Array, default: null },
  idAttribute: { type: String, default: 'id' },
  nameAttribute: { type: String, default: 'name' },
  descriptionAttribute: { type: String, default: 'description' },
  childrenAttribute: { type: String, default: 'children' },
  hasChildrenAttribute: { type: String, default: 'hasChildren' },
  hrefAttribute: { type: String, default: 'href' },
  clickableAttribute: { type: String, default: 'clickable' },
  iconAttribute: { type: String, default: 'icon' },
  iconSetAttribute: { type: String, default: 'iconSet' },
  tooltipAttribute: { type: String, default: 'tooltip' },
  categoryAttribute: { type: String, default: 'category' },
  selectableAttribute: { type: String, default: 'selectable' },
  hasSearch: { type: Boolean, default: false },
  areSomeExpandable: { type: Boolean, default: null },
  query: { type: String, default: '' },
  actionDefinitions: { type: Array, default: null },
  actionGroupDefinitions: { type: Array, default: null },
  actionsLayout: { type: String, default: 'default' }, // default, vertical
  groupDefinitions: { type: Array, default: null },
  icon: { type: String, default: 'open' },
  iconSet: {
    type: String,
    default: () => useLx().getGlobals()?.iconSet,
  },
  hasSelecting: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  selectionKind: { type: String, default: 'single' }, // single, multiple
  selectedItems: { type: Object, default: () => ({}) },
  itemsStates: { type: Object, default: () => ({}) },
  mode: { type: String, default: 'client' }, // client, server
  texts: { type: Object, default: () => ({}) },
});

const emits = defineEmits([
  'actionClick',
  'update:selectedItems',
  'update:itemsStates',
  'loadChildren',
]);

function getItemId(item) {
  return `${props.id}-item-${item[props.idAttribute]}`;
}

function handleActionClick(id, context = {}) {
  emits('actionClick', id, context);
}

provide('rowRequired', ref(null));

const selected = computed({
  get() {
    return props.selectedItems;
  },
  set(value) {
    emits('update:selectedItems', value);
  },
});

const states = computed({
  get() {
    return props.itemsStates;
  },
  set(value) {
    emits('update:itemsStates', value);
  },
});

function loadChildren(id) {
  emits('loadChildren', id);
}

function selectRow(id) {
  selected.value = { [id]: true };
}

const parent = ref(null);
const parentArray = ref([]);

function findItemRecursively(items, targetId) {
  if (!items || !Array.isArray(items)) return null;

  const directMatch = items.find((item) => item[props.idAttribute] === targetId);
  if (directMatch) return directMatch;

  const foundInChildren = items.reduce((result, item) => {
    if (result) return result;
    if (item[props.childrenAttribute] && Array.isArray(item[props.childrenAttribute])) {
      return findItemRecursively(item[props.childrenAttribute], targetId);
    }
    return null;
  }, null);

  return foundInChildren;
}

const smallList = computed(() => {
  if (!parent.value) return props.items;
  const res = findItemRecursively(props.items, parent.value?.[props.idAttribute])?.[
    props.childrenAttribute
  ];
  if (!res) return [];
  return res;
});

function goTo(id, element) {
  parent.value = element;
  parentArray.value.push(element);
  if (
    props.mode === 'server' &&
    (!element?.[props.childrenAttribute] || element?.[props.childrenAttribute]?.length === 0)
  ) {
    states.value[id] = {
      ...states.value?.[id],
      busy: true,
    };
    loadChildren(id);
  }
}

function goBack() {
  if (parentArray.value?.length > 1) {
    parentArray.value.pop();
    parent.value = parentArray.value[parentArray.value.length - 1];
  } else {
    parentArray.value = [];
    parent.value = null;
  }
}

function isExpandable(item) {
  if (props.mode === 'client')
    return item[props.childrenAttribute] && item?.[props.childrenAttribute].length > 0;
  return item[props.hasChildrenAttribute];
}

function reloadItem(id) {
  emits('loadChildren', id);
  states.value[id] = {
    ...states.value?.[id],
    busy: true,
  };
}

const childMap = computed(() => {
  const map = {};

  function walkTree(node, parentStack) {
    if (!map[node[props.idAttribute]]) {
      map[node[props.idAttribute]] = [];
    }
    parentStack.push(node[props.idAttribute]);

    if (node?.[props.childrenAttribute] && node[props.childrenAttribute].length > 0) {
      node[props.childrenAttribute].forEach((child) => {
        parentStack.forEach((parentId) => {
          if (!map[parentId].includes(child[props.idAttribute])) {
            map[parentId].push(child[props.idAttribute]?.toString());
          }
        });
        walkTree(child, parentStack);
      });
    }

    parentStack.pop();
  }

  props.items.forEach((rootNode) => {
    walkTree(rootNode, []);
  });
  return map;
});

const areSomeExpandable = computed(() => props.items?.some((item) => isExpandable(item)));

const isSelectable = (item) => {
  const attribute = props.selectableAttribute;
  if (item[attribute] === false) return false;
  return item[attribute] !== false;
};

const isItemSelected = computed(() => (itemId) => !!selected.value[itemId]);

// Render only the layout that is shown, so every item id is in the DOM once. Matches the
// `@media (max-width: 800px)` breakpoint in lx-treelist.css.
// Paper is always narrower than that, but prints the whole tree
const printMode = usePrintMode();
const narrowScreen = useMediaQuery('(max-width: 800px)');
const isNarrow = computed(() => narrowScreen.value && !printMode.value);
</script>
<template>
  <div class="tree-list-wrapper">
    <div v-if="!isNarrow" class="tree-list" role="list">
      <LxTreeItem
        :id="id"
        :items="items"
        :idAttribute="idAttribute"
        :nameAttribute="nameAttribute"
        :descriptionAttribute="descriptionAttribute"
        :childrenAttribute="childrenAttribute"
        :hasChildrenAttribute="hasChildrenAttribute"
        :hrefAttribute="hrefAttribute"
        :clickableAttribute="clickableAttribute"
        :iconAttribute="iconAttribute"
        :iconSetAttribute="iconSetAttribute"
        :tooltipAttribute="tooltipAttribute"
        :categoryAttribute="categoryAttribute"
        :selectable-attribute="selectableAttribute"
        :actionDefinitions="actionDefinitions"
        :actionGroupDefinitions="actionGroupDefinitions"
        :actionsLayout="actionsLayout"
        :icon="icon"
        :iconSet="iconSet"
        :hasSelecting="hasSelecting"
        :selectionKind="selectionKind"
        v-model:selectedItems="selected"
        v-model:itemsStates="states"
        :mode="mode"
        :texts="texts"
        :children="childMap"
        :query="query"
        :areSomeExpandable="props.areSomeExpandable || areSomeExpandable"
        :disabled="disabled"
        @action-click="handleActionClick"
        @loadChildren="loadChildren"
      >
        <template #customItem="items" v-if="$slots.customItem">
          <slot name="customItem" v-bind="items" />
        </template>
      </LxTreeItem>
    </div>
    <div v-else class="tree-list tree-list-small" role="list">
      <div
        v-if="parentArray?.length > 0"
        class="tree-item-small tree-item-small-parent"
        role="listitem"
      >
        <LxButton
          v-if="isExpandable(parent)"
          :id="`${getItemId(parent)}-go-back`"
          kind="ghost"
          icon="collapse-left"
          variant="icon-only"
          :label="texts?.collapse"
          :disabled="disabled || states?.[parent[idAttribute]]?.disabled"
          @click="goBack()"
        />
        <div class="lx-list-item-container lx-region-component" data-container="list-item">
          <LxListItem
            :id="getItemId(parent)"
            :label="parent[nameAttribute]"
            :description="parent[descriptionAttribute]"
            :href="parent[hrefAttribute]"
            :clickable="parent[clickableAttribute]"
            :actionDefinitions="actionDefinitions"
            :actionGroupDefinitions="actionGroupDefinitions"
            :actionsLayout="actionsLayout"
            :icon="parent[iconAttribute] ? parent[iconAttribute] : icon"
            :iconSet="parent[iconSetAttribute] ? parent[iconSetAttribute] : iconSet"
            :tooltip="parent[tooltipAttribute]"
            :category="parent[categoryAttribute]"
            :disabled="disabled || states?.[parent[idAttribute]]?.disabled"
            :busy="states?.[parent[idAttribute]]?.busy"
            :value="parent"
            :selected="isItemSelected(parent[idAttribute])"
            :search-string="query"
            @action-click="
              (actionId, context) =>
                handleActionClick(actionId, { ...context, itemId: parent[idAttribute] })
            "
            @click="
              parent[hrefAttribute]
                ? null
                : handleActionClick('click', { itemId: parent[idAttribute] })
            "
          >
            <template #customItem="item" v-if="$slots.customItem">
              <slot name="customItem" v-bind="item" />
            </template>
          </LxListItem>
          <template v-if="hasSelecting">
            <template v-if="isSelectable(parent)">
              <LxRadioButton
                v-if="selectionKind === 'single'"
                :id="`select-${id}-${parent[idAttribute]}`"
                v-model="selected[parent[idAttribute]]"
                :value="parent[idAttribute]"
                :disabled="
                  disabled ||
                  states?.[parent[idAttribute]]?.disabled ||
                  states?.[parent[idAttribute]]?.busy
                "
                @click="selectRow(parent[idAttribute])"
              />
              <LxCheckbox
                v-else
                :id="`select-${id}-${parent[idAttribute]}`"
                v-model="selected[parent[idAttribute]]"
                :value="parent[idAttribute]"
                :disabled="
                  disabled ||
                  states?.[parent[idAttribute]]?.disabled ||
                  states?.[parent[idAttribute]]?.busy
                "
              />
            </template>
            <p v-else class="lx-checkbox-placeholder"></p>
          </template>
        </div>
      </div>
      <div class="tree-item-invalid" v-if="states?.[parent?.[idAttribute]]?.invalid">
        <div class="invalid-text">
          <LxIcon value="invalid" />
          {{ texts?.loadingError }}
        </div>
        <LxButton
          :id="`${getItemId(parent)}-reload`"
          kind="ghost"
          icon="refresh"
          variant="icon-only"
          :label="texts?.reload"
          :disabled="disabled"
          @click="reloadItem(parent[idAttribute])"
        />
      </div>
      <div
        v-for="item in smallList"
        :key="item[idAttribute]"
        class="tree-item-small"
        :class="{
          'not-expandable':
            !isExpandable(item) &&
            (parentArray?.length === 0 ? props.areSomeExpandable || areSomeExpandable : true),
        }"
        role="listitem"
      >
        <LxButton
          v-if="isExpandable(item)"
          :id="`${getItemId(item)}-expand`"
          kind="ghost"
          icon="collapse-right"
          variant="icon-only"
          :label="texts?.expand"
          :disabled="disabled || states?.[item[idAttribute]]?.disabled"
          @click="goTo(item[idAttribute], item)"
        />
        <div class="lx-list-item-container lx-region-component" data-container="list-item">
          <LxListItem
            :id="getItemId(item)"
            :label="item[nameAttribute]"
            :description="item[descriptionAttribute]"
            :href="item[hrefAttribute]"
            :clickable="item[clickableAttribute]"
            :actionDefinitions="actionDefinitions"
            :actionGroupDefinitions="actionGroupDefinitions"
            :actionsLayout="actionsLayout"
            :icon="item[iconAttribute] ? item[iconAttribute] : icon"
            :iconSet="item[iconSetAttribute] ? item[iconSetAttribute] : iconSet"
            :tooltip="item[tooltipAttribute]"
            :category="item[categoryAttribute]"
            :disabled="disabled || states?.[item[idAttribute]]?.disabled"
            :busy="states?.[item[idAttribute]]?.busy"
            :value="item"
            :selected="isItemSelected(item[idAttribute])"
            @action-click="
              (actionId, context) =>
                handleActionClick(actionId, { ...context, itemId: item[idAttribute] })
            "
            @click="
              item[hrefAttribute] ? null : handleActionClick('click', { itemId: item[idAttribute] })
            "
          >
            <template #customItem="item" v-if="$slots.customItem">
              <slot name="customItem" v-bind="item" />
            </template>
          </LxListItem>
          <template v-if="hasSelecting">
            <template v-if="isSelectable(item)">
              <LxRadioButton
                v-if="selectionKind === 'single'"
                :id="`select-${id}-${item[idAttribute]}`"
                v-model="selected[item[idAttribute]]"
                :value="item[idAttribute]"
                :disabled="
                  disabled ||
                  states?.[item[idAttribute]]?.disabled ||
                  states?.[item[idAttribute]]?.busy
                "
                @click="selectRow(item[idAttribute])"
              />
              <LxCheckbox
                v-else
                :id="`select-${id}-${item[idAttribute]}`"
                v-model="selected[item[idAttribute]]"
                :value="item[idAttribute]"
                :disabled="
                  disabled ||
                  states?.[item[idAttribute]]?.disabled ||
                  states?.[item[idAttribute]]?.busy
                "
              />
            </template>
            <p v-else class="lx-checkbox-placeholder"></p>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>
