<script setup>
import { computed, nextTick, onMounted, ref, unref, useSlots, watch } from 'vue';
import useHotkeys, { isHotkeyTarget } from '@/hooks/useHotkeys';
import { useResizeObserver } from '@vueuse/core';
import LxIcon from '@/components/Icon.vue';
import LxLoader from '@/components/Loader.vue';
import LxBadge from '@/components/Badge.vue';
import LxKeyTip from '@/components/KeyTip.vue';
import useLx from '@/hooks/useLx';
import { generateUUID } from '@/utils/stringUtils';
import { getDisplayTexts } from '@/utils/generalUtils';
import { lxDevUtils } from '@/utils';
import { vTooltip } from '@/directives/tooltip';
import { getAriaKeyShortcuts } from '@/utils/hotkeyUtils';

const emits = defineEmits(['click']);

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  label: { type: String, required: true },
  title: { type: String, default: '' },
  busyTooltip: { type: String, default: '' },
  icon: { type: String, default: '' },
  iconSet: { type: String, default: () => useLx().getGlobals()?.iconSet }, // cds, material, brand, phosphor
  iconVariant: { type: String, default: 'default' },
  kind: { type: String, default: 'default' }, // primary, secondary, tertiary, ghost, menuitem
  variant: { type: String, default: 'default' }, // default, icon-only
  destructive: { type: Boolean, default: false },
  href: { type: Object, default: null },
  disabled: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  busy: { type: Boolean, default: false },
  ariaLabel: { type: String, default: null },
  badge: { type: String, default: '' },
  badgeIcon: { type: String, default: null },
  badgeType: { type: String, default: 'default' }, // default, info, success, warning, error
  badgeTitle: {
    type: String,
    default: null,
    validator: (v, p) => {
      // If badge or badgeIcon is non-empty, badgeTitle must be non-empty
      if ((p.badge || p.badgeIcon) && !v) {
        lxDevUtils.logWarn(
          `LxButton [${p.id}]: "badgeTitle" is required when "badge" or "badgeIcon" is provided`,
          useLx().getGlobals()?.environment
        );
        return false;
      }
      return true;
    },
  },
  active: { type: Boolean, default: false },
  tabindex: { type: [Number, String], default: 0 },
  customClass: { type: String, default: '' },
  openInNewTab: { type: Boolean, default: false },
  texts: { type: Object, default: () => ({}) },
  hotkey: { type: [String, Object], default: null }, // hotkey name or custom { name, keys }
  hotkeyDisplayOnly: { type: Boolean, default: false }, // shows the key tip, something else runs it
});

