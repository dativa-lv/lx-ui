<script setup>
import { computed, ref } from 'vue';
import LxInfoWrapper from '@/components/InfoWrapper.vue';
import LxAvatar from '@/components/Avatar.vue';
import LxIcon from '@/components/Icon.vue';
import LxRow from '@/components/forms/Row.vue';
import LxEmptyValue from '@/components/EmptyValue.vue';
import { getDisplayTexts } from '@/utils/generalUtils';
import { generateUUID } from '@/utils/stringUtils';
import useLx from '@/hooks/useLx';
import { useBuilderRegistration } from '@/utils/builderUtils';
import usePrintMode from '@/hooks/usePrintMode';

const props = defineProps({
  id: { type: String, default: () => generateUUID() },
  value: { type: [String, Object], default: null },
  kind: {
    type: String,
    default: null,
    options: ['default', 'initials'],
    group: 'main',
    sequence: 1,
  }, // 'default', 'initials'
  name: { type: String, default: null, group: 'main', sequence: 7 },
  size: { type: String, default: 'm', options: ['s', 'm', 'l'], group: 'main', sequence: 2 }, // 's', 'm', 'l' */
  variant: {
    type: String,
    default: 'full',
    options: ['full', 'icon-only'],
    group: 'main',
    sequence: 3,
  }, // 'full', 'icon-only'
  description: { type: String, default: null, group: 'main', sequence: 8 },
  role: { type: String, default: null, group: 'main', sequence: 9 },
  institution: { type: String, default: null, group: 'main', sequence: 10 },
  icon: { type: String, default: null, group: 'main', sequence: 4 },
  iconSet: {
    type: String,
    default: null,
    options: ['cds', 'material', 'brand', 'phosphor'],
    group: 'main',
    sequence: 5,
  },
  idAttribute: { type: String, default: 'id', group: 'additional', sequence: 1 },
  nameAttribute: { type: String, default: 'name', group: 'additional', sequence: 2 },
  firstNameAttribute: { type: String, default: 'firstName', group: 'additional', sequence: 3 },
  lastNameAttribute: { type: String, default: 'lastName', group: 'additional', sequence: 4 },
  descriptionAttribute: { type: String, default: 'description', group: 'additional', sequence: 5 },
  roleAttribute: { type: String, default: 'role', group: 'additional', sequence: 6 },
  institutionAttribute: { type: String, default: 'institution', group: 'additional', sequence: 7 },
  iconAttribute: { type: String, default: 'icon', group: 'additional', sequence: 8 },
  iconSetAttribute: { type: String, default: 'iconSet', group: 'additional', sequence: 9 },
  maxLength: { type: Number, default: 3, group: 'main', sequence: 6 },
  customAttributes: { type: Array, default: () => [], group: 'additional', sequence: 10 },
  customRole: { type: String, default: null, group: 'additional', sequence: 11 },
  focusable: { type: Boolean, default: true, group: 'additional', sequence: 12 },
  texts: { type: Object, default: () => ({}), group: 'additional', sequence: 13 },
  builderOptions: {
    type: Object,
    default: () => ({
      useRegistry: false,
      schemaPath: null,
      componentStack: null,
      customItemPath: null,
    }),
  },
});

const textsDefault = {
  emptyValue: 'Nav norādīts',
  name: 'Vārds, uzvārds',
  description: 'Apraksts',
  role: 'Loma',
  institution: 'Iestāde',
  multiplePersonLabel: {
    singular: 'persona',
    plural: 'personas',
    endingWith234: 'personas',
    endingWith1: 'persona',
  },
};

const displayTexts = computed(() => getDisplayTexts(props.texts, textsDefault, 'LxPersonDisplay'));
const resolvedKind = computed(() => props.kind || useLx().getGlobals()?.avatarKind || 'default');
const infoWrapperRef = ref(null);

