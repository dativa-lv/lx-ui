<script setup>
import { computed, ref, shallowRef, watch, nextTick, onMounted, onUnmounted, provide } from 'vue';
import { useStorage } from '@vueuse/core';
import { createBuiltInGroups } from '@/utils/actionDefinitionsUtils';

import { generateUUID } from '@/utils/stringUtils';
import { getDisplayTexts, remToPx } from '@/utils/generalUtils';
import usePrintMode, { PRINT_AREA_WIDTH_REM } from '@/hooks/usePrintMode';
import { loadLibrary } from '@/utils/libLoader';

import LxButton from '@/components/Button.vue';
import LxDropDownMenu from '@/components/DropDownMenu.vue';
import LxNumberInput from '@/components/NumberInput.vue';
import LxEmptyState from '@/components/EmptyState.vue';
import LxToolbar from '@/components/Toolbar.vue';
import LxLoaderView from '@/components/LoaderView.vue';

import markerBlue from '@/assets/marker-blue.png';
import markerRed from '@/assets/marker-red.png';
import markerGreen from '@/assets/marker-green.png';
import markerYellow from '@/assets/marker-yellow.png';
import markerOrange from '@/assets/marker-orange.png';
import markerTeal from '@/assets/marker-teal.png';
import markerPurple from '@/assets/marker-purple.png';
import markerDefault from '@/assets/marker-default.png';
import markerShadow from '@/assets/marker-shadow.png';
import markerGrey from '@/assets/marker-grey.png';
import markerCurrent from '@/assets/marker-current.png';

const emits = defineEmits([
  'update:zoom',
  'update:center',
  'search',
  'update:selected-base-layer',
  'update:selected-overlay-layers',
  'actionClick',
  'hotkeyToggle',
]);

const props = defineProps({
  id: {
    type: String,
    default: () => generateUUID(),
  },
  baseLayerDefinitions: {
    type: Array,
    default: () => [
      {
        id: 'OSM',
        name: 'OpenStreetMap Standard',
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '© <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        opacity: 1,
      },
    ],
  }, // id, name, url, attribution, opacity
  selectedBaseLayer: { type: String, default: '' },
  overlayLayerDefinitions: { type: Array, default: () => [] },
  selectedOverlayLayers: { type: Array, default: () => [] },
  zoom: { type: Number, default: 2 },
  center: { type: Object, default: () => ({ lat: 0, lng: 0 }) },
  objectDefinitions: { type: Array, default: () => [] },
  hasSearch: { type: Boolean, default: false },
  showToolbar: { type: Boolean, default: false },
  ignoreThemeChange: { type: Boolean, default: false },
  hasUserLocation: { type: Boolean, default: false },
  actionDefinitions: { type: Array, default: () => [] },
  actionGroupDefinitions: { type: Array, default: null },
  stickyToolbar: { type: Boolean, default: false },
  texts: { type: Object, default: () => ({}) },
});

const showMap = ref(true);
const isExpanded = shallowRef(false);

