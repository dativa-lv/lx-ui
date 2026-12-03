<script setup>
import { computed, watch } from 'vue';
import LxIcon from '@/components/Icon.vue';
import { generateUUID } from '@/utils/stringUtils';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  modelValue: {
    type: Array,
    default: () => [],
  },
});

const emit = defineEmits(['update:modelValue']);

const model = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
});

const deleteNotification = (uid) => {
  model.value = model.value.filter((n) => n.uid !== uid);
};

const displayNotification = (notification) => {
  if (notification && notification.autoCloseSeconds) {
    setTimeout(() => {
      deleteNotification(notification.uid);
    }, notification.autoCloseSeconds * 1000);
  }
};

function getRole(type) {
  return type === 'warning' || type === 'error' ? 'alert' : 'status';
}

function getIcon(type) {
  let ret;
  switch (type) {
    case 'warning':
      ret = 'notification-warning';
      break;
    case 'error':
      ret = 'notification-error';
      break;
    case 'success':
      ret = 'notification-success';
      break;
    case 'info':
    default:
      ret = 'notification-info';
      break;
  }
  return ret;
}

watch(
  () => model.value.length,
  () => {
    model.value.forEach((notification) => {
      displayNotification(notification);
    });
  },
  { immediate: true }
);
</script>

<template>
  <ul :id="id" class="lx-notification-list" data-component="lx-notification">
    <transition-group name="slide-left">
      <li
        :role="getRole(notification.type)"
        :id="`notification-${notification.uid}`"
        v-for="notification in model"
        :key="notification.uid"
        class="lx-notification-wrapper"
        @click="deleteNotification(notification.uid)"
        @keydown.enter="deleteNotification(notification.uid)"
        @keydown.space="deleteNotification(notification.uid)"
      >
        <div
          class="lx-notification"
          :class="[
            { 'lx-notification-info': notification.type === 'info' },
            { 'lx-notification-success': notification.type === 'success' },
            { 'lx-notification-warning': notification.type === 'warning' },
            { 'lx-notification-error': notification.type === 'error' },
          ]"
        >
          <div class="lx-notification-icon lx-first-line-icon">
            <LxIcon :value="getIcon(notification.type)" />
          </div>
          <div class="lx-notification-content-wrapper lx-first-line-text">
            <div class="lx-primary">{{ notification.title }}</div>
            <div class="lx-secondary" v-if="notification.subtitle">{{ notification.subtitle }}</div>
          </div>
          <LxIcon class="lx-close-icon" value="close" />
        </div>
      </li>
    </transition-group>
  </ul>
</template>