function formatName(val) {
  if (Array.isArray(val) && val.length > 0) {
    return formatName(val[0]);
  }
  if (val === null || val === undefined) {
    return null;
  }
  if (typeof val === 'string') {
    return val;
  }
  if (typeof val === 'object') {
    if (
      resolvedKind.value === 'initials' &&
      val[props.firstNameAttribute] &&
      val[props.lastNameAttribute]
    ) {
      return `${val[props.firstNameAttribute]} ${val[props.lastNameAttribute]}`;
    }

    if (val[props.nameAttribute]) {
      return val[props.nameAttribute];
    }

    if (val[props.firstNameAttribute] && val[props.lastNameAttribute]) {
      return `${val[props.firstNameAttribute]} ${val[props.lastNameAttribute]}`;
    }

    return null;
  }
  return null;
}

function getObjectAvatarName(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  if (value[props.firstNameAttribute] && value[props.lastNameAttribute]) {
    return `${value[props.firstNameAttribute]} ${value[props.lastNameAttribute]}`;
  }

  return value[props.nameAttribute] || null;
}

const name = computed(() => {
  if (typeof props.value === 'string' && props.name) {
    return props.name;
  }

  return formatName(props.value);
});

const showMultiple = computed(() => {
  if (Array.isArray(props.value)) {
    if (props.value.length > 1) {
      return true;
    }
  }
  return false;
});

const description = computed(() => {
  if (props.description) return props.description;
  if (props.value && typeof props.value === 'object') {
    return props.value[props.descriptionAttribute] ? props.value[props.descriptionAttribute] : '';
  }
  if (props.value && props.size === 'l' && !props.description) {
    return '—';
  }
  return '';
});

const role = computed(() => {
  if (props.role) return props.role;
  if (props.value && typeof props.value === 'object') {
    return props.value[props.roleAttribute] ? props.value[props.roleAttribute] : '';
  }
  return '';
});

const institution = computed(() => {
  if (props.institution) return props.institution;
  if (props.value && typeof props.value === 'object') {
    return props.value[props.institutionAttribute] ? props.value[props.institutionAttribute] : '';
  }
  return '';
});

const icon = computed(() => {
  if (props.icon) return props.icon;
  if (props.value && typeof props.value === 'object') {
    return props.value[props.iconAttribute] ? props.value[props.iconAttribute] : '';
  }
  return '';
});

const iconSet = computed(() => {
  if (props.iconSet) return props.iconSet;
  if (props.value && typeof props.value === 'object') {
    return props.value[props.iconSetAttribute] ? props.value[props.iconSetAttribute] : '';
  }
  return '';
});

const filteredValues = computed(() => {
  if (!Array.isArray(props.value)) return [];

  return props.value.filter(
    (item) =>
      (item[props.firstNameAttribute] && item[props.lastNameAttribute]) ||
      item[props.nameAttribute] ||
      item[props.description]
  );
});

const displayItems = computed(() => {
  const items = filteredValues.value;

  if (props.maxLength === 0 || items.length <= props.maxLength) {
    return items;
  }

  return items.slice(0, props.maxLength);
});

const overflowText = computed(() => {
  const count = filteredValues.value.length - props.maxLength;
  return props.size === 's' && count >= 10 ? `${count}` : `+${count}`;
});

const tooltipItems = computed(() => {
  if (!Array.isArray(props.value) || props.value.length === 0) return '';
  return filteredValues.value;
});

const isEmpty = computed(() => !name.value && !description.value);

function getAvatarValue(value) {
  if (Array.isArray(value)) {
    return getAvatarValue(value[0]);
  }

  if (typeof value === 'string') {
    return value || null;
  }

  if (value && typeof value === 'object') {
    if (
      resolvedKind.value === 'initials' &&
      value[props.firstNameAttribute] &&
      value[props.lastNameAttribute]
    ) {
      return `${value[props.firstNameAttribute]} ${value[props.lastNameAttribute]}`;
    }

    if (value[props.idAttribute]) {
      return value[props.idAttribute];
    }
    if (value[props.nameAttribute]) {
      return value[props.nameAttribute];
    }
    if (value[props.firstNameAttribute] && value[props.lastNameAttribute]) {
      return `${value[props.firstNameAttribute]} ${value[props.lastNameAttribute]}`;
    }
  }
  return null;
}

