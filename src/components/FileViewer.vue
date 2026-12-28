<script setup>
/* eslint-disable no-await-in-loop */
import { ref, computed, shallowRef, watch, nextTick, onMounted, onUnmounted, provide } from 'vue';
import { useWindowSize, useMutationObserver } from '@vueuse/core';
import { getDisplayTexts, isDefined } from '@/utils/generalUtils';
import LxToolbar from '@/components/Toolbar.vue';
import LxButton from '@/components/Button.vue';
import LxLoader from '@/components/Loader.vue';
import LxTextInput from '@/components/TextInput.vue';
import LxRichTextDisplay from '@/components/RichTextDisplay.vue';
import { generateUUID, isValidFileName } from '@/utils/stringUtils';
import LxEmptyState from '@/components/EmptyState.vue';
import { lxDevUtils } from '@/utils';
import useLx from '@/hooks/useLx';
import { MIME_TYPES } from '@/constants';
import { loadLibrary } from '@/utils/libLoader';
import { createBuiltInGroups } from '@/utils/actionDefinitionsUtils';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  modelValue: { type: String, default: null },
  scrollable: { type: Boolean, default: false },
  width: { type: String, default: 'auto' }, // e.g. 'auto', '100%', '100px', 30rem', '50vw'... (any css value, recommended for images and .MD)
  height: { type: String, default: 'auto' }, // e.g. 'auto', '100%', '100px', '30rem', '50vw'... (any css value, recommended for images and .MD)
  fileName: { type: String, default: null },
  showPrintButton: { type: Boolean, default: false },
  showFullScreenButton: { type: Boolean, default: true },
  primaryDownloadButton: { type: Boolean, default: false },
  stickyToolbar: { type: Boolean, default: true },
  zoom: { type: Number, default: null }, //  50, 75, 100, 125, 150, 175, 200, 250, 300
  /** @description PDF page to show; applied when a file is loaded and whenever it changes; clamped to the document's page range */
  page: { type: Number, default: 1 },
  downloadType: { type: String, default: 'default' }, // "default" - component will start download, "emit" - component will emit download event
  actionDefinitions: { type: Array, default: () => [] },
  actionGroupDefinitions: { type: Array, default: null },
  texts: { type: Object, default: () => ({}) },
  /** @description list of mime types that should load they library on component initialization, useful when you already know that you will use pdf viewer and want to load it as soon as possible */
  preloadLibs: { type: Array, default: () => [] },
});

const textsDefault = {
  zoomIn: 'Pietuvināt',
  zoomOut: 'Attālināt',
  expand: 'Izvērst',
  collapse: 'Samazināt',
  download: 'Lejupielādēt',
  print: 'Printēt',
  fitToHeight: 'Pielāgot augstumam',
  fitToWidth: 'Pielāgot platumam',
  goToPage: 'Pāriet uz norādīto lapu',
  prevPage: 'Pāriet uz iepriekšējo lapu',
  nextPage: 'Pāriet uz nākamo lapu',
  firstPage: 'Pāriet uz pirmo lapu',
  lastPage: 'Pāriet uz pēdējo lapu',
  inputTooltip: 'Ievadīt lapaspusi',
  invalidFileUploadedLabel: 'Nav augšupielādēta datne apskatei',
  invalidFileUploadedDescription: 'Augšupielādējiet datni',
  grabToScrollFalse: 'Iespējot ritināšanu',
  grabToScrollTrue: 'Atspējot ritināšanu',
  overflowMenu: 'Atvērt papildu iespējas',
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxFileViewer'));

const imgCanvasRef = ref(null);
let observer = null;
let resizeObserver = null;
// Called in scrollable mode once a page canvas has its final size, before its content is drawn
let onScrollablePageSized = null;
const scale = ref(1.25);
const imgScale = ref(1);
const fontSizeScale = ref(1);

const binaryText = ref();
const pdf = shallowRef(null);
const canvas = ref(null);
const canvasArray = ref([]);
const currentPage = ref(1);
const inputPage = ref(currentPage.value);
const totalPages = ref(0);
const isFileUploaded = ref(false);
const showPdf = ref(false);
const isExpanded = shallowRef(false);
const isPageRendering = ref(false);
const allPagesRendered = ref(false);
const isZooming = ref(false);
const isNavigating = ref(false);
const showInput = ref(false);
const pageInputWrapper = ref(null);
const originalImageSize = ref(null);
const dragToScrollMode = ref(true);
const isDragging = ref(false);
const startX = ref(0);
const startY = ref(0);
const scrollLeft = ref(0);
const scrollTopRef = ref(0);
const fitType = ref(null);

const binaryWrapper = ref(null);
const imageWrapper = ref(null);
const canvasWrapper = ref(null);
const pdfWrapper = ref(null);
const printInProgress = ref(false);
const isLoadingPdf = ref(false);
const resizeActive = ref(false);

const downloadInProgress = ref(false);

const inputRef = ref(null);

const windowSize = useWindowSize();

const MAX_ZOOM = {
  pdf: 3,
  img: 5,
  font: 3,
};
const MIN_ZOOM = {
  pdf: 0.5,
  img: 0.1,
  font: 0.1,
};

const ZOOM_LEVELS = [50, 75, 100, 125, 150, 175, 200, 250, 300];

const pdfjsLib = shallowRef(null);
const loadingPdfjs = ref(false);

const emits = defineEmits(['download', 'actionClick', 'hotkeyToggle']);

async function loadPdfLib() {
  if (!pdfjsLib.value) {
    loadingPdfjs.value = true;
    const pdfjs = await loadLibrary('pdfjs');
    pdfjsLib.value = pdfjs;
  }
  loadingPdfjs.value = false;
  return pdfjsLib.value;
}

const supportedFileType = computed(() => {
  if (props.modelValue) {
    const trimmedValue = props.modelValue?.split(',')[0]?.split(':')[1]?.split(';')[0];
    if (!trimmedValue) return null;

    switch (trimmedValue) {
      case MIME_TYPES.PDF:
        return 'PDF';
      case 'image/jpeg':
      case 'image/jpg':
      case 'image/png':
      case 'image/gif':
      case 'image/bmp':
      case 'image/tiff':
      case 'image/heic':
      case 'image/heif':
      case 'image/webp':
      case 'image/jfif':
      case 'image/png_file':
      case 'image/exif':
      case 'image/iptc':
      case 'image/xmp':
      case 'image/icc':
      case 'image/mpf':
      case 'image/avif':
      case 'image/photoshop':
      case 'image/thumbnail':
        return 'Image';
      case 'image/svg+xml':
        return 'SVG';
      case MIME_TYPES.Binary:
      case 'text/markdown':
        return 'Binary';
      default:
        return null;
    }
  }
  return '';
});

function debounce(func, delay) {
  let timer;
  return function debounced(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      func.apply(this, args);
    }, delay);
  };
}

