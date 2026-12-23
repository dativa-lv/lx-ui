<script setup>
import { ref, onMounted, watch, computed, onUnmounted, inject, nextTick } from 'vue';
import LxButton from '@/components/Button.vue';
import LxToolbar from '@/components/Toolbar.vue';
import LxEmptyState from '@/components/EmptyState.vue';
import LxLoader from '@/components/Loader.vue';
import LxIcon from '@/components/Icon.vue';
import LxInfoWrapper from '@/components/InfoWrapper.vue';
import { lxDevUtils } from '@/utils';
import { generateUUID } from '@/utils/stringUtils';
import { clampText, getDisplayTexts, isDefined } from '@/utils/generalUtils';
import useLx from '@/hooks/useLx';
import { useBuilderRegistration } from '@/utils/builderUtils';
import { createBuiltInGroups } from '@/utils/actionDefinitionsUtils';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  modelValue: { type: String, default: null },
  cameraSwitcherMode: {
    type: String,
    default: 'toggle',
    options: ['toggle', 'list'],
    group: 'main',
    sequence: 1,
  }, // toggle || list
  hasFlashlightToggle: { type: Boolean, default: false, group: 'main', sequence: 2 },
  imageSize: {
    type: String,
    default: 'default',
    options: ['default', 'max'],
    group: 'main',
    sequence: 3,
  }, // default || max
  preferencesId: { type: String, default: 'lx-camera-settings', group: 'additional', sequence: 4 },
  labelId: { type: String, default: null, group: 'additional', sequence: 5 },
  actionDefinitions: { type: Array, default: () => [], group: 'additional', sequence: 1 },
  actionGroupDefinitions: { type: Array, default: null, group: 'additional', sequence: 2 },
  stickyToolbar: { type: Boolean, default: false, group: 'main', sequence: 4 },
  helperText: { type: String, default: null, group: 'main', sequence: 5 },
  helperTextKind: {
    type: String,
    default: 'label',
    options: ['label', 'icon'],
    group: 'main',
    sequence: 6,
  },
  texts: { type: Object, default: () => ({}), group: 'additional', sequence: 3 },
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
  errorLabel: 'Notika kļūda',
  errorDescription: 'Nav piešķirta atļauja izmantot kameru',
  reloadPage: 'Pārlādēt lapu',
  changeCamera: 'Mainīt kameru',
  takePhoto: 'Uzņemt attēlu',
  deletePhoto: 'Mēģināt vēlreiz',
  toggleFlashlight: 'Zibspuldze',
  photoTaken: 'Attēls uzņemts',
  photoDeleted: 'Attēls dzēsts',
  helperTextLabel: 'Papildinformācija',
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxCamera'));

const hasHelperText = computed(() => isDefined(props.helperText) && props.helperText !== '');
const helperTextClamped = computed(() => clampText(props.helperText));
const showInlineHelper = computed(() => hasHelperText.value && props.helperTextKind === 'label');
const showInfoHelper = computed(() => hasHelperText.value && props.helperTextKind === 'icon');

const system = useLx().getGlobals()?.systemId;

const emits = defineEmits(['update:modelValue', 'actionClick', 'hotkeyToggle']);

const model = computed({
  get() {
    return props.modelValue;
  },
  set(value) {
    emits('update:modelValue', value);
  },
});

const video = ref(null);
const canvas = ref(null);
const error = ref(false);
const loading = ref(true);
const announcementMessage = ref('');

const flashlight = ref(false);
const cameraHasFlashlight = ref(false);

function announce(message) {
  announcementMessage.value = '';
  nextTick(() => {
    announcementMessage.value = message;
  });
}

function captureImage() {
  const context = canvas.value.getContext('2d');
  if (props.imageSize === 'default') {
    canvas.value.width = video.value.videoWidth;
    canvas.value.height = video.value.videoHeight;
  }
  context.drawImage(video.value, 0, 0, canvas.value.width, canvas.value.height);
  model.value = canvas.value.toDataURL('image/jpeg');
  announce(displayTexts.value.photoTaken);
}

function deleteImage() {
  model.value = null;
  announce(displayTexts.value.photoDeleted);
}

const camerasList = ref([]);
const selectedCamera = ref({});
let stream = null;

async function getCameraDevices() {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const camerasListRaw = devices.filter((device) => device.kind === 'videoinput');
    camerasList.value = camerasListRaw;
  } catch (error_) {
    lxDevUtils.logError(
      `LxCamera [${props.id}]: Error getting camera devices: ${error_}`,
      useLx().getGlobals()?.environment
    );
  }
}

async function stopStream() {
  if (stream) {
    stream.getTracks().forEach((track) => {
      track.stop();
    });
    stream = null;
  }
}

function initializeSwitching() {
  error.value = false;
  loading.value = true;
}

