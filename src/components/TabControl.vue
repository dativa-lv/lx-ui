<script setup>
import { onMounted, ref, computed, nextTick, watch, inject } from 'vue';
import LxIcon from '@/components/Icon.vue';
import LxButton from '@/components/Button.vue';
import LxActionButton from '@/components/ActionButton.vue';
import LxValuePicker from '@/components/ValuePicker.vue';
import LxDropDownMenu from '@/components/DropDownMenu.vue';
import { useElementBounding } from '@vueuse/core';
import { clampText, getDisplayTexts } from '@/utils/generalUtils';
import { generateUUID } from '@/utils/stringUtils';
import { getStickyTopOffset, shadowOpacity } from '@/utils/shadowUtils';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  modelValue: { type: String, default: '' },
  items: { type: Array, default: () => [] },
  kind: { type: String, default: 'default' }, // 'default', 'icon-only', 'combo'
  texts: { type: Object, default: () => ({}) },
});

const textsDefault = {
  previous: 'Iepriekšējais solis',
  next: 'Nākamais solis',
  tabSelected: 'Tika izvēlēta cilne',
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxTabControl'));

const emits = defineEmits(['update:modelValue', 'actionClick']);

const sectionActions = inject('sectionActions', ref({}));

const itemRefs = ref([]);
const tabHeader = ref();
const tabControl = ref();
const highlightedTabId = ref(null);
const announcementMessage = ref('');

const bounding = useElementBounding(tabControl);

const model = computed({
  get() {
    return props.modelValue;
  },
  set(value) {
    emits('update:modelValue', value);
  },
});

const getSectionActions = (tabId) => sectionActions?.value?.[tabId]?.actions || [];
const getSectionActionGroups = (tabId) => sectionActions?.value?.[tabId]?.actionGroups;
const getSectionActionHandler = (tabId) => sectionActions?.value?.[tabId]?.onActionClick;

const activeItemName = computed(() => {
  const selectedItem = props.items.find((item) => item?.id === model.value);
  return selectedItem?.name ?? '';
});

function setAnnouncementMessage() {
  if (announcementMessage.value) announcementMessage.value = '';
  nextTick(() => {
    announcementMessage.value = `${displayTexts.value.tabSelected} "${activeItemName.value}"`;
  });
}

function scrollToTab(itemCode) {
  itemRefs.value
    .find((o) => o.id === `${props.id}-tab-${itemCode}`)
    ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function setActiveTab(itemCode) {
  highlightedTabId.value = itemCode;
  model.value = itemCode;
  scrollToTab(itemCode);
}

function setNextTab() {
  const nextActiveTabId = props.items[props.items.findIndex((o) => o.id === model.value) + 1]?.id;
  highlightedTabId.value = nextActiveTabId;
  model.value = nextActiveTabId;
  scrollToTab(nextActiveTabId);
  setAnnouncementMessage();
}

function setPreviousTab() {
  const prevActiveTabId = props.items[props.items.findIndex((o) => o.id === model.value) - 1]?.id;
  highlightedTabId.value = prevActiveTabId;
  model.value = prevActiveTabId;
  scrollToTab(prevActiveTabId);
  setAnnouncementMessage();
}

function focusPreviousTab() {
  const index = props.items.findIndex((obj) => obj.id === highlightedTabId.value);
  if (index > 0) {
    highlightedTabId.value = props.items[index - 1].id;
  } else {
    highlightedTabId.value = props.items[props.items.length - 1].id;
  }
  document.getElementById(`${props.id}-tab-${highlightedTabId.value}`).focus();
}

function focusNextTab() {
  const index = props.items.findIndex((o) => o.id === highlightedTabId.value);
  if (index < props.items.length - 1) {
    highlightedTabId.value = props.items[index + 1].id;
  } else {
    highlightedTabId.value = props.items[0].id;
  }
  document.getElementById(`${props.id}-tab-${highlightedTabId.value}`).focus();
}

const topOutOfBounds = computed(() => {
  if (!tabControl.value || !tabHeader.value) return `--tab-control-shadow-opacity: 0;`;
  const v = bounding.top ? bounding.top.value - getStickyTopOffset(tabHeader.value) : 0;
  return `--tab-control-shadow-opacity: ${shadowOpacity(-v)};`;
});

watch(
  () => props.modelValue,
  (newVal, oldVal) => {
    if (oldVal && newVal !== highlightedTabId.value) {
      highlightedTabId.value = newVal;
      setAnnouncementMessage();
    }
  }
);

onMounted(() => {
  if (!model.value && props.items && props.items.length > 0) {
    model.value = props.items[0].id;
  }
  highlightedTabId.value = model.value;
});
</script>
<template>
  <div
    :id="id"
    class="lx-tab-control lx-tab-wizard"
    :style="`${topOutOfBounds}`"
    ref="tabControl"
    data-component="lx-tab-control"
  >
    <header
      ref="tabHeader"
      class="lx-tab-wizard-toolbar lx-shadow-bottom"
      :class="[{ 'lx-tab-control-default': kind === 'default' }]"
    >
      <div class="lx-tab-container lx-tab-wizard-container">
        <!-- eslint-disable-next-line vuejs-accessibility/interactive-supports-focus -->
        <div
          v-for="t in props.items"
          :id="`${id}-tab-${t.id}`"
          :key="t.id"
          ref="itemRefs"
          class="lx-tab"
          :class="[{ 'lx-selected': t.id === model }, { 'lx-invalid': t.invalid }]"
          v-tooltip="t.invalid ? clampText(t.invalidationMessage) : ''"
          :tabindex="t.id === model ? '0' : '-1'"
          role="tab"
          :aria-selected="t.id === model"
          :aria-invalid="t.invalid"
          :aria-errormessage="
            t.invalid && t.invalidationMessage ? `${id}-tab-${t.id}-invalidation-message` : null
          "
          :aria-describedby="
            t.invalid && t.invalidationMessage ? `${id}-tab-${t.id}-invalidation-message` : null
          "
          @click="setActiveTab(t.id)"
          @keyup.enter="setActiveTab(t.id)"
          @keyup.space="setActiveTab(t.id)"
          @keydown.left.prevent="focusPreviousTab"
          @keydown.right.prevent="focusNextTab"
          @keydown.space.prevent
        >
          <div class="lx-primary" v-if="kind !== 'icon-only'">{{ t.name }}</div>
          <LxIcon
            :value="t.icon"
            customClass="lx-tab-icon lx-icon"
            v-if="kind !== 'default' && !t.invalid"
          />
          <LxIcon
            value="invalid"
            customClass="lx-invalidation-icon lx-icon"
            v-show="!(kind !== 'default' && !t.invalid)"
          />
          <span
            v-if="t.invalid && t.invalidationMessage"
            class="lx-invisible"
            :id="`${id}-tab-${t.id}-invalidation-message`"
          >
            {{ clampText(t.invalidationMessage) }}
          </span>
          <div v-if="getSectionActions(t.id).length > 0" class="additional-buttons">
            <LxActionButton
              v-if="getSectionActions(t.id).length === 1"
              :action="getSectionActions(t.id)[0]"
              :id="`${id}-tab-${t.id}-action-${getSectionActions(t.id)[0]?.id}`"
              variant="icon-only"
              kind="ghost"
              @click.stop="getSectionActionHandler(t.id)?.(getSectionActions(t.id)[0]?.id)"
            />
            <LxDropDownMenu
              v-else
              :id="`${id}-tab-${t.id}-actions-menu`"
              :actionDefinitions="getSectionActions(t.id)"
              :actionGroupDefinitions="getSectionActionGroups(t.id)"
              @actionClick="(id, context) => getSectionActionHandler(t.id)?.(id, context)"
            >
              <LxButton
                :id="`${id}-tab-${t.id}-overflow-button`"
                icon="overflow-menu"
                kind="ghost"
                variant="icon-only"
                tabindex="-1"
              />
            </LxDropDownMenu>
          </div>
        </div>
      </div>

      <div class="lx-group">
        <LxButton
          :id="`${id}-prev-button`"
          icon="previous-page"
          kind="ghost"
          :label="displayTexts.previous"
          variant="icon-only"
          :disabled="items[0].id === model"
          @click="setPreviousTab"
        />

        <LxButton
          :id="`${id}-next-button`"
          icon="next-page"
          kind="ghost"
          :label="displayTexts.next"
          variant="icon-only"
          :disabled="items[items.length - 1].id === model"
          @click="setNextTab"
        />
      </div>

      <div class="lx-dropdown-container lx-shadow-bottom">
        <LxValuePicker
          :id="`${id}-dropdown`"
          variant="dropdown"
          :items="props.items"
          :modelValue="model"
          @update:modelValue="setActiveTab"
        />
        <div v-if="getSectionActions(model).length > 0" class="additional-buttons">
          <LxActionButton
            v-if="getSectionActions(model).length === 1"
            :action="getSectionActions(model)[0]"
            :id="`${id}-dropdown-action-${getSectionActions(model)[0]?.id}`"
            variant="icon-only"
            kind="ghost"
            @click.stop="getSectionActionHandler(model)?.(getSectionActions(model)[0]?.id)"
          />
          <LxDropDownMenu
            v-else
            :id="`${id}-dropdown-actions-menu`"
            :actionDefinitions="getSectionActions(model)"
            :actionGroupDefinitions="getSectionActionGroups(model)"
            @actionClick="(id, context) => getSectionActionHandler(model)?.(id, context)"
          >
            <LxButton
              :id="`${id}-dropdown-overflow-button`"
              icon="overflow-menu"
              kind="ghost"
              variant="icon-only"
              tabindex="-1"
            />
          </LxDropDownMenu>
        </div>
      </div>
    </header>

    <article class="lx-tab-body lx-tab-wizard-body">
      <transition name="nav">
        <slot name="body" />
      </transition>
    </article>

    <div aria-live="polite" class="lx-invisible">
      {{ announcementMessage }}
    </div>
  </div>
</template>