const rootMargin = computed(() => {
  // Dynamically calculate the combined height of lx-header, navigation, and toolbar
  const header = document.querySelector('.lx-header');
  const headerDigives = document.querySelector('.lx-header-digives');
  const navigation = document.querySelector('.lx-nav-panel');
  const toolbar = document.querySelector('.lx-component-toolbar');
  const publicMode = document.querySelector('.lx-layout-public');

  const headerHeight = header ? header.offsetHeight : 0;
  const headerDigivesHeight = headerDigives ? headerDigives.offsetHeight : 0;
  const navigationHeight =
    navigation && publicMode && navigation.style.display !== 'none' ? navigation.offsetHeight : 0;
  const toolbarHeight = toolbar ? toolbar.offsetHeight : 0;

  const elemHeigh = canvasArray.value[0].clientHeight || 0;

  const totalOffsetTopHeight = isExpanded.value
    ? 0
    : (headerDigivesHeight || headerHeight) + navigationHeight + toolbarHeight;

  const viewportHeight = globalThis.innerHeight;
  const correction = 50;

  const totalOffsetBottomHeight = Math.abs(
    viewportHeight - totalOffsetTopHeight - elemHeigh - correction
  );

  if (scale.value <= 1) {
    return `-${totalOffsetTopHeight}px 0px -${totalOffsetBottomHeight}px 0px`;
  }

  return '0px 0px 0px 0px';
});

function setupIntersectionObserver() {
  if (!props.scrollable) return;

  setTimeout(() => {
    const rootElement = document.querySelector('.lx-pdf-wrapper');
    const canvasElement = document.querySelector('.pdf-canvas');

    if (!rootElement || !canvasElement || !canvasArray.value.length) {
      return;
    }

    if (observer) {
      observer.disconnect();
    }

    // Check if the container is scrollable
    const isScrollable = rootElement.scrollHeight > rootElement.clientHeight;

    const options = {
      root: isScrollable ? rootElement : null, // Use the container if scrollable, otherwise viewport
      threshold: Array.from({ length: 21 }, (_, i) => i / 20), // Dense thresholds so the callback fires often as pages slide through
      rootMargin: rootMargin.value,
    };

    // Latest visible area per observed canvas; persists across this observer's callbacks
    const visibleByElement = new Map();
    canvasArray.value.forEach((el) => visibleByElement.set(el, 0));

    // If the container is scrollable, observe the container
    observer = new IntersectionObserver((entries) => {
      if (isNavigating.value) return; // Block observer updates during navigation

      // Update every entry in the batch (pages leaving report area 0)
      entries.forEach((entry) => {
        const r = entry.intersectionRect;
        visibleByElement.set(entry.target, entry.isIntersecting ? r.width * r.height : 0);
      });

      // Pick the most-visible page; strict '>' over DOM order keeps the topmost on ties
      let bestEl = null;
      let bestVisible = 0;
      canvasArray.value.forEach((el) => {
        const v = visibleByElement.get(el) ?? 0;
        if (v > bestVisible) {
          bestVisible = v;
          bestEl = el;
        }
      });

      if (bestEl && bestVisible > 0) {
        const pageNumber = canvasArray.value.indexOf(bestEl) + 1;
        if (pageNumber !== currentPage.value) {
          currentPage.value = pageNumber;
          inputPage.value = pageNumber;
        }
      }
    }, options);

    canvasArray.value.forEach((canvasElementArg) => {
      observer.observe(canvasElementArg);
    });
  }, 500);
}

function disconnectObserver() {
  if (observer) {
    observer.disconnect();
  }
}

