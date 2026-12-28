<script setup>
import { ref, reactive, computed, nextTick, inject, provide, watch, onUnmounted } from 'vue';
import { onClickOutside, useWindowSize } from '@vueuse/core';
import { useFocusTrap } from '@vueuse/integrations/useFocusTrap';
import LxPopper from '@/components/Popper.vue';
import LxButton from '@/components/Button.vue';
import LxActionButton from '@/components/ActionButton.vue';
import LxConfirmDialog from '@/components/ConfirmDialog.vue';
import LxToggle from '@/components/Toggle.vue';
import LxValuePicker from '@/components/ValuePicker.vue';
import LxIcon from '@/components/Icon.vue';
import LxKeyTip from '@/components/KeyTip.vue';
import { logWarn } from '@/utils/devUtils';
import useLx from '@/hooks/useLx';
import {
  findFocusableElements,
  focusNextFocusableElement,
  focusFirstElementInContainer,
  focusLastElementInContainer,
  focusNextElementInContainer,
  focusPreviousElementInContainer,
  getDisplayTexts,
} from '@/utils/generalUtils';
import { generateUUID } from '@/utils/stringUtils';
import { getNestedGroupId, resolveActionGroups } from '@/utils/actionDefinitionsUtils';
import useHotkeys, { isHotkeyTarget } from '@/hooks/useHotkeys';
import { isHotkeyDisplayOnly } from '@/utils/hotkeyUtils';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  placement: { type: String, default: 'bottom' },
  customClass: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  triggerClick: { type: String, default: 'left' },
  offsetSkid: { type: String, default: null },
  tabindex: { type: [String, Number], default: null },
  datePickerType: { type: String, default: null },
  actionDefinitions: { type: Array, default: () => [] },
  actionGroupDefinitions: { type: Array, default: null },
  texts: { type: Object, default: () => ({}) },
});

