<script setup>
import { computed, onMounted } from 'vue';
import LxButton from '@/components/Button.vue';
import LxForm from '@/components/forms/Form.vue';
import { getDisplayTexts } from '@/utils/generalUtils';
import { generateUUID } from '@/utils/stringUtils';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  modelValue: { type: Array, default: null },
  readOnly: { type: Boolean, default: false },
  columnCount: { type: Number, default: 1 },
  kind: { type: String, default: 'default' }, // default || compact
  requiredMode: { type: String, default: 'optional' }, // required || required-asterisk || optional
  canAddItems: { type: Boolean, default: true },
  texts: { type: Object, default: () => ({}) },
});

const emits = defineEmits(['update:modelValue']);

const model = computed({
  get() {
    return props.modelValue;
  },
  set(value) {
    emits('update:modelValue', value);
  },
});

const textsDefault = {
  removeItem: 'Dzēst ierakstu',
  addButtonLabel: 'Pievienot ierakstu',
};

const displayTexts = computed(() =>
  getDisplayTexts(props.texts, textsDefault, 'LxAppendableListSimple')
);

function removeItem(index) {
  model.value.splice(index, 1);
}
function addItem() {
  let res = [];
  if (props.modelValue) {
    res = [...model.value];
    res.push('');
  } else res.push('');
  model.value = res;
}

onMounted(() => {
  model.value = props.modelValue;
});
</script>
<template>
  <div
    :id="id"
    class="lx-appendable-list lx-appendable-list-simple lx-region-component"
    :class="[{ 'lx-appendable-list-compact': kind === 'compact' }]"
  >
    <div v-for="(item, index) in model" :key="index" class="lx-appendable-list-item">
      <LxForm
        :id="`${id}-${index}-form`"
        kind="stripped"
        :columnCount="columnCount"
        :requiredMode="props.requiredMode"
      >
        <slot name="customItem" v-bind="{ item, index }" />
      </LxForm>

      <div class="appendable-list-remove-button-wrapper">
        <div class="appendable-list-remove">
          <LxButton
            v-if="!readOnly"
            :id="`${id}-remove-${index}`"
            icon="remove-item"
            variant="icon-only"
            :label="displayTexts.removeItem"
            :destructive="true"
            kind="ghost"
            @click="removeItem(index)"
          />
        </div>
      </div>
    </div>
    <div>
      <LxButton
        v-if="!readOnly && canAddItems"
        :id="`${id}-add-button`"
        kind="tertiary"
        :label="displayTexts.addButtonLabel"
        icon="add-item"
        @click="addItem"
      />
    </div>
  </div>
</template>
