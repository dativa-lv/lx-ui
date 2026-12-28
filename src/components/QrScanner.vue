<script setup>
import { ref, onMounted, nextTick, computed, watch, inject } from 'vue';
import LxButton from '@/components/Button.vue';
import LxIcon from '@/components/Icon.vue';
import LxEmptyState from '@/components/EmptyState.vue';
import LxLoader from '@/components/Loader.vue';
import LxToolbar from '@/components/Toolbar.vue';
import LxInfoWrapper from '@/components/InfoWrapper.vue';
import { generateUUID } from '@/utils/stringUtils';
import { clampText, getDisplayTexts, isDefined } from '@/utils/generalUtils';
import { loadLibrary } from '@/utils/libLoader';
import { useBuilderRegistration } from '@/utils/builderUtils';
import { createBuiltInGroups } from '@/utils/actionDefinitionsUtils';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  formats: {
    type: Array,
    default: () => ['qr_code'],
    options: [
      'aztec',
      'code_128',
      'code_39',
      'code_93',
      'codabar',
      'databar',
      'databar_expanded',
      'data_matrix',
      'dx_film_edge',
      'ean_13',
      'ean_8',
      'itf',
      'maxi_code',
      'micro_qr_code',
      'pdf417',
      'qr_code',
      'rm_qr_code',
      'upc_a',
      'upc_e',
      'linear_codes',
      'matrix_codes',
    ],
    group: 'additional',
    sequence: 4,
  },
  hasFileUploader: { type: Boolean, default: true, group: 'main', sequence: 2 },
  selectionKind: {
    type: String,
    default: 'single',
    options: ['single', 'multiple'],
    group: 'main',
    sequence: 1,
  },
  cameraSwitcherMode: {
    type: String,
    default: 'list',
    options: ['list', 'toggle'],
    group: 'main',
    sequence: 5,
  },
  hasFlashlightToggle: { type: Boolean, default: false, group: 'main', sequence: 3 },
  showAlerts: { type: Boolean, default: true, group: 'main', sequence: 4 },
  helperText: { type: String, default: null, group: 'main', sequence: 6 },
  helperTextKind: {
    type: String,
    default: 'label',
    options: ['label', 'icon'],
    group: 'main',
    sequence: 7,
  },
  labelId: { type: String, default: null, group: 'additional', sequence: 6 },
  stickyToolbar: { type: Boolean, default: false, group: 'additional', sequence: 3 },
  actionDefinitions: { type: Array, default: () => [], group: 'additional', sequence: 1 },
  actionGroupDefinitions: { type: Array, default: null, group: 'additional', sequence: 2 },
  texts: { type: Object, default: () => ({}), group: 'additional', sequence: 5 },
  builderOptions: {
    type: Object,
    default: () => ({
      innerComponent: false,
      componentStack: null,
      schemaPath: null,
      useRegistry: false,
    }),
  },
});