const textsDefault = {
  inputManual: 'Ievadīt manuāli',
  bottomSheetClose: 'Paslēpt paneli',
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxDropDownMenu'));

const emits = defineEmits(['actionClick', 'hotkeyToggle']);

const togglerRef = ref(null);
const panelRef = ref(null);
const panelId = computed(() => `${props.id}-panel`);
const firstFocusableElement = ref(null);
const menuOpen = ref(false);
const isTouchSensitive = inject('isTouchMode', ref(false));
const parentFocusTrap = inject('parentFocusTrap', null);
const dragThreshold = 50;

const windowSize = useWindowSize();

const responsiveView = computed(() => windowSize.width.value <= 500);

const { activate: activateFocusTrap, deactivate: deactivateFocusTrap } = useFocusTrap(panelRef, {
  initialFocus: false,
  escapeDeactivates: false,
  returnFocusOnDeactivate: false,
  clickOutsideDeactivates: true,
});

function openMenu({ source = 'default', focus = 'first' } = {}) {
  if (props.disabled) {
    return;
  }

  menuOpen.value = true;
  if (props.datePickerType && responsiveView.value) {
    document.body.classList.add('no-scroll-mobile-sheet-pickers');
  }

  nextTick(() => {
    parentFocusTrap?.pause();

    const focusableElements = findFocusableElements(panelRef.value);

    if (focusableElements.length === 0) {
      panelRef.value?.focus();
    }
    if (!props.datePickerType && !isTouchSensitive.value && focusableElements.length > 0) {
      activateFocusTrap();
    }
    if (!props.datePickerType) {
      switch (focus) {
        case 'first':
          firstFocusableElement.value = focusFirstElementInContainer(panelRef.value);

          if (source !== 'keyboard') {
            panelRef.value?.focus();
          }
          break;
        case 'last':
          focusLastElementInContainer(panelRef.value);
          break;
        default:
          break;
      }
    }
    if (props.datePickerType && responsiveView.value) {
      if (source === 'keyboard') {
        return;
      }

      setTimeout(() => {
        const toolbar = panelRef.value?.querySelector('.dropdown-handle-toolbar');
        focusFirstElementInContainer(toolbar || panelRef.value);
      }, 0);
    }
  });
}

const popperToClose = ref(false);
const hasReducedMotion = ref(document.body.classList.contains('lx-no-animations'));
const CLOSE_ANIMATION_MS = 300;

function handleClose(hasAnimation = true) {
  popperToClose.value = true;

  // without animation
  if (hasReducedMotion.value || !hasAnimation) {
    menuOpen.value = false;
    popperToClose.value = false;
  } else {
    // with animation
    setTimeout(() => {
      menuOpen.value = false;
      popperToClose.value = false;
    }, CLOSE_ANIMATION_MS);
  }

  nextTick(() => {
    deactivateFocusTrap();
  });
}

function focusToggler() {
  if (!togglerRef.value) return;
  const innerFocusable = findFocusableElements(togglerRef.value).find(
    (el) => el !== togglerRef.value
  );
  (innerFocusable || togglerRef.value).focus();
}

function closeMenu({ source = 'default' } = {}) {
  if (props.datePickerType && responsiveView.value) {
    handleClose();

    deactivateFocusTrap();

    parentFocusTrap?.unpause();

    return;
  }
  menuOpen.value = false;

  deactivateFocusTrap();

  parentFocusTrap?.unpause();

  if (source === 'keyboard' && !props.datePickerType) {
    focusToggler();
  }
}

function preventClose(event) {
  event.stopPropagation();
}

const confirmDialogRef = ref(null);
const pendingConfirmation = ref(null);

// The panel unmounts on close, so actions with `requiresConfirmation` open the dialog of the outermost menu
const parentConfirmationHost = inject('lxActionConfirmation', null);

const confirmationHost = parentConfirmationHost || {
  request(confirmation, onConfirm) {
    pendingConfirmation.value = { ...confirmation, onConfirm };
    closeMenu();
    nextTick(() => confirmDialogRef.value?.open());
  },
};

provide('lxActionConfirmation', confirmationHost);

function confirmationConfirm() {
  const onConfirm = pendingConfirmation.value?.onConfirm;
  confirmDialogRef.value?.close();
  onConfirm?.();
}

function confirmationClose() {
  pendingConfirmation.value = null;
  focusToggler();
}

// Reactive, because toggle and tag values are kept on the actions, which can be plain copies
const actionsResolved = computed(() =>
  (resolveActionGroups(props.actionDefinitions, props.actionGroupDefinitions) || []).map(
    (action) => action && reactive(action)
  )
);

const groupMap = computed(() =>
  (props.actionGroupDefinitions || []).reduce((acc, group) => {
    acc[group.id] = group;
    return acc;
  }, {})
);

function getGroupLabel(groupName) {
  return groupMap?.value[groupName]?.name || groupMap?.value[groupName]?.label || null;
}

const usedGroupIds = computed(
  () => new Set(actionsResolved.value.map((action) => action?.groupId).filter(Boolean))
);

const groupedItems = computed(() =>
  actionsResolved.value.reduce((acc, action) => {
    if (action?.kind === 'main') return acc; // skip 'main' items
    // Submenus are not supported: a trigger with children is skipped, its children render as their own group
    if (usedGroupIds.value.has(getNestedGroupId(action))) return acc;

    const groupId = groupMap.value[action?.groupId] ? action.groupId : 'lx_group';
    if (!acc[groupId]) acc[groupId] = [];
    acc[groupId].push(action);

    if (groupMap.value[groupId]?.kind === 'tags') {
      const selectedItem = acc[groupId].find((a) => a.selected);
      if (selectedItem) acc[groupId][0].value = selectedItem.id;
    }

    if (action?.kind === 'toggle' && action?.value === undefined) {
      /* eslint-disable no-param-reassign */
      action.value = false;
    }

    return acc;
  }, {})
);

// The panel is rendered only while open, so the action ids let tests find the menu holding an action
const dataState = computed(() =>
  JSON.stringify({
    actionIds: Object.values(groupedItems.value).flatMap((group) =>
      group.map((action) => action?.id)
    ),
  })
);

const mainButton = computed(() => {
  const mainButtons = actionsResolved.value?.filter((x) => x?.kind === 'main');
  if (mainButtons.length > 1) {
    logWarn(
      'LxDropDownMenu: More than one action with kind "main" defined. Only the first one will be used',
      useLx()?.environment
    );
  }
  return mainButtons?.[0] || null;
});

function handleTogglerClick(e) {
  switch (props.triggerClick) {
    case 'left':
      if (e.type === 'click') {
        e.preventDefault();
        e.stopPropagation();

        if (menuOpen.value) {
          closeMenu();
        } else {
          openMenu();
        }
      }
      break;
    case 'right':
      if (e.type === 'contextmenu') {
        e.preventDefault();
        e.stopPropagation();

        if (menuOpen.value) {
          closeMenu();
        } else {
          openMenu();
        }
      }
      break;
    default:
      break;
  }
}

function handleTogglerKeyup(e) {
  switch (e.key) {
    case ' ':
    case 'Enter':
    case 'ArrowDown':
      e.preventDefault();
      e.stopPropagation();

      openMenu({ source: 'keyboard' });
      break;
    case 'ArrowUp':
      e.preventDefault();
      e.stopPropagation();

      openMenu({ source: 'keyboard', focus: 'last' });
      break;
    default:
      break;
  }
}

function handleTabInResponsiveDatePicker(e) {
  e.preventDefault();

  const focusableElements = findFocusableElements(panelRef.value);

  if (!focusableElements.length) {
    panelRef.value?.focus();
    return;
  }

  const currentIndex = focusableElements.indexOf(document.activeElement);
  const lastIndex = focusableElements.length - 1;

  if (currentIndex === -1) {
    focusableElements[e.shiftKey ? lastIndex : 0].focus();
    return;
  }

  const nextIndex = e.shiftKey
    ? (currentIndex - 1 + focusableElements.length) % focusableElements.length
    : (currentIndex + 1) % focusableElements.length;

  focusableElements[nextIndex].focus();
}

function handlePanelKeydown(e) {
  switch (e.key) {
    case ' ':
    case 'Enter':
    case 'Home':
    case 'End':
    case 'Escape':
      e.preventDefault();
      break;
    case 'ArrowDown':
      if (props.datePickerType) {
        break;
      }
      e.preventDefault();
      focusNextElementInContainer(panelRef.value);
      break;
    case 'ArrowUp':
      if (props.datePickerType) {
        break;
      }
      e.preventDefault();
      focusPreviousElementInContainer(panelRef.value);
      break;
    case 'Tab':
      if (props.datePickerType && responsiveView.value) {
        handleTabInResponsiveDatePicker(e);
        break;
      }
      if (props.datePickerType) {
        break;
      }
      e.preventDefault();
      closeMenu();
      if (e.shiftKey) {
        focusToggler();
      } else {
        focusNextFocusableElement(togglerRef.value);
      }
      break;
    default:
      break;
  }
}

function handlePanelKeyup(e) {
  switch (e.key) {
    case ' ':
    case 'Enter':
      e.preventDefault();
      if (document.activeElement === panelRef.value) {
        firstFocusableElement.value?.click();
      } else if (panelRef.value?.contains(document.activeElement)) {
        document.activeElement.click();
      }
      break;
    case 'Home':
      e.preventDefault();
      focusFirstElementInContainer(panelRef.value);
      break;
    case 'End':
      e.preventDefault();
      focusLastElementInContainer(panelRef.value);
      break;
    case 'Escape':
      e.preventDefault();
      closeMenu({ source: 'keyboard' });
      break;
    default:
      break;
  }
}

function handleActionClick(id, { value = undefined, close = false, event = undefined } = {}) {
  if (close) {
    closeMenu({ source: event?.detail === 0 ? 'keyboard' : 'mouse' });
  }

  emits('actionClick', id, { value });
}

const hotkeys = useHotkeys();

function getHotkeyId(hotkey) {
  return typeof hotkey === 'string' ? hotkey : hotkey?.id;
}

function shownHotkey(action) {
  return hotkeys.enabled.value ? action?.hotkey : null;
}

// Runs action hotkeys, also while the menu is closed
const hotkeyActions = computed(() =>
  actionsResolved.value.filter(
    (action) =>
      getHotkeyId(action?.hotkey) &&
      !isHotkeyDisplayOnly(action.hotkey) &&
      action.kind !== 'main' &&
      !action.href &&
      !action.to &&
      groupMap.value[action.groupId]?.kind !== 'tags'
  )
);

function runActionHotkey(id, detail) {
  const action = actionsResolved.value.find((a) => a?.id === id);
  const isBlocked =
    detail.handled || props.disabled || !action || action.disabled || action.busy || action.loading;
  if (isBlocked || !isHotkeyTarget(togglerRef.value)) return;
  // eslint-disable-next-line no-param-reassign
  detail.handled = true;

  if (action.kind === 'toggle') {
    action.value = !action.value;
    handleActionClick(id, { value: action.value });
    emits('hotkeyToggle', {
      hotkeyId: detail.id,
      id,
      label: action.name || action.label || null,
      value: action.value,
    });
    return;
  }

  if (action.requiresConfirmation) {
    confirmationHost.request(
      {
        label: action.name || action.label,
        destructive: action.destructive,
        dialogKind: action.dialogKind,
        texts: action.texts,
      },
      () => handleActionClick(id)
    );
    return;
  }
  handleActionClick(id, { close: menuOpen.value });
}

watch(
  hotkeyActions,
  (actions, _, onCleanup) => {
    const cleanups = actions.map((action) => {
      const definition = typeof action.hotkey === 'string' ? { id: action.hotkey } : action.hotkey;
      const release = hotkeys.register({
        label: action.name || action.label,
        ...definition,
        target: () => togglerRef.value,
      });
      const off = hotkeys.on(getHotkeyId(action.hotkey), (detail) =>
        runActionHotkey(action.id, detail)
      );
      return () => {
        off();
        release();
      };
    });
    onCleanup(() => cleanups.forEach((cleanup) => cleanup()));
  },
  { immediate: true }
);

const isDragging = ref(false);
const startY = ref(0);
const currentY = ref(0);
const maxHeightReached = ref(false);
const wrapperPanelRef = ref(null);

const handleDragging = (event) => {
  if (!isDragging.value) return;

  if (event.touches) {
    event.preventDefault();
  }

  currentY.value = event.touches ? event.touches[0].clientY : event.clientY;
  const deltaY = currentY.value - startY.value;

  // Allowed dragging is slightly higher than the allowed position (48px)
  const clampedDeltaY = Math.max(deltaY, -48);
  const positiveClampedDeltaY = Math.abs(clampedDeltaY);
  const popperEl = panelRef.value;
  const wrapperEl = wrapperPanelRef.value;
  if (popperEl) {
    popperEl.style.transform = `translateY(${clampedDeltaY}px)`;
    maxHeightReached.value = clampedDeltaY <= 0;
  }
  if (wrapperEl && maxHeightReached.value) {
    popperEl.style.transform = '';
    wrapperEl.style.marginBottom = `${positiveClampedDeltaY}px`;
  }
};

const handleDragEnd = () => {
  if (!isDragging.value) return;

  const deltaY = currentY.value - startY.value;

  isDragging.value = false;
  startY.value = 0;
  currentY.value = 0;

  const popperEl = panelRef.value;
  const wrapperEl = wrapperPanelRef.value;
  if (popperEl) {
    // Bounce back
    if (!hasReducedMotion.value) {
      popperEl.style.transition = 'transform 0.3s ease-out';
      wrapperEl.style.transition = 'margin-bottom 0.3s ease-out';
    }
    wrapperEl.style.marginBottom = '';
    popperEl.style.transform = '';
    setTimeout(() => {
      popperEl.style.transition = '';
    }, CLOSE_ANIMATION_MS);
  }

  if (deltaY > dragThreshold) {
    handleClose(false);
  }

  globalThis.removeEventListener('mousemove', handleDragging);
  globalThis.removeEventListener('mouseup', handleDragEnd);
  globalThis.removeEventListener('touchmove', handleDragging);
  globalThis.removeEventListener('touchend', handleDragEnd);
};

const handleDragStart = (event) => {
  if (!responsiveView.value || props.disabled) return;

  isDragging.value = true;
  startY.value = event.touches ? event.touches[0].clientY : event.clientY;

  globalThis.addEventListener('mousemove', handleDragging);
  globalThis.addEventListener('mouseup', handleDragEnd);
  globalThis.addEventListener('touchmove', handleDragging, { passive: false });
  globalThis.addEventListener('touchend', handleDragEnd);
};

function onClickOutsideHandler() {
  if (!menuOpen.value) {
    return;
  }
  if (props.datePickerType && responsiveView.value) {
    handleClose();
  } else {
    closeMenu();
  }
}

function getActionDomId(action) {
  return `${props.id}-action-${action?.id}`;
}

function toggleAction(event) {
  event.stopPropagation();
  event.currentTarget.querySelector('input')?.click();
}

watch(
  () => responsiveView.value,
  () => {
    handleClose();
  }
);

watch(
  () => menuOpen.value,
  (newVal) => {
    if (!newVal && props.datePickerType) {
      document.body.classList.remove('no-scroll-mobile-sheet-pickers');
    }
  }
);

function inputManual() {
  emits('actionClick', 'inputManual', {});
  handleClose();
}

onClickOutside(togglerRef, onClickOutsideHandler, {
  ignore: [panelRef],
});

onUnmounted(() => {
  if (responsiveView.value && props.datePickerType) {
    document.body.classList.remove('no-scroll-mobile-sheet-pickers');
  }
});

defineExpose({ closeMenu, openMenu, preventClose, menuOpen });
</script>

<template>
  <div
    class="lx-context-container"
    :class="[{ 'lx-selected': menuOpen }, customClass]"
    data-component="lx-drop-down-menu"
    :data-id="id"
    :data-state="dataState"
  >
    <LxPopper
      :placement="placement"
      :offset-skid="offsetSkid"
      :disabled="disabled"
      offset-distance="0"
      :show="menuOpen"
      :fullScreenPanel="datePickerType ? responsiveView : false"
      @curtainTouched="handleClose()"
      @referenceHidden="handleClose(false)"
    >
      <!-- eslint-disable-next-line vuejs-accessibility/interactive-supports-focus -->
      <div
        ref="togglerRef"
        :id="id"
        class="lx-dropdown-toggler"
        role="button"
        aria-haspopup="menu"
        :aria-expanded="menuOpen"
        :aria-controls="panelId"
        :aria-disabled="disabled"
        :tabindex="disabled ? null : tabindex || 0"
        @click="handleTogglerClick"
        @contextmenu="handleTogglerClick"
        @keydown.space.prevent
        @keydown.down.prevent
        @keydown.up.prevent
        @keyup="handleTogglerKeyup"
      >
        <LxActionButton
          v-if="!$slots.default && mainButton"
          :action="mainButton"
          :confirmable="false"
          :omit="['href']"
          :id="`${id}-main-button`"
          :disabled="disabled || mainButton?.disabled"
          kind="ghost"
          variant="icon-only"
          tabindex="-1"
        />
        <slot v-else />
      </div>

      <template #content>
        <!-- eslint-disable-next-line vuejs-accessibility/interactive-supports-focus -->
        <div
          :id="panelId"
          ref="panelRef"
          class="lx-dropdown-panel-wrapper"
          :class="[
            {
              'slide-up-animation': responsiveView && menuOpen && !popperToClose && datePickerType,
            },
            { 'slide-down-animation': responsiveView && popperToClose && datePickerType },
            { 'date-picker-type': datePickerType },
            { [`mode-${datePickerType}`]: datePickerType },
          ]"
          role="menu"
          tabindex="-1"
          :aria-labelledby="id"
          @keydown="handlePanelKeydown"
          @keyup="handlePanelKeyup"
        >
          <div
            v-if="responsiveView && datePickerType"
            class="lx-info-wrapper-responsive-toolbar dropdown-handle-toolbar"
            :class="[
              { 'slide-up-animation': responsiveView && menuOpen && !popperToClose },
              { 'slide-down-animation': responsiveView && popperToClose },
            ]"
          >
            <div class="handle-wrapper-spacer" aria-hidden="true"></div>

            <div
              class="handle-wrapper"
              @click.stop
              @mousedown="handleDragStart"
              @touchstart="handleDragStart"
            >
              <LxIcon class="handle-icon" value="handle" />
              <LxButton
                v-if="
                  datePickerType !== 'month' &&
                  datePickerType !== 'month-year' &&
                  datePickerType !== 'quarters'
                "
                :label="displayTexts.inputManual"
                kind="ghost"
                @click="inputManual"
              />
            </div>

            <LxButton
              kind="ghost"
              icon="chevron-down"
              variant="icon-only"
              :label="displayTexts.bottomSheetClose"
              @click="closeMenu()"
            />
          </div>
          <div
            v-if="$slots.clickSafePanel"
            ref="wrapperPanelRef"
            class="lx-dropdown-panel lx-region-component"
          >
            <div
              v-for="(group, groupName) in groupedItems"
              :key="groupName"
              class="lx-button-set lx-dropdown-menu-group"
              role="group"
              :aria-labelledby="getGroupLabel(groupName) ? `${id}-${groupName}-group` : null"
            >
              <div
                v-if="getGroupLabel(groupName)"
                :id="`${id}-${groupName}-group`"
                v-tooltip="getGroupLabel(groupName)"
                class="lx-label"
              >
                {{ getGroupLabel(groupName) }}
              </div>
              <template v-for="(action, index) in group" :key="action?.id">
                <div
                  v-if="groupMap[groupName]?.kind === 'tags' && index === 0"
                  class="lx-dropdown-menu-tag-wrapper"
                >
                  <LxValuePicker
                    role="menuitem"
                    v-model="group[0].value"
                    :items="group"
                    variant="tags-custom"
                    selectionKind="single"
                    :standalone="false"
                    :id="`${id}-${groupName}`"
                    @update:modelValue="
                      (newValue) => {
                        handleActionClick(groupName, { value: newValue });
                      }
                    "
                    @click="preventClose"
                  >
                    <template #customItem="{ icon, name, label, iconSet }">
                      <div class="lx-dropdown-menu-tag-content-wrapper">
                        <LxIcon v-if="icon" :value="icon" :iconSet="iconSet" />
                        <div class="lx-dropdown-menu-tag-label">
                          {{ name || label }}
                        </div>
                      </div>
                    </template>
                  </LxValuePicker>
                </div>
                <!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events -->
                <div
                  v-else-if="action?.kind === 'toggle'"
                  class="lx-dropdown-menu-toggle-wrapper"
                  @click="toggleAction"
                >
                  <label
                    class="lx-dropdown-toggle-label"
                    :id="`${getActionDomId(action)}-label`"
                    :for="getActionDomId(action)"
                    aria-hidden="true"
                    @click.stop
                  >
                    <span class="lx-dropdown-toggle-label-text">
                      {{ action?.name || action?.label }}
                    </span>
                    <LxKeyTip
                      v-if="shownHotkey(action)"
                      :value="shownHotkey(action)"
                      class="lx-dropdown-toggle-key-tip"
                    />
                  </label>
                  <LxToggle
                    role="menuitem"
                    :id="getActionDomId(action)"
                    :label="action?.name || action?.label"
                    :disabled="action?.disabled"
                    v-model="action.value"
                    :texts="action?.texts"
                    :tooltip="action?.title"
                    :size="isTouchSensitive ? 'm' : 's'"
                    @update:modelValue="
                      (newValue) => {
                        handleActionClick(action?.id, { value: newValue });
                      }
                    "
                    @click="preventClose"
                  />
                </div>
                <div
                  v-else-if="groupMap[groupName]?.kind !== 'tags'"
                  class="lx-dropdown-menu-button"
                >
                  <LxActionButton
                    :action="action"
                    :omit="['variant']"
                    :id="getActionDomId(action)"
                    kind="menuitem"
                    :href="action?.href || action?.to"
                    @click="handleActionClick(action?.id)"
                  />
                  <LxIcon
                    v-if="action?.active"
                    customClass="lx-popover-item-checkmark"
                    value="tick"
                  />
                </div>
              </template>
            </div>
            <div v-if="responsiveView && datePickerType">
              <slot name="clickSafePanel" />
            </div>
            <slot v-else name="clickSafePanel" />
          </div>
          <!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events -->
          <div
            v-if="$slots.panel || (actionDefinitions?.length > 0 && !$slots.clickSafePanel)"
            class="lx-dropdown-panel lx-region-component"
            ref="wrapperPanelRef"
            @click="closeMenu"
          >
            <div
              v-for="(group, groupName) in groupedItems"
              :key="groupName"
              class="lx-button-set lx-dropdown-menu-group"
              :class="[
                { 'lx-dropdown-menu-no-panel': !$slots.panel && actionDefinitions?.length > 0 },
              ]"
              role="group"
              :aria-labelledby="getGroupLabel(groupName) ? `${id}-${groupName}-group` : null"
            >
              <div
                v-if="getGroupLabel(groupName)"
                :id="`${id}-${groupName}-group`"
                v-tooltip="getGroupLabel(groupName)"
                class="lx-label"
              >
                {{ getGroupLabel(groupName) }}
              </div>
              <template v-for="(action, index) in group" :key="action?.id">
                <div
                  v-if="groupMap[groupName]?.kind === 'tags' && index === 0"
                  class="lx-dropdown-menu-tag-wrapper"
                >
                  <LxValuePicker
                    v-model="group[0].value"
                    :items="group"
                    variant="tags-custom"
                    selectionKind="single"
                    :standalone="false"
                    :id="`${id}-${groupName}`"
                    @update:modelValue="
                      (newValue) => {
                        handleActionClick(groupName, { value: newValue });
                      }
                    "
                    @click="preventClose"
                  >
                    <template #customItem="{ icon, name, label, iconSet }">
                      <div class="lx-dropdown-menu-tag-content-wrapper">
                        <LxIcon v-if="icon" :value="icon" :iconSet="iconSet" />
                        <div class="lx-dropdown-menu-tag-label">
                          {{ name || label }}
                        </div>
                      </div>
                    </template>
                  </LxValuePicker>
                </div>
                <!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events -->
                <div
                  v-else-if="action?.kind === 'toggle'"
                  class="lx-dropdown-menu-toggle-wrapper"
                  @click="toggleAction"
                >
                  <label
                    class="lx-dropdown-toggle-label"
                    :id="`${getActionDomId(action)}-label`"
                    :for="getActionDomId(action)"
                    aria-hidden="true"
                    @click.stop
                  >
                    <span class="lx-dropdown-toggle-label-text">
                      {{ action?.name || action?.label }}
                    </span>
                    <LxKeyTip
                      v-if="shownHotkey(action)"
                      :value="shownHotkey(action)"
                      class="lx-dropdown-toggle-key-tip"
                    />
                  </label>
                  <LxToggle
                    role="menuitem"
                    :id="getActionDomId(action)"
                    :label="action?.name || action?.label"
                    :disabled="action?.disabled"
                    v-model="action.value"
                    :texts="action?.texts"
                    :tooltip="action?.title"
                    :size="isTouchSensitive ? 'm' : 's'"
                    @update:modelValue="
                      (newValue) => {
                        handleActionClick(action?.id, { value: newValue });
                      }
                    "
                    @click="preventClose"
                  />
                </div>

                <div
                  v-else-if="groupMap[groupName]?.kind !== 'tags'"
                  class="lx-dropdown-menu-button"
                >
                  <LxActionButton
                    :action="action"
                    :omit="['variant']"
                    :id="getActionDomId(action)"
                    kind="menuitem"
                    :href="action?.href || action?.to"
                    :customClass="
                      !action?.customClass && action?.iconColor ? 'has-custom-color' : null
                    "
                    :style="{ '--dropdown-icon-fill': action?.iconColor }"
                    @click="handleActionClick(action?.id, { close: true, event: $event })"
                  />
                  <LxIcon
                    v-if="action?.active"
                    customClass="lx-popover-item-checkmark"
                    value="tick"
                  />
                </div>
              </template>
            </div>

            <slot name="panel" />
          </div>
        </div>
      </template>
    </LxPopper>
    <LxConfirmDialog
      v-if="!parentConfirmationHost"
      ref="confirmDialogRef"
      :id="`${id}-confirm-dialog`"
      :label="pendingConfirmation?.label"
      :destructive="pendingConfirmation?.destructive"
      :kind="pendingConfirmation?.dialogKind"
      :texts="pendingConfirmation?.texts"
      @confirm="confirmationConfirm"
      @close="confirmationClose"
    />
  </div>
</template>
