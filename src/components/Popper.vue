<script setup>
import { computed, inject, onMounted, ref, watch } from 'vue';
import { useFloating, flip, shift, arrow, offset, size, autoUpdate } from '@floating-ui/vue';
import { generateUUID } from '@/utils/stringUtils';
import { useLayoutInfo } from '@/hooks/useLayoutInfo';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  placement: { type: String, default: 'bottom' },
  offsetDistance: { type: String, default: '12' },
  offsetSkid: { type: String, default: '0' },
  disabled: { type: Boolean, default: false },
  arrowPointer: { type: Boolean, default: false },
  panelClass: { type: String, default: '' },
  arrowPadding: { type: String, default: '5' },
  content: { type: String, default: null },
  show: { type: Boolean, default: null },
  locked: { type: Boolean, default: false },
  clientPosition: { type: Object, default: null },
  fullScreenPanel: { type: Boolean, default: false },
});

const emits = defineEmits(['update:placement', 'curtainTouched', 'referenceHidden']);

const reference = ref(null);
const floating = ref(null);
const floatingArrow = ref(null);
const isReferenceVisible = ref(false);
const wasReferenceVisibleBelowHeader = ref(false);
const referenceRect = ref(null);

const { shellKind, headerOverallHeight, isHeaderSticky, navWidth } = useLayoutInfo();

// Automatically detect if inside higher context
const insideHeader = inject('insideHeader', ref(false));
const insideNavBar = inject('insideNavBar', ref(false));
// A reference inside the nav cannot slide under it, and a widening nav would close the popper
const leftSafeZoneBorder = computed(() => (insideNavBar.value ? 0 : Number(navWidth.value) || 0));
const insideModal = inject('insideModal', ref(false));
const insideFullscreenOverlay = inject('insideFullscreenOverlay', ref(false));

const needsHighZ = computed(
  () =>
    insideModal.value || insideFullscreenOverlay.value || insideHeader.value || insideNavBar.value
);

const basePlacement = computed(() => {
  switch (props.placement) {
    case 'auto':
      return 'bottom';
    case 'auto-start':
      return 'bottom-start';
    case 'auto-end':
      return 'bottom-end';
    default:
      return props.placement;
  }
});

const fallbackPlacements = computed(() => {
  switch (props.placement) {
    case 'auto':
      return ['top', 'right', 'left'];
    case 'auto-start':
      return ['top-start', 'right-start', 'left-start'];
    case 'auto-end':
      return ['top-end', 'right-end', 'left-end'];
    case 'top':
      return ['bottom'];
    case 'top-start':
      return ['bottom-start'];
    case 'top-end':
      return ['bottom-end'];
    case 'bottom':
      return ['top'];
    case 'bottom-start':
      return ['top-start'];
    case 'bottom-end':
      return ['top-end'];
    case 'right':
      return ['left'];
    case 'right-start':
      return ['left-start'];
    case 'right-end':
      return ['left-end'];
    case 'left':
      return ['right'];
    case 'left-start':
      return ['right-start'];
    case 'left-end':
      return ['right-end'];
    default:
      return [];
  }
});

const middleware = computed(() => {
  const middlewares = [
    flip({
      mainAxis: !props.locked,
      crossAxis: !props.locked,
      // @ts-ignore
      fallbackPlacements: fallbackPlacements.value,
    }),
    shift({ padding: 16 }),
  ];

  // Nav-bar only: expose available height so the panel caps to it and scrolls instead of overflowing off-screen.
  if (insideNavBar.value && !props.fullScreenPanel && !props.clientPosition) {
    middlewares.push(
      size({
        padding: 16,
        apply({ availableHeight, elements }) {
          // Floor to keep the value stable and avoid an autoUpdate/ResizeObserver relayout loop.
          const h = Math.max(0, Math.floor(availableHeight));
          elements.floating.style.setProperty('--lx-popper-available-height', `${h}px`);
        },
      })
    );
  }

  middlewares.push(
    arrow({
      element: floatingArrow,
      padding: Number(props.arrowPadding),
    }),
    offset({
      mainAxis: Number(props.offsetDistance),
      crossAxis: Number(props.offsetSkid),
    })
  );

  return middlewares;
});

