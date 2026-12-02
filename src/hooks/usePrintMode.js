import { readonly, ref } from 'vue';

// A4 width minus the 64px print margins
export const PRINT_AREA_WIDTH_REM = 41.6;

const isPrinting = ref(false);
const isPrintingReadonly = readonly(isPrinting);
let isObserved = false;

// Chrome fires `afterprint` while the preview is open and redraws it on settings changes, so print ends on the next page use
const PAGE_USE_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'];

function stopPrintingOnPageUse() {
  PAGE_USE_EVENTS.forEach((type) =>
    globalThis.removeEventListener(type, stopPrintingOnPageUse, true)
  );
  isPrinting.value = false;
}

function startPrinting() {
  PAGE_USE_EVENTS.forEach((type) =>
    globalThis.removeEventListener(type, stopPrintingOnPageUse, true)
  );
  isPrinting.value = true;
}

function endPrinting() {
  if (!isPrinting.value) return;
  PAGE_USE_EVENTS.forEach((type) =>
    globalThis.addEventListener(type, stopPrintingOnPageUse, { capture: true, passive: true })
  );
}

function startObserver() {
  if (isObserved || !globalThis.matchMedia) return;
  isObserved = true;

  const mediaQuery = globalThis.matchMedia('print');
  isPrinting.value = mediaQuery.matches;
  mediaQuery.addEventListener('change', (e) => (e.matches ? startPrinting() : endPrinting()));
  // Safari does not fire `change` on the print media query
  globalThis.addEventListener('beforeprint', startPrinting);
  globalThis.addEventListener('afterprint', endPrinting);
}

export default function usePrintMode() {
  startObserver();
  return isPrintingReadonly;
}