const textsDefault = {
  badgeTypes: {
    default: 'informatīvs paziņojums',
    info: 'informatīvs paziņojums',
    success: 'sekmīgs paziņojums',
    warning: 'brīdinājums',
    error: 'svarīgs paziņojums',
  },
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxButton'));

const labelEl = ref(null);
const overflowCheckTrigger = ref(0);
const buttonRef = ref(null);
const linkRef = ref(null);

const slots = useSlots();

const holdProgress = ref(false);

const click = (e) => {
  if (props.openInNewTab) emits('click', e, true);
  else emits('click', e);
};

const checkOverflow = () => {
  if (props.variant === 'icon-only') return;
  nextTick(() => {
    overflowCheckTrigger.value += 1;
    if (labelEl.value && labelEl.value.scrollWidth === 0) {
      overflowCheckTrigger.value += 1;
    }
  });
};

const isDisabled = computed(() => {
  let ret = false;
  if (props.disabled || props.loading || props.busy) {
    ret = true;
  }
  return ret;
});

const showIcon = computed(() => {
  let ret = false;
  if (props.icon) {
    ret = true;
  }
  return ret;
});

const isIconOnly = computed(() =>
  Boolean(props.variant === 'icon-only' || (!props.label && !slots.default && props.icon))
);

const isTextOnly = computed(() => Boolean((props.label || slots.default) && !props.icon));

const accessibleTitle = computed(() => {
  unref(overflowCheckTrigger);

  let tooltip = props.title;

  const isBusy = props.busy;
  const isBusyWithTooltip = props.busy && props.busyTooltip;

  if (isIconOnly.value) {
    return props.title || props.label;
  }

  if (
    !isBusyWithTooltip &&
    labelEl.value &&
    props.label?.trim() &&
    (!props.title || props.title === props.label)
  ) {
    const { scrollWidth, clientWidth } = labelEl.value;
    if (scrollWidth > clientWidth + 1) {
      return props.label;
    }
    return null;
  }

  if (isBusy) {
    tooltip = props.busyTooltip || tooltip;
  }

  return tooltip;
});

const hotkeys = useHotkeys();
const shownHotkey = computed(() => (hotkeys.enabled.value ? props.hotkey : null));

const isMenuKeyTip = computed(() => Boolean(shownHotkey.value) && props.kind === 'menuitem');

const tooltipBinding = computed(() => ({
  value: accessibleTitle.value,
  hotkey: isDisabled.value || isMenuKeyTip.value ? null : shownHotkey.value,
}));

const ariaKeyShortcuts = computed(() =>
  shownHotkey.value ? getAriaKeyShortcuts(shownHotkey.value) : null
);

const ariaLabelWithBadge = computed(() => {
  if (props.ariaLabel) return props.ariaLabel;

  if (!props.label) return null;

  if (!props.badge && !props.badgeIcon) return props.label;

  const badgeTypeText =
    displayTexts.value.badgeTypes[props.badgeType] || displayTexts.value.badgeTypes.default;

  if (props.badge && props.badge.trim() !== '') {
    if (props.badgeType === 'default') {
      return props.badgeTitle
        ? `${props.label} (${props.badgeTitle}: ${props.badge})`
        : `${props.label} (${props.badge})`;
    }
    return props.badgeTitle
      ? `${props.label} (${badgeTypeText}, ${props.badgeTitle}: ${props.badge})`
      : `${props.label} (${badgeTypeText}, ${props.badge})`;
  }
  return `${props.label} (${badgeTypeText})`;
});

function focus() {
  buttonRef.value?.focus();
}

function scrollIntoView({
  behavior = 'auto',
  block = 'start',
  container = 'all',
  inline = 'nearest',
}) {
  buttonRef.value?.scrollIntoView({
    behavior,
    block,
    container,
    inline,
  });
}

function getElement() {
  return buttonRef.value ?? linkRef.value?.$el ?? null;
}

// LxDropDownMenu runs menu item hotkeys
const ownHotkey = computed(() =>
  props.kind === 'menuitem' || props.hotkeyDisplayOnly ? null : props.hotkey
);
const ownHotkeyName = computed(() =>
  typeof ownHotkey.value === 'string' ? ownHotkey.value : ownHotkey.value?.name
);

watch(
  [ownHotkey, () => props.label],
  ([hotkey, label], _, onCleanup) => {
    if (!ownHotkeyName.value) return;
    const definition = typeof hotkey === 'string' ? { name: hotkey } : hotkey;
    onCleanup(hotkeys.register({ label, ...definition, target: getElement }));
  },
  { immediate: true }
);

// Separate from the label, so a label change does not move the listener behind later ones
watch(
  ownHotkeyName,
  (name, _, onCleanup) => {
    if (!name) return;
    onCleanup(
      hotkeys.on(name, (detail) => {
        const el = getElement();
        if (detail.handled || isDisabled.value || !isHotkeyTarget(el)) return;
        // eslint-disable-next-line no-param-reassign
        detail.handled = true;
        el.click();
      })
    );
  },
  { immediate: true }
);

watch([() => props.label, () => props.variant], checkOverflow, { flush: 'post' });

useResizeObserver(labelEl, () => {
  overflowCheckTrigger.value += 1;
});

onMounted(() => {
  checkOverflow();
});

defineOptions({ inheritAttrs: false });

defineExpose({ focus, scrollIntoView, getElement, holdProgress });
</script>
<template>
  <button
    v-if="!href"
    :id="id"
    ref="buttonRef"
    type="button"
    class="lx-button"
    :class="[
      { 'lx-button-secondary': kind === 'secondary' },
      { 'lx-button-tertiary': kind === 'tertiary' },
      { 'lx-button-ghost': kind === 'ghost' },
      { 'lx-busy': busy },
      { 'lx-button-icon-only': isIconOnly },
      { 'lx-button-text-only': isTextOnly },
      { 'lx-destructive': destructive },
      { 'lx-active': active },
      { 'lx-disabled': isDisabled },
      customClass,
    ]"
    v-tooltip="tooltipBinding"
    :disabled="isDisabled"
    :aria-disabled="isDisabled"
    :aria-pressed="active ? active : null"
    :aria-label="ariaLabelWithBadge"
    :aria-keyshortcuts="ariaKeyShortcuts"
    :aria-busy="busy || loading"
    :aria-describedby="accessibleTitle ? `${id}-description` : null"
    :tabindex="tabindex"
    :role="kind === 'menuitem' ? 'menuitem' : null"
    v-bind="$attrs"
    data-component="lx-button"
    @click="click"
    @keydown.enter.stop.prevent="() => null"
    @keyup.enter.stop.prevent="click"
  >
    <div class="lx-button-content-wrapper">
      <template v-if="showIcon || busy">
        <LxIcon
          v-if="showIcon"
          v-show="!busy"
          :value="icon"
          :icon-set="iconSet"
          :variant="iconVariant"
          :title="accessibleTitle"
          :meaningful="isIconOnly"
          class="lx-button-icon"
        />
        <div class="lx-loader-container" v-if="busy">
          <LxLoader :loading="true" size="s" />
        </div>
        <div class="lx-loader-container lx-button-hold-loader" v-else-if="holdProgress">
          <LxLoader kind="progress" size="s" :ariaHidden="true" />
        </div>
      </template>
      <div v-if="!showIcon && !busy"></div>
      <div
        class="lx-button-content"
        v-if="variant !== 'icon-only' && (label?.trim() || $slots.default)"
      >
        <span v-if="label" ref="labelEl" class="lx-button-label">{{ label }}</span>
        <LxKeyTip v-if="isMenuKeyTip" :value="hotkey" class="lx-button-key-tip" />
      </div>

      <LxBadge
        :icon="badgeIcon"
        :icon-set="iconSet"
        :value="badge"
        :tooltip="badgeTitle"
        :class="[
          { 'lx-badge-info': badgeType === 'info' },
          { 'lx-badge-success': badgeType === 'success' },
          { 'lx-badge-warning': badgeType === 'warning' },
          { 'lx-badge-error': badgeType === 'error' },
        ]"
      />
    </div>
  </button>

  <router-link
    :id="id"
    ref="linkRef"
    v-if="href"
    :to="isDisabled ? {} : href"
    class="lx-button"
    :class="[
      { 'lx-button-secondary': kind === 'secondary' },
      { 'lx-button-tertiary': kind === 'tertiary' },
      { 'lx-button-ghost': kind === 'ghost' },
      { 'lx-button-icon-only': isIconOnly },
      { 'lx-button-text-only': isTextOnly },
      { 'lx-destructive': destructive },
      { 'lx-active': active },
      { 'lx-disabled': isDisabled },
      customClass,
    ]"
    @click="click"
    v-tooltip="tooltipBinding"
    :tabindex="tabindex"
    :aria-busy="busy || loading"
    :aria-label="ariaLabelWithBadge"
    :aria-keyshortcuts="ariaKeyShortcuts"
    :aria-describedby="accessibleTitle ? `${id}-description` : null"
    :target="openInNewTab ? '_blank' : null"
    v-bind="$attrs"
    data-component="lx-button"
  >
    <div class="lx-button-content-wrapper">
      <template v-if="showIcon || busy">
        <LxIcon
          v-if="showIcon"
          v-show="!busy"
          :value="icon"
          :icon-set="iconSet"
          :variant="iconVariant"
          :title="accessibleTitle"
          :meaningful="isIconOnly"
          class="lx-button-icon"
        />
        <div class="lx-loader-container" v-if="busy">
          <LxLoader :loading="true" size="s" />
        </div>
      </template>
      <div
        class="lx-button-content"
        v-if="variant !== 'icon-only' && (label?.trim() || $slots.default)"
      >
        <span v-if="label" ref="labelEl" class="lx-button-label">{{ label }}</span>
        <LxKeyTip v-if="isMenuKeyTip" :value="hotkey" class="lx-button-key-tip" />
      </div>

      <LxBadge
        :icon="badgeIcon"
        :icon-set="iconSet"
        :value="badge"
        :class="[
          { 'lx-badge-info': badgeType === 'info' },
          { 'lx-badge-success': badgeType === 'success' },
          { 'lx-badge-warning': badgeType === 'warning' },
          { 'lx-badge-error': badgeType === 'error' },
        ]"
      />
    </div>
  </router-link>
  <div class="lx-invisible" aria-live="polite" v-if="props.busy">{{ props.busyTooltip }}</div>
  <p :id="`${id}-description`" class="lx-invisible" v-if="accessibleTitle">
    {{ accessibleTitle }}
  </p>
</template>
