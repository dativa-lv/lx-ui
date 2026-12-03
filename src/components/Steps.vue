<script setup>
import { computed, ref } from 'vue';
import LxIcon from '@/components/Icon.vue';
import LxLoader from '@/components/Loader.vue';
import LxInfoWrapper from '@/components/InfoWrapper.vue';
import { generateUUID } from '@/utils/stringUtils';
import { getDisplayTexts } from '@/utils/generalUtils';
import usePrintMode from '@/hooks/usePrintMode';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  modelValue: { type: String, default: null },
  items: { type: Array, required: true },
  kind: { type: String, default: 'default' }, // 'default', 'compact'
  idAttribute: { type: String, default: 'id' },
  nameAttribute: { type: String, default: 'name' },
  descriptionAttribute: { type: String, default: 'description' },
  stateAttribute: { type: String, default: 'state' },
  loading: { type: Boolean, default: false },
  busy: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  texts: { type: Object, default: () => ({}) },
});

const textsDefault = {
  printStepLabel: 'Procesa posms:',
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxSteps'));

const emits = defineEmits(['update:modelValue']);
const model = computed({
  get() {
    return props.modelValue;
  },
  set(value) {
    emits('update:modelValue', value);
  },
});

const myElement = computed(
  // TODO: Replace 'code' with props.idAttribute with breaking changes version
  () => props.items?.findIndex((element) => element.code === model.value) + 1
);

const isDisabledLoadingBusy = computed(() => {
  let ret = false;
  if (props.disabled || props.loading || props.busy) {
    ret = true;
  }
  return ret;
});

const printStep = computed(() => {
  const index = props.items?.findIndex((item) =>
    model.value ? item[props.idAttribute] === model.value : item[props.stateAttribute] === 'current'
  );
  if (index === undefined || index < 0) return null;
  const item = props.items[index];
  return {
    name: [item[props.nameAttribute], item[props.descriptionAttribute]].filter(Boolean).join('; '),
    position: `${index + 1}/${props.items.length}`,
  };
});

const fillingUp = computed(() => (myElement.value / props.items?.length) * 100);
const color = ref('--color-brand');

const printMode = usePrintMode();
</script>

<template>
  <div
    :id="id"
    :data-id="id"
    data-component="lx-steps"
    class="lx-steps-container-wrapper"
    :class="{ 'lx-steps-compact': kind === 'compact' }"
  >
    <p v-if="printMode && printStep" class="lx-print lx-steps-print">
      {{ displayTexts.printStepLabel }} <span class="lx-primary">{{ printStep.name }}</span>
      {{ printStep.position }}
    </p>
    <div v-if="kind === 'default'" class="lx-steps-slider">
      <div
        class="lx-steps-filled-slider"
        :style="`width: ${fillingUp}%; background-color: var(${color})`"
      ></div>
      <div class="lx-steps-full-slider"></div>
    </div>

    <div class="lx-steps-data">
      <div
        class="lx-steps-data-block lx-aligned-row"
        v-for="item in items"
        :key="item[idAttribute]"
        :id="`${id}-step-${item[idAttribute]}`"
      >
        <LxIcon
          v-if="(busy && item[stateAttribute] !== 'current') || !busy"
          customClass="lx-steps-icon lx-first-line-icon"
          :style="{
            fill:
              item[stateAttribute] === 'invalid'
                ? 'var(--color-bad)'
                : isDisabledLoadingBusy
                  ? 'var(--color-disabled-background)'
                  : item[stateAttribute] === 'current' || item[stateAttribute] === 'complete'
                    ? 'var(--color-brand)'
                    : null,
          }"
          :value="
            (() => {
              switch (item[stateAttribute]) {
                case 'current':
                  return 'incomplete';
                case 'invalid':
                  return 'invalid';
                case 'complete':
                  return 'notification-success';
                default:
                  return 'unselected';
              }
            })()
          "
        />
        <div
          class="lx-steps-loader lx-first-line-icon"
          v-if="busy && item[stateAttribute] === 'current'"
        >
          <LxLoader :loading="true" size="s" />
        </div>

        <div class="lx-first-line-text">
          <div
            class="lx-steps-label"
            v-if="kind === 'default' || (kind === 'compact' && item[idAttribute] === model)"
          >
            <strong>{{ item?.[nameAttribute] }} </strong>
          </div>
          <div class="lx-steps-description" v-if="kind === 'default'">
            <p class="lx-description">{{ item?.[descriptionAttribute] }}</p>
          </div>
        </div>
      </div>

      <div
        class="lx-steps-data-block lx-steps-data-block-small"
        :class="{ 'lx-selected': item[idAttribute] === model }"
        v-for="item in items"
        :key="item[idAttribute]"
        :id="`${id}-step-small-${item[idAttribute]}`"
      >
        <LxInfoWrapper :id="`${id}-step-small-${item[idAttribute]}-info`">
          <div
            class="lx-steps-data-block-small-content"
            :class="{ 'lx-aligned-row': kind === 'compact' }"
          >
            <LxIcon
              v-if="(busy && item[stateAttribute] !== 'current') || !busy"
              :customClass="
                kind === 'compact' ? 'lx-steps-icon lx-first-line-icon' : 'lx-steps-icon'
              "
              :style="{
                fill:
                  item[stateAttribute] === 'invalid'
                    ? 'var(--color-bad)'
                    : isDisabledLoadingBusy
                      ? 'var(--color-disabled-background)'
                      : item[stateAttribute] === 'current' || item[stateAttribute] === 'complete'
                        ? 'var(--color-brand)'
                        : null,
              }"
              :value="
                (() => {
                  switch (item[stateAttribute]) {
                    case 'current':
                      return 'incomplete';
                    case 'invalid':
                      return 'invalid';
                    case 'complete':
                      return 'notification-success';
                    default:
                      return 'unselected';
                  }
                })()
              "
            />
            <div
              class="lx-steps-loader"
              :class="{ 'lx-first-line-icon': kind === 'compact' }"
              v-if="busy && item[stateAttribute] === 'current'"
            >
              <LxLoader :loading="true" size="s" />
            </div>

            <div :class="{ 'lx-first-line-text': kind === 'compact' }">
              <div class="lx-steps-label">
                <strong>{{ item?.[nameAttribute] }} </strong>
              </div>
              <div class="lx-steps-description" v-if="kind === 'default'">
                <p class="lx-description">{{ item?.[descriptionAttribute] }}</p>
              </div>
            </div>
          </div>
          <template #panel>
            <div v-for="item in items" :key="item[idAttribute]">
              <LxIcon
                v-if="(busy && item[stateAttribute] !== 'current') || !busy"
                customClass="lx-steps-icon"
                :value="
                  (() => {
                    switch (item[stateAttribute]) {
                      case 'current':
                        return 'incomplete';
                      case 'invalid':
                        return 'invalid';
                      case 'complete':
                        return 'notification-success';
                      default:
                        return 'unselected';
                    }
                  })()
                "
              />
              <div class="lx-steps-loader" v-if="busy && item[stateAttribute] === 'current'">
                <LxLoader :loading="true" size="s" />
              </div>

              <div>
                <div class="lx-steps-label">
                  <strong>{{ item?.[nameAttribute] }} </strong>
                </div>
                <div class="lx-steps-description">
                  <p class="lx-description">{{ item?.[descriptionAttribute] }}</p>
                </div>
              </div>
            </div>
          </template>
        </LxInfoWrapper>
      </div>
    </div>
  </div>
</template>
