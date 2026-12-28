<script setup>
import { ref, computed, nextTick, provide, watch, onUnmounted } from 'vue';
import LxButton from '@/components/Button.vue';
import LxActionButton from '@/components/ActionButton.vue';
import LxIllustration from '@/components/Illustration.vue';
import { generateUUID } from '@/utils/stringUtils';
import { flattenNestedActions, resolveActionGroups } from '@/utils/actionDefinitionsUtils';
import { logWarn } from '@/utils/devUtils';
import { getDisplayTexts } from '@/utils/generalUtils';
import useLx from '@/hooks/useLx';
import { useFocusTrap } from '@vueuse/integrations/useFocusTrap';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  label: { type: String, default: null },
  description: { type: String, default: null },
  kind: { type: String, default: 'default' }, // default, question, info, warning, error, success, custom
  pictogram: { type: String, default: null },
  actionGroupDefinitions: { type: Array, default: null },
  actionDefinitions: { type: Array, default: () => [] },
  escEnabled: { type: Boolean, default: true },
  disableClosing: { type: Boolean, default: false },
  buttonSecondaryIsCancel: { type: Boolean, default: false },
  texts: { type: Object, default: () => ({}) },
});

const textsDefault = {
  close: 'Aizvērt',
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxDialog'));

const emits = defineEmits(['close', 'actionClick']);

const isOpen = ref(false);
const modalRef = ref();
const insideModal = ref(true);

const { activate, deactivate } = useFocusTrap(modalRef, {
  allowOutsideClick: true,
  initialFocus: false,
  escapeDeactivates: false, // handled manually
});

function open() {
  if (isOpen.value) {
    return;
  }
  isOpen.value = true;

  nextTick(() => {
    activate();
    modalRef.value.focus();
  });
}

function close(source = null) {
  if ((source === 'esc' && !props.escEnabled) || isOpen.value === false) {
    return;
  }

  isOpen.value = false;
  emits('close');

  deactivate();
}

function handleActionClick(action) {
  if (action?.kind === 'secondary' && props.buttonSecondaryIsCancel) {
    close();
    return;
  }
  emits('actionClick', action?.id, {});
}

const actionDefinitionsResolved = computed(
  () =>
    flattenNestedActions(
      resolveActionGroups(props.actionDefinitions, props.actionGroupDefinitions),
      { inheritKind: true }
    ) || []
);

const actionDefinitionsDisplay = computed(() => {
  let primary =
    actionDefinitionsResolved.value?.filter((action) => action?.kind === 'primary') || [];
  if (primary.length === 0) {
    primary = actionDefinitionsResolved.value?.filter((action) => !action?.kind) || [];
  }
  const secondary =
    actionDefinitionsResolved.value?.filter((action) => action?.kind === 'secondary') || [];

  const env = useLx().getGlobals()?.environment;
  if (primary.length > 1) {
    logWarn(
      `LxDialog [${props.id}]: Only one primary action is allowed. All other primary actions will be ignored`,
      env
    );
  }
  if (secondary.length > 1) {
    logWarn(
      `LxDialog [${props.id}]: Only one secondary action is allowed. All other secondary actions will be ignored`,
      env
    );
  }
  return [...primary.slice(0, 1), ...secondary.slice(0, 1)];
});

const dialogRole = computed(() =>
  props.kind === 'warning' || props.kind === 'error' ? 'alertdialog' : 'dialog'
);

const illustrationMap = {
  default: 'question',
  question: 'question',
  info: 'info',
  warning: 'warning',
  error: 'error',
  success: 'success',
};

const colorMap = {
  default: 'var(--color-data)',
  question: 'var(--color-data)',
  info: 'var(--color-data)',
  warning: 'var(--color-warning)',
  error: 'var(--color-error)',
  success: 'var(--color-success)',
  custom: 'var(--color-data)',
};

function ifModalsExist() {
  const modalsContainer = document.getElementById('modals');
  return modalsContainer && modalsContainer.children.length > 0;
}

watch(isOpen, (newIsOpen) => {
  if (newIsOpen) {
    document.body.classList.add('no-scroll-modal');
  }
  nextTick(() => {
    if (!newIsOpen && !ifModalsExist()) {
      document.body.classList.remove('no-scroll-modal');
    }
  });
});

onUnmounted(() => {
  if (!ifModalsExist()) {
    document.body.classList.remove('no-scroll-modal');
  }
});

provide('insideModal', insideModal);

defineExpose({ open, close });
</script>
<template>
  <teleport to="#modals" v-if="isOpen">
    <div>
      <div
        class="lx-curtain"
        :class="[{ 'lx-visible': isOpen }]"
        v-if="isOpen"
        ref="modalRef"
        tabindex="-1"
        @keydown.esc="close('esc')"
      >
        <div
          :id="id"
          data-component="lx-dialog"
          class="lx-modal lx-dialog lx-modal-s"
          :aria-labelledby="`${id}-label`"
          :aria-describedby="`${id}-description`"
          :role="dialogRole"
        >
          <header ref="modalHeader">
            <div class="lx-dialog-header-content">
              <div class="illustration-wrapper">
                <LxIllustration
                  :value="kind !== 'custom' ? illustrationMap[kind] : pictogram"
                  :style="`--modal-illustration-color: ${colorMap[kind]}`"
                />
              </div>
              <div v-if="label" :id="`${id}-label`" class="lx-primary">{{ label }}</div>
            </div>
            <LxButton
              v-if="!disableClosing"
              :id="`${id}-close-button`"
              icon="close"
              kind="ghost"
              :label="displayTexts?.close"
              variant="icon-only"
              @click="close()"
            />
          </header>
          <article class="lx-main" ref="modalContent" tabindex="-1">
            <div v-if="description" :id="`${id}-description`">{{ description }}</div>
          </article>
          <footer
            ref="modalFooter"
            class="lx-button-set"
            :class="[
              {
                'lx-two-buttons': actionDefinitionsDisplay?.length === 2,
              },
            ]"
          >
            <template v-if="actionDefinitionsDisplay?.length > 0">
              <LxActionButton
                v-for="action in actionDefinitionsDisplay"
                :key="action?.id"
                :action="action"
                :confirmable="false"
                :omit="['icon', 'iconSet', 'variant']"
                :id="`${id}-action-${action?.id}`"
                @click="handleActionClick(action)"
              />
            </template>
          </footer>
        </div>
      </div>
    </div>
  </teleport>
</template>
