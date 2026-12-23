import { test, expect, afterEach } from 'vitest';
import { mount, RouterLinkStub } from '@vue/test-utils';
import { nextTick, ref } from 'vue';
import LxAccessibilitySettings from '@/components/AccessibilitySettings.vue';
import LxValuePicker from '@/components/ValuePicker.vue';
import useHotkeys from '@/hooks/useHotkeys';

let wrapper;
let hotkeys;

afterEach(() => {
  wrapper?.unmount();
  hotkeys?.unregister('help');
  hotkeys?.unregister('archive');
  if (hotkeys) hotkeys.enabled.value = true;
  document.body.innerHTML = '';
});

function mountSettings() {
  return mount(LxAccessibilitySettings, {
    props: { id: 'a11y' },
    attachTo: document.body,
    global: {
      stubs: { RouterLink: RouterLinkStub },
      provide: {
        hasReducedAnimations: ref(false),
        hasReducedTransparency: ref(false),
        hasDeviceFonts: ref(false),
        theme: ref('auto'),
        isTouchMode: ref(false),
        availableThemes: ref(['auto', 'light', 'dark']),
      },
    },
  });
}

async function expandHotkeys() {
  await wrapper.find('#a11y-hotkeys .lx-data-block-header').trigger('click');
  await nextTick();
}

test('lists the hotkeys registered in the view', async () => {
  hotkeys = useHotkeys();
  hotkeys.register(['help', { name: 'archive', keys: ['alt', 'a'], label: 'Arhivēt' }]);
  wrapper = mountSettings();
  await expandHotkeys();

  const items = wrapper.findAll('.lx-hotkey-list-item');
  expect(items.map((item) => item.find('.lx-hotkey-list-label').text())).toEqual([
    'Palīdzība',
    'Arhivēt',
  ]);
  expect(items[0].findAll('.lx-key-tip').map((tip) => tip.text())).toEqual(['F1', 'AltH']);
  expect(items[1].findAll('.lx-key-tip').map((tip) => tip.text())).toEqual(['AltA']);
});

test('shows an empty state without hotkeys', async () => {
  wrapper = mountSettings();
  await expandHotkeys();
  expect(wrapper.find('.lx-hotkey-list-item').exists()).toBe(false);
  expect(wrapper.find('.lx-hotkey-list .lx-empty-state-wrapper').text()).toContain('nav pieejamu');
});

test('the indicator switches hotkeys off globally and reset turns them back on', async () => {
  hotkeys = useHotkeys();
  wrapper = mountSettings();
  const pickers = wrapper
    .findAllComponents(LxValuePicker)
    .filter((p) => p.props('id') === 'a11y-hotkeys-indicator');
  expect(pickers).toHaveLength(1);

  await pickers[0].vm.$emit('update:modelValue', 'off');
  await nextTick();
  expect(hotkeys.enabled.value).toBe(false);

  await wrapper.find('#a11y-reset-button').trigger('click');
  await nextTick();
  expect(hotkeys.enabled.value).toBe(true);
});

test('a switched off list is hidden', async () => {
  hotkeys = useHotkeys();
  hotkeys.register('help');
  hotkeys.enabled.value = false;
  wrapper = mountSettings();
  await expandHotkeys();
  expect(wrapper.find('.lx-accessibility-settings-hotkeys').exists()).toBe(false);
  expect(wrapper.find('.lx-hotkey-list').exists()).toBe(false);

  hotkeys.enabled.value = true;
  await nextTick();
  expect(wrapper.find('.lx-hotkey-list-item').exists()).toBe(true);
});