function getAvatarInitialsValue(value) {
  if (Array.isArray(value)) {
    return getAvatarInitialsValue(value[0]);
  }

  if (typeof value === 'string') {
    if (resolvedKind.value === 'initials') {
      return props.name || null;
    }
    return value || null;
  }

  if (value && typeof value === 'object') {
    return getObjectAvatarName(value);
  }

  return null;
}

function hasAvatar(value) {
  return !!getAvatarValue(value) && !!getAvatarInitialsValue(value);
}

const showDescription = computed(() => description.value && props.size === 'l');

const ariaLabel = computed(() => {
  if (!showMultiple.value) {
    return null;
  }
  const num = tooltipItems.value.length;
  const numDisplay = num.toString();
  let label = displayTexts.value.multiplePersonLabel.plural;

  if (num === 1) {
    label = displayTexts.value.multiplePersonLabel.singular;
  } else if (num > 20 && (num % 10 === 2 || num % 10 === 3 || num % 10 === 4)) {
    label = displayTexts.value.multiplePersonLabel.endingWith234;
  } else if (num > 11 && num % 10 === 1) {
    label = displayTexts.value.multiplePersonLabel.endingWith1;
  }
  return `${numDisplay} ${label}`;
});

function focus(options) {
  infoWrapperRef.value?.focus(options);
}

function scrollIntoView({ behavior, block, container, inline }) {
  infoWrapperRef.value?.scrollIntoView({
    behavior,
    block,
    container,
    inline,
  });
}

useBuilderRegistration('LxPersonDisplay', props, { texts: textsDefault });

defineExpose({ focus, scrollIntoView });