function drawImage(providedScale) {
  const imgCanvas = imgCanvasRef.value;
  if (!imgCanvas) return;
  const ctx = imgCanvas.getContext('2d');
  if (supportedFileType.value === 'SVG') {
    // Handle SVG separately
    fetch(props.modelValue)
      .then((response) => response.text())
      .then((svgText) => {
        const svgImg = new Image();
        svgImg.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`;

        svgImg.onload = () => {
          // Ensure the SVG has width and height attributes
          const parser = new DOMParser();
          const svgDoc = parser.parseFromString(svgText, 'image/svg+xml');
          const svgElement = svgDoc.documentElement;
          const width = svgElement.getAttribute('width') || svgElement.viewBox.baseVal.width;
          const height = svgElement.getAttribute('height') || svgElement.viewBox.baseVal.height;

          originalImageSize.value = {
            width: Number.parseFloat(width),
            height: Number.parseFloat(height),
          };
          const newWidth = Number.parseFloat(width) * providedScale;
          const newHeight = Number.parseFloat(height) * providedScale;
          imgCanvas.width = newWidth;
          imgCanvas.height = newHeight;
          ctx.clearRect(0, 0, imgCanvas.width, imgCanvas.height);
          ctx.drawImage(svgImg, 0, 0, newWidth, newHeight);
        };
      })
      .catch((error) => {
        lxDevUtils.logError(
          `LxFileViewer [${props.id}]: Error loading SVG file: ${error}`,
          useLx().getGlobals()?.environment
        );
      });
  } else {
    // Handle other image types
    const img = new Image();
    img.src = props.modelValue;

    img.onload = () => {
      originalImageSize.value = { width: img.width, height: img.height };
      const newWidth = img.width * providedScale;
      const newHeight = img.height * providedScale;
      imgCanvas.width = newWidth;
      imgCanvas.height = newHeight;
      ctx.clearRect(0, 0, imgCanvas.width, imgCanvas.height);
      ctx.drawImage(img, 0, 0, newWidth, newHeight);
    };
  }
}

function clearImgCanvas() {
  const imgCanvas = imgCanvasRef.value;
  const ctx = imgCanvas?.getContext('2d');
  ctx?.clearRect(0, 0, imgCanvas.width, imgCanvas.height);
}

function startDragging(event) {
  if (!dragToScrollMode.value) return;
  isDragging.value = true;
  startX.value = event.pageX - imgCanvasRef.value.offsetLeft;
  startY.value = event.pageY - imgCanvasRef.value.offsetTop;
  scrollLeft.value = imgCanvasRef.value.parentElement.scrollLeft;
  scrollTopRef.value = imgCanvasRef.value.parentElement.scrollTop;
}

function drag(event) {
  if (!isDragging.value) return;
  event.preventDefault();
  const x = event.pageX - imgCanvasRef.value.offsetLeft;
  const y = event.pageY - imgCanvasRef.value.offsetTop;

  const walkX = (x - startX.value) * 1;
  const walkY = (y - startY.value) * 1;
  imgCanvasRef.value.parentElement.scrollLeft = scrollLeft.value - walkX;
  imgCanvasRef.value.parentElement.scrollTop = scrollTopRef.value - walkY;
}

function stopDragging() {
  isDragging.value = false;
}

const initializeFitScale = ref(false); // Track if initial scale calculation has been done

const windowWidth = computed(() => windowSize.width.value);

const devicePixelRatio = ref(globalThis.devicePixelRatio || 1);

async function renderPage(pageNum) {
  isPageRendering.value = true;

  totalPages.value = 0;
  canvasArray.value = [];

  // Rendering is abandoned when the file is removed or replaced while a page is loading or drawing
  const doc = pdf.value;
  const isDocReplaced = () => pdf.value !== doc;

  try {
    if (!doc) return;

    const page = await doc.getPage(pageNum);
    if (isDocReplaced()) return;
    totalPages.value = doc.numPages;

    // Calculate and set scale only for the first render
    if (initializeFitScale.value) {
      const container = document.querySelector('.lx-pdf-wrapper');
      const viewport = page.getViewport({ scale: 1 }); // Base viewport to get page width

      if (container) {
        const containerWidth = container.clientWidth;
        const pageWidth = viewport.width;

        // Calculate initial scale to fit the container width
        scale.value = containerWidth / pageWidth;
      }
    }

    const upscaleFactor = windowWidth.value < 1024 ? devicePixelRatio.value : 1;
    const adjustedViewport = page.getViewport({ scale: scale.value * upscaleFactor });

    let canvasElement = null;

    if (props.scrollable) {
      await new Promise((resolve) => {
        nextTick(() => {
          canvasElement = canvasArray.value[pageNum - 1];
          resolve();
        });
      });
    } else {
      canvasElement = canvas.value;
    }

    if (isDocReplaced()) return;

    const context = canvasElement?.getContext('2d');

    const scaledWidth = adjustedViewport.width;
    const scaledHeight = adjustedViewport.height;

    canvasElement.width = scaledWidth;
    canvasElement.height = scaledHeight;

    canvasElement.style.width = `${scaledWidth / upscaleFactor}px`;
    canvasElement.style.height = `${scaledHeight / upscaleFactor}px`;

    if (props.scrollable) {
      onScrollablePageSized?.(pageNum);
    }

    const renderContext = {
      canvasContext: context,
      viewport: adjustedViewport,
    };

    await page.render(renderContext).promise;

    if (!isDocReplaced() && pageNum === doc.numPages) {
      allPagesRendered.value = true;
    }
  } catch (error) {
    isPageRendering.value = false;
    lxDevUtils.logError(
      `LxFileViewer [${props.id}]: Page render failed: ${error}`,
      useLx().getGlobals()?.environment
    );
  } finally {
    isPageRendering.value = false;
  }
}

function delayExecution(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function renderAllPages(pages, batchSize = 5, delayBetweenBatches = 200) {
  if (!pdf.value) return;

  const renderPageWithDelay = async (pageNum) => {
    await renderPage(pageNum);
    await delayExecution(50);
  };

  const processBatch = async (start) => {
    if (start > pages) return;

    const batch = Array.from({ length: Math.min(batchSize, pages - start + 1) }, (_, index) =>
      renderPageWithDelay(start + index)
    );

    await Promise.all(batch);
    await delayExecution(delayBetweenBatches);

    // eslint-disable-next-line consistent-return
    return processBatch(start + batchSize);
  };

  await processBatch(1);
}

const renderingInProgress = computed(
  () =>
    (!printInProgress.value && !props.scrollable && isPageRendering.value) ||
    (!printInProgress.value &&
      props.scrollable &&
      !allPagesRendered.value &&
      showPdf.value &&
      !totalPages.value) ||
    printInProgress.value ||
    loadingPdfjs.value
);

const loadingStateDelay = 250;
const showLoadingState = ref(false);
let loadingStateTimer = null;

watch(renderingInProgress, (value) => {
  clearTimeout(loadingStateTimer);
  if (value) {
    loadingStateTimer = setTimeout(() => {
      showLoadingState.value = true;
    }, loadingStateDelay);
  } else {
    showLoadingState.value = false;
  }
});

function resetPdfViewer() {
  pdf.value = null;
  isFileUploaded.value = false;
  isExpanded.value = false;
  scale.value = 1;
  imgScale.value = 1;
  currentPage.value = 1;
  inputPage.value = 1;
  totalPages.value = 0;
  showPdf.value = false;
  showInput.value = false;
  fitType.value = null;
  dragToScrollMode.value = true;
  resizeActive.value = false;
}

function getHeaderOffset() {
  const getHeight = (selector) => document.querySelector(selector)?.offsetHeight || 0;

  const headerHeight = getHeight('.lx-header');
  const headerDigivesHeight = getHeight('.lx-header-digives');
  const navigationHeight =
    document.querySelector('.lx-nav-panel')?.style.display === 'none'
      ? 0
      : getHeight('.lx-nav-panel');
  const toolbarHeight = getHeight('.lx-component-toolbar');

  return (headerDigivesHeight || headerHeight) + navigationHeight + toolbarHeight;
}

/** @param {ScrollBehavior} [behavior] */
function scrollToWindow(canvasElement, behavior = 'smooth') {
  const totalOffsetHeight = getHeaderOffset();
  const { top: canvasTop } = canvasElement.getBoundingClientRect();

  globalThis.scrollTo({
    top: globalThis.scrollY + canvasTop - totalOffsetHeight,
    behavior,
  });
}

/** @param {ScrollBehavior} [behavior] */
function scrollToContainer(canvasElement, behavior = 'smooth') {
  const container = pdfWrapper.value;
  if (!container || container.scrollHeight <= container.clientHeight) {
    scrollToWindow(canvasElement, behavior);
    return;
  }

  const { top: containerTop } = container.getBoundingClientRect();
  const { top: canvasTop } = canvasElement.getBoundingClientRect();

  container.scrollTo({
    top: canvasTop - containerTop + container.scrollTop,
    behavior,
  });
}

function getRequestedPage(numPages) {
  const page = Math.trunc(Number(props.page));
  if (!Number.isFinite(page) || page < 1) return 1;
  return Math.min(page, numPages);
}

function scrollWrapperToTop() {
  const container = pdfWrapper.value;
  if (container) {
    container.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }
}

async function goToPage() {
  showInput.value = false;

  // Ensure input page is within valid range; totalPages is briefly 0 while a page is rendering
  inputPage.value = Math.min(Math.max(inputPage.value, 1), pdf.value?.numPages || totalPages.value);

  // Update current page if necessary
  if (inputPage.value !== currentPage.value) {
    currentPage.value = inputPage.value;
  }

  const canvasElement = canvasArray.value[currentPage.value - 1];
  if (!canvasElement) {
    await renderPage(currentPage.value);
    // In non-scrollable mode a new page replaces the single canvas, so reset the
    // wrapper scroll to the top of the freshly rendered page instead of keeping
    // the previous scroll offset (which would show the bottom of the new page).
    scrollWrapperToTop();
    return;
  }

  if (!props.scrollable) {
    scrollToWindow(canvasElement);
    return;
  }

  await nextTick();
  scrollToContainer(canvasElement);
}

const debouncedSetupObserver = debounce(() => {
  isNavigating.value = false;
  setupIntersectionObserver();
}, 1000);

function nextPage() {
  if (isZooming.value || renderingInProgress.value) return;

  isNavigating.value = true;
  disconnectObserver();

  if (currentPage.value < totalPages.value) {
    inputPage.value += 1;
    goToPage();
    debouncedSetupObserver();
  }
}

function prevPage() {
  if (isZooming.value || renderingInProgress.value) return;

  isNavigating.value = true;
  disconnectObserver();

  if (currentPage.value > 1) {
    inputPage.value -= 1;
    goToPage();
    debouncedSetupObserver();
  }
}

function firstPage() {
  if (isZooming.value || renderingInProgress.value) return;
  isNavigating.value = true;
  inputPage.value = 1;
  goToPage();
  debouncedSetupObserver();
}

function lastPage() {
  if (isZooming.value || renderingInProgress.value) return;
  isNavigating.value = true;
  inputPage.value = totalPages.value;
  goToPage();
  debouncedSetupObserver();
}

async function toggleExpand() {
  if (renderingInProgress.value) return;
  isExpanded.value = !isExpanded.value;

  if (props.scrollable) {
    await renderAllPages(pdf.value.numPages, pdf.value.numPages);
    setupIntersectionObserver();
  }
}

async function setZoomLevel(zoomLevel) {
  // Ensure the zoomLevel exists in ZOOM_LEVELS
  if (!ZOOM_LEVELS.includes(zoomLevel)) {
    lxDevUtils.logError(
      `LxFileViewer [${
        props.id
      }]: Invalid zoom level: ${zoomLevel}. Allowed levels: ${ZOOM_LEVELS.join(', ')}`,
      useLx().getGlobals()?.environment
    );
    return;
  }

  isZooming.value = true;
  isPageRendering.value = true;

  // Convert zoom level to scale
  scale.value = zoomLevel / 100;

  // Re-render based on the updated scale
  if (props.scrollable) {
    await renderAllPages(pdf.value.numPages);
  } else {
    await renderPage(currentPage.value);
  }

  isZooming.value = false;
  isPageRendering.value = false;
}

// Helper function to find the closest index in ZOOM_LEVELS
function findClosestZoomIndex(percentage) {
  let closestIndex = 0;
  let closestDifference = Infinity;

  ZOOM_LEVELS.forEach((level, index) => {
    const difference = Math.abs(level - percentage);
    if (difference < closestDifference) {
      closestDifference = difference;
      closestIndex = index;
    }
  });

  return closestIndex;
}

async function zoomIn() {
  if (isNavigating.value || renderingInProgress.value) return;

  isZooming.value = true;
  isPageRendering.value = true;

  // Find the current zoom index based on scale.value
  let currentIndex = ZOOM_LEVELS.indexOf(Math.round(scale.value * 100));

  if (currentIndex === -1) {
    currentIndex = findClosestZoomIndex(Math.round(scale.value * 100));
  }

  if (currentIndex < ZOOM_LEVELS.length - 1) {
    scale.value = ZOOM_LEVELS[currentIndex + 1] / 100; // Convert percentage to scale
  }

  if (props.scrollable) {
    await renderAllPages(pdf.value.numPages, pdf.value.numPages);
    setupIntersectionObserver();
  } else {
    await renderPage(currentPage.value);
  }

  isZooming.value = false;
  isPageRendering.value = false;
}

async function zoomOut() {
  if (isNavigating.value || renderingInProgress.value) return;

  isZooming.value = true;
  isPageRendering.value = true;

  // Find the current zoom index based on scale.value
  let currentIndex = ZOOM_LEVELS.indexOf(Math.round(scale.value * 100));

  if (currentIndex === -1) {
    currentIndex = findClosestZoomIndex(Math.round(scale.value * 100));
  }

  if (currentIndex > 0) {
    scale.value = ZOOM_LEVELS[currentIndex - 1] / 100; // Convert percentage to scale
  }

  if (props.scrollable) {
    await renderAllPages(pdf.value.numPages, pdf.value.numPages);
    setupIntersectionObserver();
  } else {
    await renderPage(currentPage.value);
  }

  isZooming.value = false;
  isPageRendering.value = false;
}

const debouncedZoomIn = debounce(zoomIn, 200);
const debouncedZoomOut = debounce(zoomOut, 200);

function zoom(action) {
  initializeFitScale.value = false;

  if (action === 'zoomIn') {
    debouncedZoomIn();
  } else if (action === 'zoomOut') {
    debouncedZoomOut();
  }
}

const debouncedNextPage = debounce(nextPage, 50);
const debouncedPrevPage = debounce(prevPage, 50);

const handleResize = async () => {
  if (!resizeActive.value || !initializeFitScale.value) return;

  if (props.scrollable) {
    await renderAllPages(pdf.value?.numPages, pdf.value?.numPages, 50);
    setupIntersectionObserver();
  } else {
    await renderPage(currentPage.value);
  }
};

const debouncedResize = debounce(handleResize, 50);

function setupResizeObserver() {
  setTimeout(() => {
    const rootElement = document.querySelector('.lx-pdf-wrapper');
    if (!rootElement) return;

    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }

    // Initialize ResizeObserver
    resizeObserver = new ResizeObserver(() => {
      debouncedResize();
    });

    resizeObserver.observe(rootElement);

    // Activate resize observer after file is fully loaded & scaled
    setTimeout(() => {
      resizeActive.value = true; // Enable resize handling
    }, 1000);
  }, 500);
}

function disconnectResizeObserver() {
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
}

let scrollToPagePassId = 0;

function renderAllPagesAndScrollTo(pageNum) {
  scrollToPagePassId += 1;
  const passId = scrollToPagePassId;
  onScrollablePageSized = null;
  // A replaced pass never finishes its scroll, so it would leave observer updates blocked
  isNavigating.value = false;

  if (pageNum === 1) {
    renderAllPages(pdf.value.numPages, pdf.value.numPages);
    setupIntersectionObserver();
    return;
  }
  // Block observer updates until the page has been scrolled into view,
  // otherwise the observer would reset the current page back to the first one.
  isNavigating.value = true;

  let scrolled = false;
  const scrollToTargetPage = () => {
    scrolled = true;
    // A newer pass (e.g. another file was loaded) has taken over
    if (passId !== scrollToPagePassId) return;
    onScrollablePageSized = null;
    const canvasElement = canvasArray.value[pageNum - 1];
    if (canvasElement) {
      scrollToContainer(canvasElement, 'instant');
    }
    debouncedSetupObserver();
  };

  // The target page position only depends on the pages above it, so scroll as soon as those
  // are sized instead of waiting until every page has been drawn
  const sizedPages = new Set();
  onScrollablePageSized = (sizedPageNum) => {
    sizedPages.add(sizedPageNum);
    for (let i = 1; i <= pageNum; i += 1) {
      if (!sizedPages.has(i)) return;
    }
    scrollToTargetPage();
  };

  renderAllPages(pdf.value.numPages, pdf.value.numPages).then(async () => {
    if (scrolled) return;
    // Fallback in case some page failed to render
    await nextTick();
    scrollToTargetPage();
  });
}

async function loadPdfFromFile(pdfData) {
  await loadPdfLib();
  const loadingTask = pdfjsLib.value.getDocument({
    data: atob(pdfData),
    // Only errors: pdf.js warns about unsupported PDF features (e.g. knockout groups) it still renders
    verbosity: pdfjsLib.value.VerbosityLevel.ERRORS,
  });
  pdf.value = await loadingTask.promise;

  setupResizeObserver();

  const startPage = getRequestedPage(pdf.value.numPages);
  currentPage.value = startPage;
  inputPage.value = startPage;

  if (props.scrollable) {
    renderAllPagesAndScrollTo(startPage);
  } else {
    renderPage(startPage);
  }
}

function handleClick(event) {
  const wrapperElement = pageInputWrapper.value;
  const isClickInside = wrapperElement.contains(event.target);

  if (wrapperElement && !isClickInside) {
    showInput.value = false;
    goToPage();
  }
}

function addEventListeners() {
  nextTick(() => {
    document.addEventListener('mousedown', handleClick);
  });
}

function removeEventListeners() {
  document.removeEventListener('mousedown', handleClick);
}

const base64PdfPrefix = `data:${MIME_TYPES.PDF};base64,`;

async function loadPdfFromBase64(base64) {
  try {
    isLoadingPdf.value = true;
    const base64Data = base64.slice(base64PdfPrefix.length);
    await loadPdfFromFile(base64Data);
    isFileUploaded.value = true;
    showPdf.value = true;
  } catch (error) {
    lxDevUtils.logError(
      `LxFileViewer [${props.id}]: Error loading PDF file: ${error}`,
      useLx().getGlobals().environment
    );
  } finally {
    isLoadingPdf.value = false;
  }
}

function decodeBase64(newValue) {
  try {
    const base64Data = newValue.slice(newValue.indexOf(';base64,') + ';base64,'.length);
    const binaryString = globalThis.atob(base64Data);
    const bytes = new Uint8Array(Array.from(binaryString).map((char) => char.charCodeAt(0)));
    const decoder = new TextDecoder();
    binaryText.value = decoder.decode(bytes);
    isFileUploaded.value = true;
  } catch (error) {
    lxDevUtils.logError(
      `LxFileViewer [${props.id}]: Error decoding Base64: ${error}`,
      useLx().getGlobals()?.environment
    );
    binaryText.value = '';
  }
}

function prepareSVGImage(newValue) {
  fetch(newValue)
    .then((response) => response.text())
    .then((svgText) => {
      const parser = new DOMParser();
      const svgDoc = parser.parseFromString(svgText, 'image/svg+xml');
      const svgElement = svgDoc.documentElement;
      const width = svgElement.getAttribute('width') || svgElement.viewBox.baseVal.width;
      const height = svgElement.getAttribute('height') || svgElement.viewBox.baseVal.height;
      originalImageSize.value = {
        width: Number.parseFloat(width),
        height: Number.parseFloat(height),
      };
    })
    .catch((error) => {
      lxDevUtils.logError(
        `LxFileViewer [${props.id}]: Error loading SVG file: ${error}`,
        useLx().getGlobals()?.environment
      );
    });
}

const isNextBtnDisabled = computed(
  () => currentPage.value === totalPages.value || renderingInProgress.value
);
const isPrevBtnDisabled = computed(() => currentPage.value === 1 || renderingInProgress.value);
const isZoomInDisabled = computed(() => {
  if (supportedFileType.value === 'PDF') {
    return scale.value >= MAX_ZOOM.pdf;
  }
  if (supportedFileType.value === 'Binary') {
    return fontSizeScale.value >= MAX_ZOOM.font;
  }
  if (fitType.value === 'fit-to-height' || fitType.value === 'fit-to-width') {
    return true;
  }
  return Math.round(imgScale.value * 100) / 100 >= MAX_ZOOM.img;
});
const isZoomOutDisabled = computed(() => {
  if (supportedFileType.value === 'PDF') {
    return scale.value <= MIN_ZOOM.pdf;
  }
  if (supportedFileType.value === 'Binary') {
    return fontSizeScale.value <= MIN_ZOOM.font;
  }
  if (fitType.value === 'fit-to-height' || fitType.value === 'fit-to-width') {
    return true;
  }
  return Math.round(imgScale.value * 100) / 100 <= MIN_ZOOM.img;
});

const BUILT_IN_GROUPS = createBuiltInGroups([
  'pagination',
  'grabToScroll',
  'fit',
  'zoom',
  'print',
  'download',
  'fullscreen',
]);

const toolbarActionGroups = computed(() => [
  ...BUILT_IN_GROUPS,
  ...(props.actionGroupDefinitions || []),
]);

const toolbarActions = computed(() => {
  const actionsDefault = [];

  if (pdf.value) {
    actionsDefault.push({
      id: 'pagination',
      kind: 'slot',
      groupId: 'pagination',
      area: 'right',
    });
  }

  if (supportedFileType.value === 'Image' || supportedFileType.value === 'SVG') {
    actionsDefault.push(
      {
        id: 'grabToScroll',
        name: dragToScrollMode.value
          ? displayTexts.value.grabToScrollTrue
          : displayTexts.value.grabToScrollFalse,
        groupId: 'grabToScroll',
        area: 'right',
        kind: 'toggle',
        value: dragToScrollMode.value,
        texts: {
          valueYes: displayTexts.value.grabToScrollTrue,
          valueNo: displayTexts.value.grabToScrollFalse,
        },
      },
      {
        id: 'fitToHeight',
        name: displayTexts.value.fitToHeight,
        icon: 'fit-to-height',
        groupId: 'fit',
        area: 'right',
        active: fitType.value === 'fit-to-height',
      },
      {
        id: 'fitToWidth',
        name: displayTexts.value.fitToWidth,
        icon: 'fit-to-width',
        groupId: 'fit',
        area: 'right',
        active: fitType.value === 'fit-to-width',
      }
    );
  }

  if (
    supportedFileType.value === 'PDF' ||
    supportedFileType.value === 'Image' ||
    supportedFileType.value === 'SVG' ||
    supportedFileType.value === 'Binary'
  ) {
    actionsDefault.push(
      {
        id: 'zoomIn',
        name: displayTexts.value.zoomIn,
        icon: 'zoom-in',
        groupId: 'zoom',
        area: 'right',
        disabled: isZoomInDisabled.value,
      },
      {
        id: 'zoomOut',
        name: displayTexts.value.zoomOut,
        icon: 'zoom-out',
        groupId: 'zoom',
        area: 'right',
        disabled: isZoomOutDisabled.value,
      }
    );
  }

  if (props.showPrintButton) {
    actionsDefault.push({
      id: 'print',
      name: displayTexts.value.print,
      icon: 'print',
      groupId: 'print',
      area: 'right',
    });
  }

  actionsDefault.push({
    id: 'download',
    name: displayTexts.value.download,
    icon: 'download',
    groupId: 'download',
    area: 'right',
    kind: props.primaryDownloadButton ? 'primary' : 'ghost',
    busy: downloadInProgress.value,
  });

  if (props.showFullScreenButton) {
    actionsDefault.push({
      id: 'fullscreen',
      name: isExpanded.value ? displayTexts.value.collapse : displayTexts.value.expand,
      icon: isExpanded.value ? 'collapse' : 'expand',
      groupId: 'fullscreen',
      area: 'right',
    });
  }

  const actionsBuiltIn = actionsDefault.map((a) => ({ ...a, builtIn: true }));
  const actionsExtra = props.actionDefinitions.map((a) => ({
    ...(a && typeof a === 'object' ? a : {}),
    extra: true,
  }));

  return [...actionsBuiltIn, ...actionsExtra];
});

function changeImageSize(action) {
  if (action === 'zoomIn') {
    if (imgScale.value < MAX_ZOOM.img) {
      imgScale.value += 0.1;
    }
  } else if (action === 'zoomOut') {
    if (imgScale.value > MIN_ZOOM.img + 0.1) {
      imgScale.value -= 0.1;
    }
  }
  nextTick(() => {
    drawImage(imgScale.value);
  });
}

function changeFitType(action) {
  if (action === 'fitToHeight') {
    fitType.value = fitType.value === 'fit-to-height' ? '' : 'fit-to-height';
  } else if (action === 'fitToWidth') {
    fitType.value = fitType.value === 'fit-to-width' ? '' : 'fit-to-width';
  }
  nextTick(() => {
    drawImage(imgScale.value);
  });
}

function setDownloadInProgress(value) {
  downloadInProgress.value = value;
}
defineExpose({ setDownloadInProgress });

function downloadFile() {
  if (props.downloadType === 'emit') {
    emits('download', { fileName: props.fileName });
    return;
  }
  downloadInProgress.value = true;

  fetch(props.modelValue)
    .then((response) => response.blob())
    .then((blob) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = isValidFileName(props.fileName) ? props.fileName : generateUUID();

      link.click();
      URL.revokeObjectURL(url);
    });
  setTimeout(() => {
    downloadInProgress.value = false;
  }, 2000);
}

function changeTextSize(action) {
  if (action === 'zoomIn') {
    fontSizeScale.value = Math.min(
      Math.round((fontSizeScale.value + 0.1) * 10) / 10,
      MAX_ZOOM.font
    );
  } else if (action === 'zoomOut') {
    fontSizeScale.value = Math.max(
      Math.round((fontSizeScale.value - 0.1) * 10) / 10,
      MIN_ZOOM.font
    );
  }
}

let activePrintStyleEl = null;
let activePrintRootEl = null;

function releaseChildCanvases(el) {
  /* eslint-disable no-param-reassign */
  el.querySelectorAll('canvas').forEach((cnv) => {
    cnv.width = 1;
    cnv.height = 1;
    cnv.getContext('2d')?.clearRect(0, 0, 1, 1);
  });
}

function isMobile() {
  return navigator.maxTouchPoints > 0;
}

function getPrintRootId() {
  return `${props.id}-print-root`;
}

function cssEscapeOrRaw(value) {
  return globalThis.CSS?.escape
    ? globalThis.CSS.escape(value)
    : value.replace(/[^a-zA-Z0-9_-]/g, '\\$&');
}

function ensurePrintRoot() {
  const id = getPrintRootId();
  let el = globalThis.document.getElementById(id);

  if (!el) {
    el = globalThis.document.createElement('div');
    el.id = id;
    globalThis.document.body.appendChild(el);
  }

  el.innerHTML = '';
  activePrintRootEl = el;
  return el;
}

function setPrintGateEnabled(enabled) {
  const root = globalThis.document.documentElement;

  if (enabled) {
    root.classList.add('lx-printing');
    root.dataset.lxPrintOwner = String(props.id);
  } else {
    root.classList.remove('lx-printing');
    delete root.dataset.lxPrintOwner;
  }
}

function addGlobalPrintStyles() {
  if (activePrintStyleEl) activePrintStyleEl.remove();

  const printRootId = getPrintRootId();
  const escapedPrintRootId = cssEscapeOrRaw(printRootId);

  // Gate print CSS to only run when THIS component initiated printing
  // (to avoid affecting future LX print mode #265396)
  const owner = String(props.id).replace(/"/g, '\\"');
  const gate = `html.lx-printing[data-lx-print-owner="${owner}"]`;

  const style = globalThis.document.createElement('style');
  style.dataset.lxPrintStyle = 'true';
  style.textContent = `
@page { margin: 0; }

@media screen {
  /* Must NOT be display:none (mobile print can drop it). Keep it off-screen. */
  #${escapedPrintRootId} {
    position: fixed !important;
    left: -10000px !important;
    top: 0 !important;
    width: 1px !important;
    height: 1px !important;
    overflow: hidden !important;
    background: white;
  }
}

@media print {
  ${gate} body { margin: 0 !important; }

  ${gate} body > :not(#${escapedPrintRootId}) { display: none !important; }

  /* extra safety: hide everything, then re-show print root */
  /* without this selectors sometimes i got visual artifacts */
  ${gate} body * { visibility: hidden !important; }
  ${gate} #${escapedPrintRootId},
  ${gate} #${escapedPrintRootId} * { visibility: visible !important; }

  ${gate} #${escapedPrintRootId} {
    position: static !important;
    width: auto !important;
    height: auto !important;
    overflow: visible !important;
  }

  /* Page breaks */
  ${gate} #${escapedPrintRootId} .lx-print-page {
    break-after: page;
    page-break-after: always;
  }

  /* Avoid an extra trailing blank page in some browsers */
  ${gate} #${escapedPrintRootId} .lx-print-page:last-child {
    break-after: auto;
    page-break-after: auto;
  }

  ${gate} #${escapedPrintRootId} img {
    display: block;
    max-width: 100%;
    height: auto;
  }
    
  /* Bitmap pages (PDF rendered pages + image prints) */
  ${gate} #${escapedPrintRootId} .lx-print-page--bitmap {
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    box-sizing: border-box;
  }

  /* Fit canvas into printable page box */
  ${gate} #${escapedPrintRootId} .lx-print-page--bitmap > canvas {
    display: block;
    width: 100% !important;
    height: auto !important;
    max-width: 100%;
    max-height: 99dvh;
    margin: 0 auto;
  }

  /* iOS-safe physical page boxes + clipping */
  @media print and (orientation: portrait) {
    ${gate} #${escapedPrintRootId} .lx-print-page--bitmap.lx-print-page--mobile {
      width: 7.75in;
      height: 10.45in;
      overflow: hidden;
    }
    ${gate} #${escapedPrintRootId} .lx-print-page--bitmap.lx-print-page--mobile > canvas {
      max-width: 7.75in;
      max-height: 10.45in;
    }
  }

  @media print and (orientation: landscape) {
    ${gate} #${escapedPrintRootId} .lx-print-page--bitmap.lx-print-page--mobile {
      width: 10.45in;
      height: 7.75in;
      overflow: hidden;
    }
    ${gate} #${escapedPrintRootId} .lx-print-page--bitmap.lx-print-page--mobile > canvas {
      max-width: 10.45in;
      max-height: 7.75in;
    }
  }
}
`;
  globalThis.document.head.appendChild(style);
  activePrintStyleEl = style;
}

function cleanupPrintArtifacts() {
  if (activePrintRootEl) {
    // prevents memory spikes if print content contains canvases
    releaseChildCanvases(activePrintRootEl);
    activePrintRootEl.innerHTML = '';
    activePrintRootEl.remove();
    activePrintRootEl = null;
  }
  if (activePrintStyleEl) {
    activePrintStyleEl.remove();
    activePrintStyleEl = null;
  }
}

function nextFrame() {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

function prepareBinaryPage(printRoot) {
  const element = binaryWrapper.value?.querySelector('article');
  if (!element) throw new Error(`LxFileViewer [${props.id}]: Binary article not found`);

  const pageEl = globalThis.document.createElement('div');
  pageEl.className = 'lx-print-page';
  pageEl.appendChild(element.cloneNode(true));
  printRoot.appendChild(pageEl);
}

function prepareImgPage(printRoot) {
  const src = imgCanvasRef.value;
  if (!src) throw new Error(`LxFileViewer [${props.id}]: Image canvas not found`);

  const cnv = globalThis.document.createElement('canvas');
  cnv.width = src.width;
  cnv.height = src.height;

  const ctx = cnv.getContext('2d');
  ctx.drawImage(src, 0, 0);

  cnv.style.width = `${Math.floor(src.width)}px`;
  cnv.style.height = `${Math.floor(src.height)}px`;

  const pageEl = globalThis.document.createElement('div');
  pageEl.className = 'lx-print-page lx-print-page--bitmap';
  pageEl.appendChild(cnv);
  printRoot.appendChild(pageEl);
}

async function preparePdfPage(printRoot, pageNum, effectiveDpi, mobile) {
  const page = await pdf.value.getPage(pageNum);
  const printScale = effectiveDpi / 96;
  const viewport = page.getViewport({ scale: printScale });
  const cssViewport = page.getViewport({ scale: 1 });

  const cnv = globalThis.document.createElement('canvas');
  cnv.width = Math.floor(viewport.width);
  cnv.height = Math.floor(viewport.height);
  cnv.style.width = `${Math.floor(cssViewport.width)}px`;
  cnv.style.height = `${Math.floor(cssViewport.height)}px`;

  await page.render({
    canvasContext: cnv.getContext('2d'),
    viewport,
    intent: 'print',
  }).promise;

  const pageEl = globalThis.document.createElement('div');
  pageEl.className = `lx-print-page lx-print-page--bitmap ${mobile ? 'lx-print-page--mobile' : ''}`;
  pageEl.appendChild(cnv);
  printRoot.appendChild(pageEl);
}

async function preparePdfPages(printRoot, allPages, effectiveDpi, mobile) {
  if (!pdf.value) throw new Error(`LxFileViewer [${props.id}]: PDF is not loaded`);

  const pageNums =
    currentPage.value && !allPages
      ? [currentPage.value]
      : Array.from({ length: pdf.value.numPages }, (_, i) => i + 1);

  await pageNums.reduce(
    (prev, pageNum) => prev.then(() => preparePdfPage(printRoot, pageNum, effectiveDpi, mobile)),
    Promise.resolve()
  );
}

function restoreTitle(originalTitle) {
  if (isDefined(originalTitle)) globalThis.document.title = originalTitle;
}

/**
 * @param {'pdf'|'img'|'binary'} printType
 * @param {number} dpi
 * @param {boolean} allPages
 */
async function print(printType, dpi = 300, allPages = true) {
  if (printInProgress.value) return;
  printInProgress.value = true;

  if (activePrintRootEl) activePrintRootEl.innerHTML = '';

  let originalTitle;
  // Added mobile check because mobile browsers can recalculate print layout when user changes print settings,
  // which would remove the print root and styles if cleaned up immediately after calling print()
  const mobile = isMobile();

  const effectiveDpi = mobile ? Math.min(dpi, 120) : dpi;

  const finishDesktop = () => {
    globalThis.removeEventListener('afterprint', finishDesktop);
    restoreTitle(originalTitle);
    cleanupPrintArtifacts();
    setPrintGateEnabled(false);
    printInProgress.value = false;
  };

  try {
    originalTitle = globalThis.document.title;
    globalThis.document.title = isValidFileName(props.fileName) ? props.fileName : generateUUID();

    setPrintGateEnabled(true);

    const printRoot = ensurePrintRoot();
    addGlobalPrintStyles();

    switch (printType) {
      case 'binary':
        prepareBinaryPage(printRoot);
        break;
      case 'img':
        prepareImgPage(printRoot);
        break;
      case 'pdf':
        await preparePdfPages(printRoot, allPages, effectiveDpi, mobile);
        break;
      default:
        break;
    }

    if (!mobile) {
      globalThis.addEventListener('afterprint', finishDesktop);
    }

    await nextFrame();

    globalThis.focus();
    globalThis.print();

    if (mobile) {
      // print preview recalculates when user changes settings
      // wthout this will show whole LX page instead of print content
      restoreTitle(originalTitle);
      printInProgress.value = false;
    }
  } catch (error) {
    lxDevUtils.logError(
      `LxFileViewer [${props.id}]: Printing failed: ${error}`,
      useLx().getGlobals()?.environment
    );

    if (mobile) {
      restoreTitle(originalTitle);
      cleanupPrintArtifacts();
      setPrintGateEnabled(false);
      printInProgress.value = false;
    } else {
      globalThis.removeEventListener('afterprint', finishDesktop);
      finishDesktop();
    }
  }
}

function toolbarActionClick(id, context = {}) {
  switch (id) {
    case 'zoomOut':
    case 'zoomIn':
      if (supportedFileType.value === 'PDF') {
        zoom(id);
      }
      if (supportedFileType.value === 'Image' || supportedFileType.value === 'SVG') {
        changeImageSize(id);
      }
      if (supportedFileType.value === 'Binary') {
        changeTextSize(id);
      }
      break;
    case 'fullscreen':
      toggleExpand();
      break;
    case 'download':
      downloadFile();
      break;
    case 'fitToHeight':
    case 'fitToWidth':
      changeFitType(id);
      break;
    case 'grabToScroll':
      dragToScrollMode.value = !dragToScrollMode.value;
      break;
    case 'print':
      if (supportedFileType.value === 'PDF') {
        print('pdf');
      }
      if (supportedFileType.value === 'Image' || supportedFileType.value === 'SVG') {
        print('img');
      }
      if (supportedFileType.value === 'Binary') {
        print('binary');
      }
      break;
    default:
      emits('actionClick', id, context);
      break;
  }
}

const inlineSize = computed(() =>
  isExpanded.value ? {} : { width: props.width, height: props.height }
);

const insideFullscreenOverlay = computed(() => isExpanded.value);

function isValidHeight(value) {
  // Matches only valid CSS length values (e.g., 10px, 5em, 1.5rem, 50vw)
  const validHeightRegex = /^\d+(\.\d+)?(px|em|rem|vw|vh)$/;
  return validHeightRegex.test(value);
}

function handlePlaceholderClick() {
  showInput.value = true;

  nextTick(() => {
    inputRef.value?.focus();
  });
}

watch(
  () => props.scrollable,
  () => {
    if (pdf.value) {
      // Keep the page the user is on when switching between modes
      inputPage.value = currentPage.value;
      if (props.scrollable) {
        renderAllPagesAndScrollTo(currentPage.value);
        setupResizeObserver();
      } else {
        disconnectObserver();
        setupResizeObserver();
        renderPage(currentPage.value).then(scrollWrapperToTop);
      }
    }
  }
);

watch(
  () => props.page,
  () => {
    // Before a document is loaded, the requested page is applied by loadPdfFromFile
    if (!pdf.value) return;

    const targetPage = getRequestedPage(pdf.value.numPages);
    if (targetPage === currentPage.value) return;

    // Cancel a pending scroll to the page requested on load, so it does not override this one
    scrollToPagePassId += 1;
    onScrollablePageSized = null;

    isNavigating.value = true;
    disconnectObserver();
    inputPage.value = targetPage;
    goToPage();
    debouncedSetupObserver();
  }
);

watch(showInput, (newValue) => {
  if (newValue) {
    addEventListeners();
  } else {
    removeEventListeners();
  }
});

const fileViewerWrapperRef = ref(null);

useMutationObserver(
  fileViewerWrapperRef,
  (mutations) => {
    const mutation = mutations[0];

    if (mutation && mutation.attributeName === 'style' && mutation.target.style.display === '') {
      if (props.scrollable) {
        renderAllPages(pdf.value?.numPages, pdf.value?.numPages);
        setupIntersectionObserver();
      } else {
        renderPage(currentPage.value);
      }
    }
  },
  { attributes: true, childList: false }
);

watch(
  () => props.modelValue,
  async (newValue) => {
    if (newValue?.startsWith(base64PdfPrefix)) {
      if (!props.zoom) {
        initializeFitScale.value = true;
      }

      await loadPdfFromBase64(newValue);
      return;
    }

    if (supportedFileType.value === 'Image' || supportedFileType.value === 'SVG') {
      if (supportedFileType.value === 'SVG') {
        prepareSVGImage(newValue);
      } else {
        const img = new Image();
        img.src = newValue;
        img.onload = () => {
          originalImageSize.value = { width: img.width, height: img.height };
        };
      }
      nextTick(() => {
        drawImage(imgScale.value);
        isFileUploaded.value = true;
      });
    }

    if (supportedFileType.value === 'Binary') {
      decodeBase64(newValue);
    }

    resetPdfViewer();
    clearImgCanvas();
  },
  { immediate: true }
);

watch(
  () => props.zoom,
  async (newZoomLevel) => {
    if (newZoomLevel) {
      await setZoomLevel(newZoomLevel);
    }
  },
  { immediate: true }
);

provide('insideFullscreenOverlay', insideFullscreenOverlay);

onMounted(() => {
  if (props.preloadLibs?.includes(MIME_TYPES.PDF)) {
    loadPdfLib();
  }
  if (!props.zoom) {
    initializeFitScale.value = true;
  }
});

onUnmounted(() => {
  disconnectObserver();
  disconnectResizeObserver();
  clearTimeout(loadingStateTimer);
});
</script>

<template>
  <div
    :id="id"
    class="lx-file-viewer lx-complex-displayer"
    :class="[
      { 'lx-file-viewer-fullscreen': isExpanded },
      { image: supportedFileType === 'Image' || supportedFileType === 'SVG' },
      { 'lx-file-viewer-sticky': stickyToolbar && !isExpanded },
      { 'is-ready': isFileUploaded && !renderingInProgress },
      { 'lx-loading': showLoadingState },
    ]"
    :style="inlineSize"
    ref="fileViewerWrapperRef"
  >
    <LxEmptyState
      :id="`${id}-error-state`"
      v-if="!supportedFileType"
      :label="displayTexts.invalidFileUploadedLabel"
      :description="displayTexts.invalidFileUploadedDescription"
    />
    <LxToolbar
      v-if="supportedFileType"
      :id="`${id}-toolbar`"
      class="lx-embedded-toolbar"
      :loading="renderingInProgress"
      :actionDefinitions="toolbarActions"
      :actionGroupDefinitions="toolbarActionGroups"
      defaultArea="right"
      :sticky="stickyToolbar"
      :texts="displayTexts"
      :wrapperRef="fileViewerWrapperRef"
      @actionClick="toolbarActionClick"
      @hotkeyToggle="(detail) => emits('hotkeyToggle', detail)"
    >
      <template #pagination>
        <LxButton
          :id="`${id}-action-first-page`"
          icon="first-page"
          @click="firstPage"
          kind="ghost"
          variant="icon-only"
          :label="displayTexts.firstPage"
          :disabled="isPrevBtnDisabled"
        />
        <LxButton
          :id="`${id}-action-previous-page`"
          icon="previous-page"
          @click="debouncedPrevPage"
          kind="ghost"
          variant="icon-only"
          :label="displayTexts.prevPage"
          :disabled="isPrevBtnDisabled"
        />
        <div class="pdf-page-input" ref="pageInputWrapper">
          <div
            class="placeholder"
            v-if="!showInput || renderingInProgress"
            tabindex="0"
            variant="icon-only"
            :label="displayTexts.inputTooltip"
            @click="handlePlaceholderClick"
            @keydown.enter="handlePlaceholderClick"
          >
            {{ currentPage }} / {{ totalPages }}
          </div>
          <LxTextInput
            v-if="showInput && !renderingInProgress"
            ref="inputRef"
            :id="`${id}-page-input`"
            mask="integer"
            v-model.number="inputPage"
            @keydown.enter="goToPage"
          />
          <LxButton
            :id="`${id}-action-selected-page`"
            icon="arrow-right"
            @click="goToPage"
            kind="ghost"
            variant="icon-only"
            :label="displayTexts.goToPage"
            :disabled="!showInput || renderingInProgress"
          />
        </div>
        <div class="pdf-page-indicator">
          <div class="placeholder" v-tooltip="displayTexts.inputTooltip">
            {{ currentPage }} / {{ totalPages }}
          </div>
        </div>
        <LxButton
          :id="`${id}-action-next-page`"
          icon="next-page"
          kind="ghost"
          variant="icon-only"
          :label="displayTexts.nextPage"
          :disabled="isNextBtnDisabled"
          @click="debouncedNextPage"
        />
        <LxButton
          :id="`${id}-action-last-page`"
          icon="last-page"
          kind="ghost"
          variant="icon-only"
          :label="displayTexts.lastPage"
          :disabled="isNextBtnDisabled"
          @click="lastPage"
        />
      </template>
    </LxToolbar>

    <div
      v-if="supportedFileType === 'Binary'"
      class="lx-binary-wrapper lx-complex-displayer-content"
      :class="[{ 'lx-binary-wrapper-fullscreen': isExpanded }, fitType]"
      :style="`--font-size-binary-wrapper-default: calc(${fontSizeScale} * 1rem);
      --font-size-binary-wrapper-h1: calc(${fontSizeScale} * 2.5rem);
      --font-size-binary-wrapper-h2: calc(${fontSizeScale} * 1.75rem);
      --font-size-binary-wrapper-h3: calc(${fontSizeScale} * 1.5rem);
      --font-size-binary-wrapper-h4: calc(${fontSizeScale} * 1.25rem);`"
      ref="binaryWrapper"
    >
      <LxRichTextDisplay :value="binaryText"></LxRichTextDisplay>
    </div>
    <!-- eslint-disable-next-line vuejs-accessibility/mouse-events-have-key-events -->
    <div
      v-show="supportedFileType === 'Image' || supportedFileType === 'SVG'"
      class="lx-img-wrapper lx-complex-displayer-content"
      :class="[
        { 'lx-img-wrapper-fullscreen': isExpanded },
        fitType,
        {
          'drag-to-scroll': dragToScrollMode,
        },
        { 'lx-img-wrapper-regular': !isExpanded },
      ]"
      ref="imageWrapper"
      @mousedown="startDragging"
      @mousemove="drag"
      @mouseup="stopDragging"
      @mouseleave="stopDragging"
    >
      <canvas ref="imgCanvasRef"></canvas>
    </div>

    <div
      v-if="showPdf"
      class="lx-pdf-wrapper lx-complex-displayer-content"
      ref="pdfWrapper"
      :class="[
        { 'lx-pdf-wrapper-scrollable': scrollable && !isExpanded },
        { 'lx-pdf-wrapper-fullscreen': isExpanded },
      ]"
      :style="
        isExpanded || height === 'auto' || height === '100%' || !height || !isValidHeight(height)
          ? {}
          : { height: `calc(${height} - var(--row-size))` }
      "
    >
      <div v-if="!scrollable" class="lx-pdf-canvas-wrapper">
        <canvas class="pdf-canvas" ref="canvas" />
      </div>

      <div v-else ref="canvasWrapper" class="lx-pdf-canvas-wrapper">
        <canvas v-for="pageNum in totalPages" :key="pageNum" ref="canvasArray" class="pdf-canvas" />
      </div>
      <LxLoader class="lx-file-viewer-loader" :loading="renderingInProgress" size="l" />
    </div>
  </div>
</template>