const textsDefault = {
  notAllowedError: 'Nav piešķirta atļauja izmantot kameru',
  notFoundError: 'Neviena kamera nav atrasta',
  notReadableError: 'Kameru jau izmanto cita lietotne',
  error: 'Nesanāca nolasīt kodu',
  errorLabel: 'Kļūda',
  success: 'Kods veiksmīgi noskenēts',
  continueScanning: 'Turpināt skenēšanu',
  dragHere: 'Ievelciet datni šeit',
  changeCamera: 'Mainīt kameru',
  scanFile: 'Skenēt datni',
  reloadPage: 'Pārlādēt lapu',
  toggleFlashlight: 'Zibspuldze',
  helperTextLabel: 'Papildinformācija',
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxQrScanner'));

const hasHelperText = computed(() => isDefined(props.helperText) && props.helperText !== '');
const helperTextClamped = computed(() => clampText(props.helperText));
const showInlineHelper = computed(() => hasHelperText.value && props.helperTextKind === 'label');
const showInfoHelper = computed(() => hasHelperText.value && props.helperTextKind === 'icon');

const emits = defineEmits(['update', 'error', 'actionClick', 'hotkeyToggle']);

const accepted = ref(false);
const error = ref(false);
const errorMessage = ref();
const dragOver = ref(false);
const loading = ref(true);
const refreshError = ref(false);

let QrcodeStream = null;
let QrcodeDropZone = null;
let QrcodeCapture = null;

function onError(err) {
  error.value = true;
  loading.value = false;
  refreshError.value = true;
  if (dragOver.value) dragOver.value = false;

  if (err?.name === 'NotAllowedError') {
    errorMessage.value = displayTexts.value.notAllowedError;
  } else if (err?.name === 'NotFoundError') {
    errorMessage.value = displayTexts.value.notFoundError;
  } else if (err?.name === 'NotReadableError') {
    errorMessage.value = displayTexts.value.notReadableError;
  } else {
    errorMessage.value = displayTexts.value.error;
  }
  emits('error', errorMessage.value);
}

const timer = ref();

function onDetect(detectedCodes) {
  const value = JSON.stringify(detectedCodes.map((code) => code.rawValue));
  emits('update', value);
  if (dragOver.value) dragOver.value = false;
  if (detectedCodes?.length === 0 && props.showAlerts) {
    error.value = true;
    errorMessage.value = displayTexts.value.error;
  } else if (props.showAlerts) accepted.value = true;

  if (props.selectionKind === 'multiple' && props.showAlerts) {
    if (timer.value) {
      clearTimeout(timer.value);
    }
    timer.value = setTimeout(() => {
      if (accepted.value) accepted.value = false;
      if (error.value) error.value = false;
    }, 3000);
  }
}

function openCapture() {
  document.getElementById(props.id).click();
}

const camerasList = ref([]);
const selectedCamera = ref({});

const getCameraDevices = async () => {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const camerasListRaw = devices.filter((device) => device.kind === 'videoinput');
    camerasList.value = camerasListRaw;
  } catch (error_) {
    emits('error', error_);
  }
};

const showPreview = ref(false);

function switchCamera(val) {
  if (props.cameraSwitcherMode === 'list') {
    showPreview.value = false;
    selectedCamera.value = val;
    loading.value = true;
    nextTick(() => {
      showPreview.value = true;
    });
  } else if (props.cameraSwitcherMode === 'toggle') {
    showPreview.value = false;
    if (!selectedCamera.value?.facingMode || selectedCamera.value?.facingMode === 'user') {
      selectedCamera.value = { facingMode: 'environment' };
    } else selectedCamera.value = { facingMode: 'user' };
    loading.value = true;
    nextTick(() => {
      showPreview.value = true;
    });
  }
}

function changeCamera(id) {
  const camera = camerasList.value.find((cam) => cam.deviceId === id);
  if (camera) switchCamera(camera);
}

watch(
  () => props.cameraSwitcherMode,
  (newVal) => {
    if (newVal === 'toggle') {
      selectedCamera.value = { facingMode: 'environment' };
    } else if (newVal === 'list') {
      switchCamera(camerasList.value?.[0]);
    }
  }
);

function resetAccepted() {
  accepted.value = false;
}
function emptyStateAction(id) {
  if (id === 'reset') error.value = false;
  if (id === 'refresh') location.reload();
}

function dragEnter() {
  dragOver.value = true;
}

function dragLeave() {
  dragOver.value = false;
}

const torchNotSupported = ref(false);
const torch = ref(false);

function cameraOn(capabilities) {
  loading.value = false;
  if (capabilities?.torch) {
    torchNotSupported.value = false;
  } else {
    torchNotSupported.value = true;
  }
}

const showScanner = computed(() => {
  if (props.selectionKind === 'single') {
    return !accepted.value && !error.value && !loading.value;
  }
  return !loading.value && !refreshError.value;
});

const rowId = inject('rowId', ref(null));
const labelledBy = computed(() => props.labelId || rowId.value);

async function loadQrReader() {
  const lib = await loadLibrary('vueQrcodeReader');
  QrcodeStream = lib.QrcodeStream;
  QrcodeDropZone = lib.QrcodeDropZone;
  QrcodeCapture = lib.QrcodeCapture;
}

const actionsDisabled = computed(
  () => loading.value || error.value || refreshError.value || accepted.value
);

const CAMERAS_GROUP_ID = 'changeCamera';

const BUILT_IN_GROUPS = createBuiltInGroups(['flashlight', 'scanFile', 'switchCamera', 'cameras']);

const toolbarActionGroups = computed(() => [
  ...BUILT_IN_GROUPS,
  {
    builtIn: true,
    id: CAMERAS_GROUP_ID,
    nested: true,
    name: displayTexts.value.changeCamera,
    icon: 'menu',
    groupId: 'cameras',
    area: 'right',
    disabled: actionsDisabled.value,
  },
  ...(props.actionGroupDefinitions || []),
]);