function getCameraConstraints(val) {
  if (props.cameraSwitcherMode === 'list') {
    selectedCamera.value = val || camerasList.value?.[0];
    return {
      video: selectedCamera.value?.deviceId ? { deviceId: selectedCamera.value.deviceId } : true,
    };
  }

  if (props.cameraSwitcherMode === 'toggle') {
    selectedCamera.value =
      !selectedCamera.value?.facingMode || selectedCamera.value?.facingMode === 'environment'
        ? { facingMode: 'user' }
        : { facingMode: 'environment' };

    return { video: { facingMode: selectedCamera.value?.facingMode || 'environment' } };
  }

  return { video: true };
}

function saveCameraSettings(constraints) {
  localStorage.setItem(
    `${system}-${props.preferencesId}`,
    JSON.stringify({ camera: constraints?.video, flashlight: flashlight.value })
  );
}

async function startCameraStream(constraints) {
  try {
    stream = await navigator.mediaDevices.getUserMedia(constraints);
    video.value.srcObject = stream;
    saveCameraSettings(constraints);
  } catch {
    error.value = true;
  }
}

function applyStreamSettings(track, capabilities) {
  if (props.imageSize === 'max') {
    canvas.value.width = capabilities.width.max;
    canvas.value.height = capabilities.height.max;
  }

  if (props.hasFlashlightToggle) {
    cameraHasFlashlight.value = capabilities.torch || false;
    if (cameraHasFlashlight.value) {
      track.applyConstraints({ advanced: [{ torch: flashlight.value }] });
    }
  }
}

async function updateCameraSettings() {
  if (camerasList.value?.length <= 1) await getCameraDevices();
  if (!stream || (!props.hasFlashlightToggle && props.imageSize !== 'max')) return;

  const track = stream.getVideoTracks()[0];
  const capabilities = track.getCapabilities();

  applyStreamSettings(track, capabilities);
}

function handleCameraError(error_) {
  error.value = true;
  lxDevUtils.logError(
    `LxCamera [${props.id}]: Error switching cameras: ${error_}`,
    useLx().getGlobals()?.environment
  );
}

async function switchCamera(val) {
  await stopStream();
  await getCameraDevices();

  try {
    initializeSwitching();

    const constraints = getCameraConstraints(val);
    await startCameraStream(constraints);
    await updateCameraSettings();
  } catch (error_) {
    handleCameraError(error_);
  } finally {
    loading.value = false;
  }
}

async function changeCamera(actionId) {
  const camera = camerasList.value.find((x) => x?.deviceId === actionId);
  if (camera) {
    await switchCamera(camera);
  }
}

function handleActionClick(actionId) {
  if (actionId === 'refresh') {
    localStorage.removeItem(`${system}-${props.preferencesId}`);
    globalThis.location.reload();
  }
}

function isSingleInvalidCamera() {
  return camerasList.value?.length === 1 && camerasList.value[0].deviceId === '';
}

function setCameraError() {
  loading.value = false;
  error.value = true;
}

function getStoredCameraSettings() {
  const settings = localStorage.getItem(`${system}-${props.preferencesId}`);
  return settings ? JSON.parse(settings) : null;
}

function determineCameraMode(settingsObj) {
  selectedCamera.value =
    settingsObj?.camera?.facingMode === 'user'
      ? { facingMode: 'environment' }
      : { facingMode: 'user' };
}

async function initializeCameraSettings(settingsObj) {
  if (settingsObj?.camera?.facingMode) {
    determineCameraMode(settingsObj);
    await switchCamera();
  } else {
    await switchCamera(settingsObj?.camera);
  }

  if (settingsObj?.flashlight) {
    flashlight.value = true;
  }
}

const rowId = inject('rowId', ref(null));
const labelledBy = computed(() => props.labelId || rowId.value);

const cameraUnavailable = computed(() => error.value);

const CAMERAS_GROUP_ID = 'changeCamera';

const BUILT_IN_GROUPS = createBuiltInGroups(['flashlight', 'switchCamera', 'cameras']);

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
    disabled: cameraUnavailable.value,
  },
  ...(props.actionGroupDefinitions || []),
]);

const toolbarActions = computed(() => {
  const actionsDefault = [];

  if (props.hasFlashlightToggle && cameraHasFlashlight.value && !loading.value && !error.value) {
    actionsDefault.push({
      id: 'flashlight',
      name: displayTexts.value.toggleFlashlight,
      title: displayTexts.value.toggleFlashlight,
      groupId: 'flashlight',
      area: 'right',
      kind: 'toggle',
      value: flashlight.value,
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
        disabled: cameraUnavailable.value,
      });
    } else if (props.cameraSwitcherMode === 'list') {
      const cameras = camerasList.value.map((camera) => ({
        id: `camera-${camera.deviceId}`,
        name: camera.label || camera.deviceId,
        groupId: CAMERAS_GROUP_ID,
        active: selectedCamera.value?.deviceId === camera.deviceId,
        disabled: cameraUnavailable.value,
      }));

      actionsDefault.push(...cameras);
    }
  }

  const actionsBuiltIn = actionsDefault.map((a) => ({ ...a, builtIn: true }));
  const actionsExtra = props.actionDefinitions.map((a) => ({
    ...(a && typeof a === 'object' ? a : {}),
    extra: true,
    disabled: a?.disabled || cameraUnavailable.value,
  }));

  return [...actionsBuiltIn, ...actionsExtra];
});