const printMode = usePrintMode();
</script>
<template>
  <div class="lx-person-display-wrapper" :data-id="id" data-component="lx-person-display">
    <div v-if="isEmpty" class="lx-person-display">
      <LxEmptyValue
        class="lx-empty-person-value"
        :texts="{ emptyValue: displayTexts.emptyValue }"
      />
    </div>

    <LxInfoWrapper
      v-else
      ref="infoWrapperRef"
      :id="id"
      :label="ariaLabel"
      :customRole
      :focusable="focusable"
    >
      <div
        v-if="!showMultiple"
        class="lx-person-display"
        :class="[
          { 'lx-person-display-s': size === 's' },
          { 'lx-person-display-m': size === 'm' },
          { 'lx-person-display-l': size === 'l' },
          { 'lx-icon-only': variant === 'icon-only' },
        ]"
      >
        <template v-if="!icon">
          <LxAvatar
            v-if="hasAvatar(value)"
            class="lx-person-display-avatar"
            :value="getAvatarValue(value)"
            :initialsValue="getAvatarInitialsValue(value)"
            :kind="kind"
            :size="size"
          />
          <div
            v-else-if="name || description"
            class="lx-person-display-avatar lx-user-icon-display"
            :size="size"
          >
            <LxIcon value="user" :size="size" customClass="lx-person-display-icon" />
          </div>
        </template>

        <div
          v-else-if="name || description"
          class="lx-person-display-avatar lx-person-icon-display"
          :size="size"
        >
          <LxIcon
            :value="icon"
            :iconSet="iconSet"
            :size="size"
            customClass="lx-person-display-icon"
          />
        </div>

        <template v-if="!name && description && size !== 'l' && variant !== 'icon-only'">
          <LxEmptyValue
            class="lx-first-line-text"
            :texts="{ emptyValue: displayTexts.emptyValue }"
          />
        </template>

        <template v-if="variant !== 'icon-only'">
          <div
            class="lx-data lx-person-display-name"
            :class="{ 'lx-first-line-text': size !== 'l' }"
          >
            {{ name }}
          </div>
          <div v-if="showDescription" class="lx-description">
            <LxEmptyValue
              v-if="description === '—'"
              :texts="{ emptyValue: displayTexts.emptyValue }"
            />
            <template v-else>{{ description }}</template>
          </div>
        </template>
      </div>

      <div
        v-if="showMultiple"
        class="lx-person-display-multiple"
        :class="[
          { 'lx-person-display-s': size === 's' },
          { 'lx-person-display-m': size === 'm' },
          { 'lx-person-display-l': size === 'l' },
        ]"
      >
        <template v-for="(item, index) in displayItems" :key="index">
          <template v-if="!item[iconAttribute]">
            <LxAvatar
              v-if="hasAvatar(item)"
              class="lx-person-display-avatar"
              :value="getAvatarValue(item)"
              :initialsValue="getAvatarInitialsValue(item)"
              :kind="kind"
              :size="size"
            />

            <div
              v-else-if="
                item[firstNameAttribute] ||
                item[lastNameAttribute] ||
                item[nameAttribute] ||
                item[descriptionAttribute]
              "
              class="lx-person-display-avatar lx-user-icon-display"
              :size="size"
            >
              <LxIcon value="user" customClass="lx-person-display-icon" />
            </div>
          </template>

          <div
            v-else-if="
              (item[firstNameAttribute] && item[lastNameAttribute]) ||
              item[nameAttribute] ||
              item[descriptionAttribute]
            "
            class="lx-person-display-avatar lx-person-icon-display"
            :size="size"
          >
            <LxIcon
              :value="item[iconAttribute]"
              :iconSet="item[iconSetAttribute]"
              :size="size"
              customClass="lx-person-display-icon"
            />
          </div>
        </template>

        <div v-if="displayItems.length < filteredValues.length" class="lx-person-display-overflow">
          {{ overflowText }}
        </div>
      </div>

      <template #panel>
        <template
          v-if="
            customAttributes?.length > 0 &&
            value &&
            typeof value === 'object' &&
            !Array.isArray(value)
          "
        >
          <LxRow
            v-for="(key, index) in customAttributes"
            :key="index"
            :label="key?.name"
            v-show="value?.[key?.attributeName]"
          >
            <div class="lx-data">{{ value?.[key?.attributeName] }}</div>
          </LxRow>
        </template>

        <template v-else-if="!showMultiple">
          <LxRow :label="displayTexts.name" v-if="name">
            <div class="lx-data">{{ name }}</div>
          </LxRow>
          <LxRow :label="displayTexts.description" v-if="description && description !== '—'">
            <div class="lx-data">{{ description }}</div>
          </LxRow>
          <LxRow :label="displayTexts.role" v-if="role && name">
            <div class="lx-data">{{ role }}</div>
          </LxRow>
          <LxRow :label="displayTexts.institution" v-if="institution && name">
            <div class="lx-data">{{ institution }}</div>
          </LxRow>
        </template>

        <template v-else>
          <LxRow v-for="i in tooltipItems.slice(0, 10)" :key="i" :hide-label="true">
            <div class="lx-data">
              {{ (i.firstName && i.lastName) || i.name ? formatName(i) : i.description }}
            </div>
          </LxRow>
          <LxRow v-if="filteredValues.length > 10">
            <div class="lx-data">+ {{ filteredValues.length - 10 }}</div>
          </LxRow>
        </template>
      </template>
    </LxInfoWrapper>

    <div v-if="printMode" class="lx-print">
      <template v-if="showMultiple">
        <div v-for="i in tooltipItems.slice(0, 10)" :key="i" class="lx-data">
          <span v-if="(i.firstName && i.lastName) || i.name" class="lx-person-display-name">
            {{ formatName(i) }}
          </span>
          <span v-if="((i.firstName && i.lastName) || i.name) && i.description">; </span>
          <span v-if="i.description" class="lx-description">{{ i.description }}</span>
        </div>
        <div v-if="filteredValues.length > 10" class="lx-data">
          + {{ filteredValues.length - 10 }}
        </div>
      </template>
      <div v-else class="lx-data">
        <span v-if="name" class="lx-data lx-person-display-name">
          {{ name }}
        </span>
        <span v-if="name && description">; </span>
        <span v-if="description" class="lx-description">{{ description }}</span>
      </div>
    </div>
  </div>
</template>