const toolbarActions = computed(() => {
  const actionsDefault = [];

  if (!torchNotSupported.value && props.hasFlashlightToggle) {
    actionsDefault.push({
      id: 'flashlight',
      name: displayTexts.value.toggleFlashlight,
      title: displayTexts.value.toggleFlashlight,
      groupId: 'flashlight',
      area: 'right',
      kind: 'toggle',
      value: torch.value,
      disabled: actionsDisabled.value,
    });
  }

  if (props.hasFileUploader) {
    actionsDefault.push({
      id: 'scanFile',
      name: displayTexts.value.scanFile,
      icon: 'documents',
      groupId: 'scanFile',
      area: 'right',
      disabled: actionsDisabled.value,
    });
  }

  if (camerasList.value?.length > 1) {
    if (props.cameraSwitcherMode === 'toggle') {
      actionsDefault.push({
        id: 'switchCamera',
        name: displayTexts.value.changeCamera,
        icon: 'camera-switch',
        groupId: 'switchCamera',
        area: 'right',
        disabled: actionsDisabled.value,
      });
    } else if (props.cameraSwitcherMode === 'list') {
      const cameras = camerasList.value.map((camera) => ({
        id: `camera-${camera.deviceId}`,
        name: camera.label || camera.deviceId,
        groupId: CAMERAS_GROUP_ID,
        active: selectedCamera.value?.deviceId === camera.deviceId,
        disabled: actionsDisabled.value,
      }));

      actionsDefault.push(...cameras);
    }
  }

  const actionsBuiltIn = actionsDefault.map((a) => ({ ...a, builtIn: true }));
  const actionsExtra = props.actionDefinitions.map((a) => ({
    ...(a && typeof a === 'object' ? a : {}),
    extra: true,
    disabled: a?.disabled || actionsDisabled.value,
  }));

  return [...actionsBuiltIn, ...actionsExtra];
});

function toolbarActionClick(id, context = {}) {
  if (id === 'scanFile') {
    openCapture();
  } else if (id === 'switchCamera') {
    switchCamera();
  } else if (id.startsWith('camera-')) {
    const cameraId = id.replace('camera-', '');
    changeCamera(cameraId);
  } else {
    emits('actionClick', id, context);
  }
}

onMounted(async () => {
  await getCameraDevices();
  await loadQrReader();
  switchCamera(camerasList.value?.[0]);
});

useBuilderRegistration('LxQrScanner', props, { texts: textsDefault });
const wrapperRef = ref();
</script>