function setReferenceVisibility() {
  const element = reference.value;

  if (!element) {
    referenceRect.value = null;
    isReferenceVisible.value = false;
    return;
  }

  const rect = element.getBoundingClientRect();
  referenceRect.value = rect;
  const viewportWidth = globalThis.innerWidth || document.documentElement.clientWidth;
  const viewportHeight = globalThis.innerHeight || document.documentElement.clientHeight;
  const headerAutoCloseEnabled = viewportHeight >= 500;
  const hasPublicTopSafeZone = shellKind.value === 'public' || shellKind.value === 'latvijalv';
  const safeZoneBorder =
    headerAutoCloseEnabled && (isHeaderSticky.value || hasPublicTopSafeZone)
      ? Number(headerOverallHeight.value)
      : 0;
  const leftSafeZone = leftSafeZoneBorder.value;
  const isFullyPastSafeZone = rect.bottom <= safeZoneBorder;
  const isFullyPastLeftSafeZone = leftSafeZone > 0 && rect.right <= leftSafeZone;

  const nextIsReferenceVisible =
    !isFullyPastSafeZone &&
    !isFullyPastLeftSafeZone &&
    rect.bottom > safeZoneBorder &&
    rect.right > 0 &&
    rect.top < viewportHeight &&
    rect.left < viewportWidth;

  isReferenceVisible.value = nextIsReferenceVisible;

  if (props.show && nextIsReferenceVisible) {
    wasReferenceVisibleBelowHeader.value = true;
  }

  if (
    props.show &&
    wasReferenceVisibleBelowHeader.value &&
    (isFullyPastSafeZone || isFullyPastLeftSafeZone)
  ) {
    emits('referenceHidden');
  }
}

watch(
  () => props.show,
  (show) => {
    if (!show) {
      wasReferenceVisibleBelowHeader.value = false;
    }
  }
);

const {
  floatingStyles: defaultFloatingStyles,
  middlewareData,
  placement: plc,
  update,
} = useFloating(reference, floating, {
  strategy: 'fixed',
  // @ts-ignore
  placement: basePlacement,
  middleware,
  whileElementsMounted(referenceElement, floatingElement, updatePosition) {
    return autoUpdate(referenceElement, floatingElement, () => {
      setReferenceVisibility();
      updatePosition();
    });
  },
});

// Manually calculate floating styles if clientPosition is provided
const floatingStyles = computed(() => {
  if (props.clientPosition) {
    const viewportWidth = globalThis.innerWidth;
    const viewportHeight = globalThis.innerHeight;

    const popperWidth = floating.value?.offsetWidth || 0;
    const popperHeight = floating.value?.offsetHeight || 0;

    const adjustedX = Math.min(Math.max(props.clientPosition.x, 0), viewportWidth - popperWidth);
    const adjustedY = Math.min(Math.max(props.clientPosition.y, 0), viewportHeight - popperHeight);

    return /** @type {import('vue').CSSProperties} */ ({
      position: 'fixed',
      left: `${adjustedX}px`,
      top: `${adjustedY}px`,
    });
  }
  if (props.fullScreenPanel) {
    return /** @type {import('vue').CSSProperties} */ ({
      position: 'fixed',
      left: '0px',
      bottom: '0px',
    });
  }
  return defaultFloatingStyles.value;
});

watch(
  () => props.placement,
  () => {
    update();
  }
);

watch(plc, (newPlacement) => {
  emits('update:placement', newPlacement);
});

onMounted(() => {
  emits('update:placement', basePlacement.value);
  setReferenceVisibility();
});

function emitCurtainTouched() {
  emits('curtainTouched');
}
</script>

<template>
  <div :id="id" ref="reference" class="popper-wrapper">
    <slot :is-reference-visible="isReferenceVisible" />
    <Teleport to="#poppers" v-if="show && !disabled">
      <div
        v-if="show && !disabled"
        ref="floating"
        :style="floatingStyles"
        class="popper"
        :class="[
          panelClass,
          { 'higher-z-index': needsHighZ },
          { 'inside-nav-bar': insideNavBar },
          {
            'fullscreen-popper': props.fullScreenPanel,
          },
        ]"
      >
        <slot v-if="$slots.content" name="content" />
        <p v-else-if="content" class="lx-simple-popper-content">{{ content }}</p>

        <div
          v-if="arrowPointer"
          ref="floatingArrow"
          class="popper-floating-arrow"
          :style="{
            position: 'absolute',
            left: plc.startsWith('right')
              ? '-5px'
              : plc.startsWith('left')
                ? 'auto'
                : middlewareData.arrow?.x != null
                  ? `${middlewareData.arrow.x - Number(props.offsetSkid)}px`
                  : '',
            right: plc.startsWith('left') ? '-5px' : '',
            top: plc.startsWith('top')
              ? 'auto'
              : plc.startsWith('bottom')
                ? '-5px'
                : middlewareData.arrow?.y != null
                  ? `${middlewareData.arrow.y}px`
                  : '',
            bottom: plc.startsWith('top') ? '-5px' : '',
          }"
        />
      </div>
      <div
        v-if="props.fullScreenPanel"
        class="lx-curtain popper-curtain"
        :class="[{ 'higher-z-index': needsHighZ }]"
        @touchstart.prevent="emitCurtainTouched"
      ></div>
    </Teleport>
  </div>
</template>