const textsDefault = {
  clear: 'Notīrīt',
  search: 'Meklēt',
  searchFor: 'Meklēt "{0}"',
  zoomIn: 'Pietuvināt',
  zoomOut: 'Attālināt',
  expand: 'Palielināt karti',
  collapse: 'Samazināt karti',
  moreOptions: 'Papildu izvēles',
  grayscaleOn: 'Iespējot pelēktoni',
  grayscaleOff: 'Atspējot pelēktoni',
  grayscale: 'Pelēktonis',
  baseLayers: 'Fona slāņi',
  overlayLayers: 'Virsslāņi',
  currentLocation: 'Pietuvināt atrašanās vietu',
  errorTitle: 'Kļūda kartes attēlošanā',
  errorDescription: 'Nav definēts neviens kartes pamata slānis',
  overflowMenu: 'Atvērt papildu iespējas',
  loadingEnd: 'Ielāde ir pabeigta',
  loadingStart: 'Notiek ielāde',
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxMap'));

// LxLoaderView announces the lazy library load. `loadingStart`/`loadingEnd` go
// through `texts` because `label` is the visible caption and has to stay empty here.
const loaderViewTexts = computed(() => ({
  loadingStart: displayTexts.value.loadingStart,
  loadingEnd: displayTexts.value.loadingEnd,
}));

const zoom = computed({
  get() {
    return props.zoom;
  },
  set(value) {
    emits('update:zoom', value);
  },
});

const center = computed({
  get() {
    return props.center;
  },
  set(value) {
    emits('update:center', value);
  },
});

const LMap = ref(null);
const LTileLayer = ref(null);
const LMarker = ref(null);
const LPolygon = ref(null);
const LPolyline = ref(null);
const LPopup = ref(null);
const LIcon = ref(null);
const LCircle = ref(null);
const loadingLib = ref(false);

const markers = computed(() => props.objectDefinitions.filter((x) => x?.type === 'marker'));
const polygons = computed(() => props.objectDefinitions.filter((x) => x?.type === 'polygon'));
const lines = computed(() => props.objectDefinitions.filter((x) => x?.type === 'line'));

const colorStyleMap = {
  red: 'var(--color-red)',
  green: 'var(--color-green)',
  yellow: 'var(--color-yellow)',
  grey: 'rgb(217,217,217)',
  orange: 'var(--color-orange)',
  teal: 'var(--color-teal)',
  purple: 'var(--color-purple)',
  blue: 'var(--color-blue)',
};

function lineColor(color) {
  return colorStyleMap[color] || 'var(--color-data)';
}

const colorMap = {
  red: markerRed,
  green: markerGreen,
  yellow: markerYellow,
  grey: markerGrey,
  orange: markerOrange,
  teal: markerTeal,
  purple: markerPurple,
  blue: markerBlue,
};

function markerColor(color) {
  return colorMap[color] || markerDefault;
}

function emitSearch(value) {
  emits('search', value);
}

function zoomIn() {
  zoom.value += 1;
}
function zoomOut() {
  zoom.value -= 1;
}
const grayscaleRef = useStorage('lx-map-gs', 0);
const isGrayscale = shallowRef(false);

function grayscaleToggle(value) {
  grayscaleRef.value = value ? 100 : 0;
}

watch(grayscaleRef, (newValue) => {
  if (newValue > 0 && newValue < 100) isGrayscale.value = null;
  else if (newValue === 100) isGrayscale.value = true;
  else if (newValue === 0) isGrayscale.value = false;
});

const selectedBaseLayer = computed({
  get() {
    if (!props.selectedBaseLayer) {
      return props.baseLayerDefinitions[0]?.id;
    }
    return props.selectedBaseLayer;
  },
  set(value) {
    emits('update:selected-base-layer', value);
  },
});

const selectedBaseObj = computed(() =>
  props.baseLayerDefinitions.find((x) => x?.id === selectedBaseLayer.value)
);

function selectBaseLayer(value) {
  const layer = props.baseLayerDefinitions.find((x) => x?.id === value);
  selectedBaseLayer.value = layer?.id;
}

const selectedOverlayLayer = computed({
  get() {
    if (!props.selectedOverlayLayers) {
      return [props.baseLayerDefinitions[0]?.id];
    }
    return props.selectedOverlayLayers;
  },
  set(value) {
    emits('update:selected-overlay-layers', value);
  },
});

const allOverlayObj = computed(() => {
  const res = [...props.overlayLayerDefinitions];
  res.forEach((x) => {
    x.show = false;
    selectedOverlayLayer.value.forEach((y) => {
      if (x?.id === y) {
        x.show = true;
      }
    });
  });
  return res;
});

const selectedOverlayObj = computed(() => {
  const res = [];
  allOverlayObj.value.forEach((x) => {
    if (x.show) {
      res.push(x);
    }
  });
  return res;
});

function updateSelectedOverlay() {
  const res = [];
  allOverlayObj.value.forEach((x) => {
    if (x.show) {
      res.push(x?.id);
    }
  });
  selectedOverlayLayer.value = res;
}

function toggleExpand() {
  showMap.value = false;
  nextTick(() => {
    showMap.value = true;
  });
  isExpanded.value = !isExpanded.value;
}

const size = [32, 32];
const iconAnchor = [14, 30];
const shadowAnchor = [10, 32];
const popupAnchor = [2, -24];

const wrapperRef = ref();
const printMode = usePrintMode();
const printSize = ref(null);

// Leaflet keeps its tiles laid out for the screen size, so paper gets the screen view scaled down, not a cut-out of it
watch(
  printMode,
  (printing) => {
    const map = wrapperRef.value?.querySelector('.map-component');
    const width = map?.offsetWidth;
    printSize.value =
      printing && width
        ? {
            width,
            height: map.offsetHeight,
            zoom: Math.min(1, remToPx(PRINT_AREA_WIDTH_REM) / width),
          }
        : null;
  },
  { flush: 'sync' }
);

const mapStyle = computed(() => ({
  '--map-grayscale': grayscaleRef.value / 100,
  colorScheme: props.ignoreThemeChange ? 'light' : null,
  ...(printSize.value && {
    '--map-print-width': `${printSize.value.width}px`,
    '--map-print-height': `${printSize.value.height}px`,
    '--map-print-zoom': printSize.value.zoom,
  }),
}));

const location = ref();
const locationAccuracy = ref();

function showPosition(position) {
  location.value = { lat: position?.coords?.latitude, lng: position?.coords?.longitude };
  locationAccuracy.value = position?.coords?.accuracy;
}

const watchPositionId = ref();
function getLocation() {
  if (navigator.geolocation) {
    watchPositionId.value = navigator.geolocation.watchPosition(showPosition);
  }
}

function centerLocation() {
  if (locationAccuracy.value > 5000) zoom.value = 11;
  else if (locationAccuracy.value > 1000) zoom.value = 13;
  else zoom.value = 16;

  setTimeout(() => {
    center.value = { lat: location.value?.lat, lng: location.value?.lng };
  }, 300);
}

watch(
  () => props.hasUserLocation,
  (newVal) => {
    if (newVal) getLocation();
    else navigator.geolocation.clearWatch(watchPositionId.value);
  }
);

const BUILT_IN_GROUPS = createBuiltInGroups(['misc', 'zoom', 'fullscreen']);

const toolbarActionGroups = computed(() => [
  ...BUILT_IN_GROUPS,
  ...(props.actionGroupDefinitions || []),
]);

const toolbarActions = computed(() => {
  const actionsDefault = [
    {
      id: 'isGrayscale',
      name: displayTexts.value.grayscale,
      title: displayTexts.value.grayscale,
      groupId: 'misc',
      area: 'right',
      kind: 'toggle',
      value: isGrayscale.value,
    },
    {
      id: 'additionalOptions',
      kind: 'slot',
      groupId: 'misc',
      area: 'right',
    },
    {
      id: 'zoomIn',
      name: displayTexts.value.zoomIn,
      icon: 'zoom-in',
      groupId: 'zoom',
      area: 'right',
    },
    {
      id: 'zoomOut',
      name: displayTexts.value.zoomOut,
      icon: 'zoom-out',
      groupId: 'zoom',
      area: 'right',
    },
    {
      id: 'fullscreen',
      name: isExpanded.value ? displayTexts.value.collapse : displayTexts.value.expand,
      icon: isExpanded.value ? 'collapse' : 'expand',
      groupId: 'fullscreen',
      area: 'right',
    },
  ];

  if (props.hasUserLocation) {
    actionsDefault.splice(1, 0, {
      id: 'currentLocation',
      name: displayTexts.value.currentLocation,
      icon: 'location-current',
      groupId: 'misc',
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

const insideFullscreenOverlay = computed(() => isExpanded.value);

function toolbarActionClick(id, context = {}) {
  switch (id) {
    case 'isGrayscale':
      grayscaleToggle(context.value);
      break;
    case 'currentLocation':
      centerLocation();
      break;
    case 'zoomIn':
      zoomIn();
      break;
    case 'zoomOut':
      zoomOut();
      break;
    case 'fullscreen':
      toggleExpand();
      break;
    default:
      emits('actionClick', id, context);
  }
}

async function loadLeaflet() {
  const lib = await loadLibrary('vueLeaflet');

  LMap.value = lib.LMap;
  LTileLayer.value = lib.LTileLayer;
  LMarker.value = lib.LMarker;
  LPolygon.value = lib.LPolygon;
  LPolyline.value = lib.LPolyline;
  LPopup.value = lib.LPopup;
  LIcon.value = lib.LIcon;
  LCircle.value = lib.LCircle;

  loadingLib.value = false;
}

onMounted(async () => {
  loadingLib.value = true;
  await loadLeaflet();
  if (grayscaleRef.value > 0 && grayscaleRef.value < 100) isGrayscale.value = null;
  else isGrayscale.value = grayscaleRef.value === 100;
  if (props.hasUserLocation) getLocation();
});

onUnmounted(() => {
  navigator.geolocation.clearWatch(watchPositionId.value);
});

provide('insideFullscreenOverlay', insideFullscreenOverlay);

function handleOptionClick(id, { value } = {}) {
  if (props.baseLayerDefinitions.some((layer) => layer.id === value)) {
    selectBaseLayer(value);
    return;
  }

  const overlay = allOverlayObj.value.find((layer) => layer.id === id);
  if (overlay) {
    overlay.show = value;
    updateSelectedOverlay();
  }
}

const additionalOptions = computed(() => {
  const actions = [];

  if (props.baseLayerDefinitions?.length > 1) {
    props.baseLayerDefinitions.forEach((layer) => {
      actions.push({
        id: layer?.id,
        groupId: 'baseLayers',
        selected: layer?.id === selectedBaseLayer?.value,
        name: layer?.name,
        icon: 'map',
      });
    });
  }

  if (props.overlayLayerDefinitions?.length > 0) {
    allOverlayObj.value.forEach((layer) => {
      actions.push({
        id: layer?.id,
        kind: 'toggle',
        label: layer?.name,
        value: layer.show,
        groupId: 'overlayLayers',
      });
    });
  }

  return actions;
});

const additionalOptionsGroups = computed(() => [
  {
    id: 'baseLayers',
    kind: 'tags',
  },
  {
    id: 'overlayLayers',
    label: displayTexts.value.overlayLayers,
  },
  {
    id: 'grayscale',
    label: displayTexts.value.grayscale,
  },
]);
</script>
<template>
  <div
    :id="id"
    class="lx-map lx-complex-displayer"
    ref="wrapperRef"
    :style="mapStyle"
    :class="[{ 'lx-map-fullscreen': isExpanded }, { 'theme-change': !ignoreThemeChange }]"
  >
    <!-- label="" keeps the spinner captionless; the announcement comes from texts -->
    <LxLoaderView :loading="loadingLib" label="" :texts="loaderViewTexts">
      <LxToolbar
        v-if="showToolbar"
        :id="`${id}-toolbar`"
        class="lx-embedded-toolbar"
        :actionDefinitions="toolbarActions"
        :actionGroupDefinitions="toolbarActionGroups"
        defaultArea="right"
        :hasSearch="hasSearch"
        searchSide="server"
        :texts="displayTexts"
        :sticky="stickyToolbar"
        :wrapperRef="wrapperRef"
        @actionClick="toolbarActionClick"
        @hotkeyToggle="(detail) => emits('hotkeyToggle', detail)"
        @search="emitSearch"
      >
        <template #additionalOptions>
          <LxDropDownMenu
            :id="`${id}-actions-menu`"
            :actionDefinitions="additionalOptions"
            :actionGroupDefinitions="additionalOptionsGroups"
            @actionClick="handleOptionClick"
          >
            <LxButton
              :id="`${id}-overflow-button`"
              icon="overflow-menu"
              kind="ghost"
              :label="displayTexts.moreOptions"
              variant="icon-only"
              tabindex="-1"
            />
            <template #panel>
              <div class="lx-button-set lx-dropdown-menu-group">
                <div class="lx-label">{{ displayTexts.grayscale }}</div>
                <LxNumberInput
                  :id="`${id}-grayscale`"
                  v-model="grayscaleRef"
                  :min="0"
                  :max="100"
                  :step="1"
                  :disableArrowKeys="true"
                  @click.stop
                />
              </div>
            </template>
          </LxDropDownMenu>
        </template>
        <slot name="toolbar" />
      </LxToolbar>
      <LMap
        v-model:zoom="zoom"
        v-model:center="center"
        class="map-component lx-complex-displayer-content"
        :options="{ zoomControl: false }"
        v-if="showMap && baseLayerDefinitions?.length > 0"
      >
        <LTileLayer
          :id="selectedBaseObj?.id"
          :url="selectedBaseObj?.url"
          layer-type="base"
          :visible="selectedBaseObj?.visible"
          :name="selectedBaseObj?.name"
          :opacity="selectedBaseObj?.opacity"
          :attribution="selectedBaseObj?.attribution"
        />
        <LTileLayer
          v-for="layer in selectedOverlayObj"
          :key="layer?.id"
          :id="layer?.id"
          :url="layer?.url"
          layer-type="overlay"
          :visible="layer?.visible"
          :name="layer?.name"
          :opacity="layer?.opacity"
          :attribution="layer?.attribution"
        />
        <LMarker v-model:lat-lng="location" v-if="hasUserLocation && location">
          <LIcon :iconUrl="markerCurrent" :iconSize="size" />
        </LMarker>
        <LCircle
          :lat-lng="location"
          :radius="locationAccuracy"
          v-if="hasUserLocation && location"
          :options="{ stroke: false }"
        />
        <LMarker
          v-for="marker in markers"
          :key="marker?.id"
          v-model:lat-lng="marker.location"
          :draggable="marker?.draggable"
          :attribution="marker?.attribution"
        >
          <LPopup v-if="marker?.value">
            {{ marker?.value }}
          </LPopup>
          <LIcon
            :iconUrl="markerColor(marker?.color)"
            :shadowUrl="markerShadow"
            :icon-anchor="iconAnchor"
            :shadow-anchor="shadowAnchor"
            :iconSize="size"
            :shadow-size="size"
            :popupAnchor="popupAnchor"
          />
        </LMarker>
        <LPolygon
          v-for="polygon in polygons"
          :key="polygon?.id"
          :lat-lngs="polygon.location"
          :color="lineColor(polygon?.color)"
        >
          <LPopup v-if="polygon?.value">{{ polygon?.value }}</LPopup>
        </LPolygon>
        <LPolyline
          v-for="line in lines"
          :key="line?.id"
          :lat-lngs="line?.location"
          :color="lineColor(line?.color)"
        >
          <LPopup v-if="line?.value">{{ line?.value }}</LPopup>
        </LPolyline>
      </LMap>
      <LxEmptyState
        :id="`${id}-error-state`"
        v-else-if="baseLayerDefinitions?.length === 0"
        :label="displayTexts.errorTitle"
        :description="displayTexts.errorDescription"
        icon="invalid"
      />
    </LxLoaderView>
  </div>
</template>