<template>
  <div class="lx-field-wrapper">
    <div
      ref="wrapperRef"
      class="lx-qr-scanner-wrapper lx-complex-input"
      :class="{ 'drag-over': dragOver }"
      :aria-labelledby="labelledBy"
      :aria-describedby="showInlineHelper || showInfoHelper ? `${id}-helper` : null"
      :data-id="id"
    >
      <LxToolbar
        v-if="camerasList?.length > 1 || hasFileUploader || hasFlashlightToggle"
        :id="`${id}-toolbar`"
        class="lx-embedded-toolbar"
        :disabled="loading"
        :actionDefinitions="toolbarActions"
        :actionGroupDefinitions="toolbarActionGroups"
        :sticky="stickyToolbar"
        :wrapperRef="wrapperRef"
        @actionClick="toolbarActionClick"
        @hotkeyToggle="(detail) => emits('hotkeyToggle', detail)"
      />
      <div
        class="lx-qr-scanner lx-input-wrapper"
        :class="{
          'lx-disabled': loading,
          'lx-invalid': error && (selectionKind !== 'multiple' || refreshError),
        }"
      >
        <Transition name="fade">
          <QrcodeStream
            v-if="showPreview"
            :torch="torch && !torchNotSupported"
            :formats="formats"
            v-show="showScanner"
            :constraints="selectedCamera"
            :paused="selectionKind === 'single' ? error || accepted : false"
            @camera-on="cameraOn"
            @detect="onDetect"
            @error="onError"
          >
            <div class="lx-qr-center" v-show="showScanner">
              <svg
                version="1.1"
                xmlns="http://www.w3.org/2000/svg"
                xmlns:xlink="http://www.w3.org/1999/xlink"
                x="0px"
                y="0px"
                viewBox="0 0 24 24"
                style="enable-background: new 0 0 24 24"
                xml:space="preserve"
              >
                <g>
                  <polygon points="1,1 6,1 6,0.7 0.6,0.7 0.6,6 1,6 	"></polygon>
                  <polygon points="17.9,0.7 17.9,1 23,1 23,6 23.3,6 23.3,0.7 	"></polygon>
                  <polygon points="22.9,23 17.9,23 17.9,23.4 23.3,23.4 23.3,18 22.9,18 	"></polygon>
                  <polygon points="1,18 0.6,18 0.6,23.4 6,23.4 6,23 1,23 	"></polygon>
                </g>
              </svg>
            </div>
          </QrcodeStream>
        </Transition>

        <Transition name="fade">
          <div v-if="loading" class="lx-qr-loader">
            <LxLoader :loading="true" />
          </div>
        </Transition>

        <div
          v-show="accepted || error"
          class="lx-qr-placeholder"
          v-if="selectionKind === 'single' || (selectionKind === 'multiple' && refreshError)"
        >
          <Transition name="fade">
            <div class="lx-qr-success" v-if="accepted">
              <div class="lx-qr-success-core">
                <LxIcon value="accept" />
                <p>{{ displayTexts.success }}</p>
                <LxButton
                  :id="`${id}-continue-button`"
                  :label="displayTexts.continueScanning"
                  @click="resetAccepted()"
                />
              </div>
            </div>
          </Transition>

          <Transition name="fade">
            <div class="lx-qr-error" v-show="error">
              <div class="lx-qr-error-core">
                <LxEmptyState
                  :id="`${id}-error-state`"
                  :label="displayTexts.errorLabel"
                  :description="errorMessage"
                  icon="invalid"
                  :action-definitions="
                    !refreshError
                      ? [{ id: 'reset', name: displayTexts.continueScanning }]
                      : [{ id: 'refresh', name: displayTexts.reloadPage, icon: 'refresh' }]
                  "
                  @actionClick="emptyStateAction"
                />
              </div>
            </div>
          </Transition>
        </div>

        <Transition name="fade">
          <div v-show="(accepted || error) && !refreshError" v-if="selectionKind === 'multiple'">
            <div class="lx-qr-notification">
              <Transition name="fade">
                <div class="lx-qr-success" v-if="accepted">
                  <LxIcon value="notification-success" />
                  <p>{{ displayTexts.success }}</p>
                </div>
              </Transition>
              <Transition name="fade">
                <div class="lx-qr-error" v-if="error && !refreshError">
                  <LxIcon value="invalid" />
                  <p>{{ displayTexts.errorLabel }}</p>
                </div>
              </Transition>
            </div>
          </div>
        </Transition>
      </div>

      <Transition name="fade">
        <QrcodeDropZone
          @detect="onDetect"
          @error="onError"
          :formats="formats"
          class="lx-qr-drag-wrapper"
          v-if="hasFileUploader"
          v-show="(!accepted && !error) || (selectionKind === 'multiple' && !refreshError)"
        >
          <div class="lx-qr-drag-zone" @dragenter="dragEnter" @dragleave="dragLeave">
            <p>{{ displayTexts.dragHere }}</p>
          </div>
        </QrcodeDropZone>
      </Transition>

      <QrcodeCapture
        v-if="hasFileUploader"
        :id="id"
        @detect="onDetect"
        @error="onError"
        :formats="formats"
        :multiple="false"
        capture="user"
        hidden
      />
    </div>

    <div class="lx-helper-text" v-if="showInlineHelper" :id="`${id}-helper`">
      {{ helperTextClamped }}
    </div>
    <template v-else-if="showInfoHelper">
      <div class="lx-helper-info-row">
        <LxInfoWrapper placement="bottom" offset-distance="6" :label="displayTexts.helperTextLabel">
          <LxIcon customClass="lx-helper-icon" value="info" />
          <span>{{ displayTexts.helperTextLabel }}</span>
          <template #panel>
            <p class="lx-data">{{ helperTextClamped }}</p>
          </template>
        </LxInfoWrapper>
      </div>
      <div class="lx-invisible" :id="`${id}-helper`">
        {{ helperTextClamped }}
      </div>
    </template>
  </div>
</template>