const toolbarRef = ref(null);

function switchToolbarFocus(actionId) {
  nextTick(() => toolbarRef.value?.focusAction(actionId));
}

async function toolbarActionClick(id, value) {
  if (id === 'flashlight') {
    flashlight.value = value;
  } else if (id === 'switchCamera') {
    await switchCamera();
  } else if (id.startsWith('camera-')) {
    const cameraId = id.replace('camera-', '');
    await changeCamera(cameraId);
  } else {
    emits('actionClick', id, value);
  }
  switchToolbarFocus(id);
}

watch(
  () => flashlight.value,
  (newValue) => {
    if (stream && cameraHasFlashlight.value) {
      const [track] = stream.getVideoTracks();
      track.applyConstraints({ advanced: [{ torch: newValue }] });

      const settings = localStorage.getItem(`${system}-${props.preferencesId}`);
      const settingsObj = JSON.parse(settings);
      settingsObj.flashlight = newValue;

      localStorage.setItem(`${system}-${props.preferencesId}`, JSON.stringify(settingsObj));
    }
  }
);

watch(
  () => props.imageSize,
  (newValue) => {
    if (stream && newValue === 'max') {
      const [track] = stream.getVideoTracks();
      const capabilities = track.getCapabilities();
      canvas.value.width = capabilities.width.max;
      canvas.value.height = capabilities.height.max;
    }
  }
);

watch(
  () => props.cameraSwitcherMode,
  (newVal) => {
    if (newVal === 'toggle') {
      selectedCamera.value = { facingMode: 'user' };
    } else if (newVal === 'list') {
      switchCamera(camerasList.value?.[0]);
    }
  }
);

onMounted(async () => {
  if (isSingleInvalidCamera()) {
    setCameraError();
    return;
  }

  const settings = getStoredCameraSettings();
  if (settings) {
    await initializeCameraSettings(settings);
  } else {
    await switchCamera();
  }
});

onUnmounted(() => {
  stopStream();
});

const dataState = computed(() =>
  JSON.stringify({
    cameraSwitcherMode: props.cameraSwitcherMode,
    hasFlashlightToggle: props.hasFlashlightToggle,
    imageSize: props.imageSize,
    helperTextKind: props.helperTextKind,
  })
);

useBuilderRegistration('LxCamera', props, { texts: textsDefault, skipInnerComponent: true });
const wrapperRef = ref();
</script>

<template>
  <div
    ref="wrapperRef"
    class="lx-camera-wrapper"
    :aria-labelledby="labelledBy"
    :aria-describedby="showInlineHelper || showInfoHelper ? `${id}-helper` : null"
    :data-id="id"
    data-component="lx-camera"
    :data-state="dataState"
  >
    <div class="lx-camera lx-complex-input">
      <div
        :id="`${id}-announce`"
        class="lx-invisible"
        aria-live="polite"
        role="status"
        aria-atomic="true"
      >
        {{ announcementMessage }}
      </div>

      <LxToolbar
        v-if="!modelValue"
        ref="toolbarRef"
        class="lx-embedded-toolbar"
        :id="`${id}-toolbar`"
        :disabled="loading"
        :actionDefinitions="toolbarActions"
        :actionGroupDefinitions="toolbarActionGroups"
        :sticky="stickyToolbar"
        :wrapperRef="wrapperRef"
        @actionClick="toolbarActionClick"
        @hotkeyToggle="(detail) => emits('hotkeyToggle', detail)"
      />
      <div v-if="error && !loading" class="lx-camera-error">
        <LxEmptyState
          :id="`${id}-error-state`"
          :label="displayTexts.errorLabel"
          icon="invalid"
          :description="displayTexts.errorDescription"
          :actionDefinitions="[{ id: 'refresh', name: displayTexts.reloadPage, icon: 'refresh' }]"
          @actionClick="handleActionClick"
        />
      </div>
      <div
        v-show="!error"
        class="lx-camera-frame lx-input-wrapper"
        :class="{ 'lx-disabled': loading, 'lx-invalid': error }"
      >
        <LxLoader v-if="loading" :loading="true" />
        <!-- eslint-disable-next-line vuejs-accessibility/media-has-caption -->
        <video :id="id" v-show="!modelValue && !loading" ref="video" autoplay playsinline muted />
        <canvas ref="canvas" style="display: none" />
        <img v-if="modelValue && !loading" :src="modelValue" alt=" " />
      </div>
    </div>
    <div class="lx-camera-buttons" v-if="!error && !loading">
      <LxButton
        v-if="!modelValue"
        :id="`${id}-take-photo`"
        icon="camera"
        :label="displayTexts.takePhoto"
        @click="captureImage"
      />
      <LxButton
        v-else
        :id="`${id}-delete-photo`"
        icon="cancel"
        :label="displayTexts.deletePhoto"
        kind="tertiary"
        @click="deleteImage"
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
