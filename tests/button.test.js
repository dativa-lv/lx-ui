import { test, expect, afterEach, beforeEach, describe, vi } from 'vitest';
import LxButton from '@/components/Button.vue';
import { mount, RouterLinkStub } from '@vue/test-utils';
import { nextTick } from 'vue';
import { closeTooltip, OPEN_DELAY } from '@/directives/tooltip';
import useHotkeys from '@/hooks/useHotkeys';

let wrapper;

afterEach(() => {
  if (wrapper) {
    wrapper.unmount();
  }
});

test('LxButton label', async () => {
  expect(LxButton).toBeTruthy();

  wrapper = mount(LxButton, {
    props: {
      label: 'Required test label',
    },
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });

  const inputElement = wrapper.find('.lx-button-label').text();
  expect(inputElement).toBe('Required test label');
  // after setting href, element changes from 'button' to 'a' so we need to check again
  await wrapper.setProps({ href: { name: 'test' } });
  expect(inputElement).toBe('Required test label');
});

test('LxButton title', async () => {
  expect(LxButton).toBeTruthy();

  wrapper = mount(LxButton, {
    props: {
      label: 'Required test label',
      title: 'Test title',
    },
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });
  // `title` is rendered by the v-tooltip directive; the empty attribute is its guard against
  // the browser inheriting an ancestor's title
  const inputElement = wrapper.find('button');
  expect(inputElement.attributes('title')).toBe('');
  expect(inputElement.attributes('data-lx-tooltip')).toBe('Test title');

  await wrapper.setProps({ href: { name: 'test' } });
  const hrefElement = wrapper.find('a');
  expect(hrefElement.attributes('title')).toBe('');
  expect(hrefElement.attributes('data-lx-tooltip')).toBe('Test title');
});

test('LxButton id', async () => {
  expect(LxButton).toBeTruthy();

  wrapper = mount(LxButton, {
    props: {
      id: 'Test id',
      label: 'Required test label',
    },
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });
  const inputElement = wrapper.find('button');
  expect(inputElement.attributes('id')).toBe('Test id');

  await wrapper.setProps({ href: { name: 'test' } });
  const hrefElement = wrapper.find('a');
  expect(hrefElement.attributes('id')).toBe('Test id');
});

test('LxButton icon', async () => {
  expect(LxButton).toBeTruthy();

  wrapper = mount(LxButton, {
    props: {
      label: 'Required test label',
      icon: 'add',
      iconSet: 'cds',
    },
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });
  const inputElement = wrapper.find('button').find('svg');
  expect(inputElement.isVisible()).toBe(true);

  await wrapper.setProps({ href: { name: 'test' } });
  const hrefElement = wrapper.find('a').find('svg');
  expect(hrefElement.isVisible()).toBe(true);
});

test('LxButton kind', async () => {
  expect(LxButton).toBeTruthy();

  wrapper = mount(LxButton, {
    props: {
      label: 'Required test label',
      kind: '',
    },
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });
  const inputElement = wrapper.find('button');
  expect(inputElement.classes()).toMatchObject(['lx-button', 'lx-button-text-only']);
  await wrapper.setProps({ kind: 'secondary' });
  expect(inputElement.classes('lx-button-secondary')).toBe(true);
  await wrapper.setProps({ kind: 'tertiary' });
  expect(inputElement.classes('lx-button-tertiary')).toBe(true);
  await wrapper.setProps({ kind: 'ghost' });
  expect(inputElement.classes('lx-button-ghost')).toBe(true);

  await wrapper.setProps({ href: { name: 'test' } });
  const hrefElement = wrapper.find('a');
  expect(hrefElement.classes('lx-button-ghost')).toBe(true);
  await wrapper.setProps({ kind: 'secondary' });
  expect(hrefElement.classes('lx-button-secondary')).toBe(true);
  await wrapper.setProps({ kind: 'tertiary' });
  expect(hrefElement.classes('lx-button-tertiary')).toBe(true);
  await wrapper.setProps({ kind: '' });
  expect(hrefElement.classes()).toMatchObject(['lx-button', 'lx-button-text-only']);
});

test('LxButton icon-only', async () => {
  expect(LxButton).toBeTruthy();

  wrapper = mount(LxButton, {
    props: {
      label: 'Required test label',
      variant: 'icon-only',
    },
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });
  const inputElement = wrapper.find('button');
  expect(inputElement.classes('lx-button-icon-only')).toBe(true);
  await wrapper.setProps({ variant: '', icon: 'add', iconSet: 'cds', label: '' });
  expect(inputElement.classes('lx-button-icon-only')).toBe(true);
  expect(inputElement.find('svg').isVisible()).toBe(true);

  await wrapper.setProps({ href: { name: 'test' } });
  const hrefElement = wrapper.find('a');
  expect(hrefElement.classes('lx-button-icon-only')).toBe(true);
  expect(hrefElement.find('svg').isVisible()).toBe(true);
  await wrapper.setProps({
    variant: 'icon-only',
    icon: undefined,
    iconSet: undefined,
  });
  expect(inputElement.classes('lx-button-icon-only')).toBe(true);
});

test('LxButton destructive', async () => {
  expect(LxButton).toBeTruthy();

  wrapper = mount(LxButton, {
    props: {
      label: 'Required test label',
      destructive: true,
    },
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });
  const inputElement = wrapper.find('button');
  expect(inputElement.classes('lx-destructive')).toBe(true);
  await wrapper.setProps({ destructive: false });
  expect(inputElement.classes('lx-destructive')).toBe(false);

  await wrapper.setProps({ href: { name: 'test' } });
  const hrefElement = wrapper.find('a');
  expect(hrefElement.classes('lx-destructive')).toBe(false);
  await wrapper.setProps({ destructive: true });
  expect(hrefElement.classes('lx-destructive')).toBe(true);
});

test('LxButton href', async () => {
  expect(LxButton).toBeTruthy();

  wrapper = mount(LxButton, {
    props: {
      label: 'Required test label',
      href: { name: 'test' },
    },
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });
  expect(wrapper.findComponent(RouterLinkStub).props().to).toMatchObject({
    name: 'test',
  });
  await wrapper.setProps({ disabled: true });
  expect(wrapper.findComponent(RouterLinkStub).props().to).toMatchObject({});
});

test('LxButton disabled', async () => {
  expect(LxButton).toBeTruthy();

  wrapper = mount(LxButton, {
    props: {
      label: 'Required test label',
      disabled: true,
    },
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });
  const inputElement = wrapper.find('button');
  expect(inputElement.attributes('disabled')).toBeDefined();
  expect(inputElement.attributes('aria-disabled')).toBe('true');
  await wrapper.setProps({ disabled: false });
  expect(inputElement.attributes('disabled')).toBeUndefined();
  expect(inputElement.attributes('aria-disabled')).toBe('false');

  await wrapper.setProps({ href: { name: 'test' } });
  const hrefElement = wrapper.find('a');
  expect(hrefElement.classes('lx-disabled')).toBe(false);
  await wrapper.setProps({ disabled: true });
  expect(hrefElement.classes('lx-disabled')).toBe(true);
});

test('LxButton loading', async () => {
  expect(LxButton).toBeTruthy();

  wrapper = mount(LxButton, {
    props: {
      label: 'Required test label',
      loading: true,
    },
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });
  const inputElement = wrapper.find('button');
  expect(inputElement.attributes('disabled')).toBeDefined();
  expect(inputElement.attributes('aria-disabled')).toBe('true');
  await wrapper.setProps({ loading: false });
  expect(inputElement.attributes('disabled')).toBeUndefined();
  expect(inputElement.attributes('aria-disabled')).toBe('false');

  await wrapper.setProps({ href: { name: 'test' } });
  const hrefElement = wrapper.find('a');
  expect(hrefElement.classes('lx-disabled')).toBe(false);
  await wrapper.setProps({ disabled: true });
  expect(hrefElement.classes('lx-disabled')).toBe(true);
});

test('LxButton busy', async () => {
  expect(LxButton).toBeTruthy();

  wrapper = mount(LxButton, {
    props: {
      label: 'Required test label',
      busy: true,
      icon: 'add',
    },
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });
  const inputElement = wrapper.find('button');
  expect(inputElement.classes('lx-busy')).toBe(true);
  expect(inputElement.find('.lx-loader-container').exists()).toBe(true);
  await wrapper.setProps({ busy: false });
  expect(inputElement.classes('lx-busy')).toBe(false);
  expect(inputElement.find('.lx-loader-container').exists()).toBe(false);

  await wrapper.setProps({ href: { name: 'test' } });
  const hrefElement = wrapper.find('a');
  expect(hrefElement.find('.lx-loader-container').exists()).toBe(false);
  await wrapper.setProps({ busy: true });
  expect(hrefElement.find('.lx-loader-container').exists()).toBe(true);
});

test('LxButton badge', async () => {
  expect(LxButton).toBeTruthy();
  wrapper = mount(LxButton, {
    props: {
      label: 'Required test label',
      badge: 'Test badge',
      badgeType: 'default',
    },
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });
  const inputElement = wrapper.find('button').find('.lx-badge');
  expect(inputElement.text()).toBe('Test badge');
  await wrapper.setProps({ badgeType: 'info' });
  expect(inputElement.classes('lx-badge-info')).toBe(true);
  await wrapper.setProps({ badgeType: 'success' });
  expect(inputElement.classes('lx-badge-success')).toBe(true);
  await wrapper.setProps({ badgeType: 'warning' });
  expect(inputElement.classes('lx-badge-warning')).toBe(true);
  await wrapper.setProps({ badgeType: 'error', badge: ' ' });
  expect(inputElement.classes('lx-badge-error')).toBe(true);
  expect(inputElement.classes('lx-badge-empty')).toBe(true);

  await wrapper.setProps({ href: { name: 'test' } });
  const hrefElement = wrapper.find('a').find('.lx-badge');
  expect(hrefElement.classes('lx-badge-error')).toBe(true);
  expect(hrefElement.classes('lx-badge-empty')).toBe(true);
  await wrapper.setProps({ badgeType: 'default', badge: 'Test badge' });
  expect(hrefElement.text()).toBe('Test badge');
  await wrapper.setProps({ badgeType: 'info' });
  expect(hrefElement.classes('lx-badge-info')).toBe(true);
  await wrapper.setProps({ badgeType: 'success' });
  expect(hrefElement.classes('lx-badge-success')).toBe(true);
  await wrapper.setProps({ badgeType: 'warning' });
  expect(hrefElement.classes('lx-badge-warning')).toBe(true);
});

test('LxButton active', async () => {
  expect(LxButton).toBeTruthy();

  wrapper = mount(LxButton, {
    props: {
      label: 'Required test label',
      active: true,
    },
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });
  const inputElement = wrapper.find('button');
  expect(inputElement.classes('lx-active')).toBe(true);
  await wrapper.setProps({ active: false });
  expect(inputElement.classes('lx-active')).toBe(false);

  await wrapper.setProps({ href: { name: 'test' } });
  const hrefElement = wrapper.find('a');
  expect(hrefElement.classes('lx-active')).toBe(false);
  await wrapper.setProps({ active: true });
  expect(hrefElement.classes('lx-active')).toBe(true);
});

test('LxButton tabindex', async () => {
  expect(LxButton).toBeTruthy();

  wrapper = mount(LxButton, {
    props: {
      label: 'Required test label',
      tabindex: 1,
    },
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });
  const inputElement = wrapper.find('button');
  expect(inputElement.attributes('tabindex')).toBe('1');

  await wrapper.setProps({ href: { name: 'test' } });
  const hrefElement = wrapper.find('a');
  expect(hrefElement.attributes('tabindex')).toBe('1');
});

test('LxButton custom class', async () => {
  expect(LxButton).toBeTruthy();

  wrapper = mount(LxButton, {
    props: {
      label: 'Required test label',
      customClass: 'test-class',
    },
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });
  const inputElement = wrapper.find('.test-class');
  expect(inputElement.classes('test-class')).toBe(true);

  await wrapper.setProps({ href: { name: 'test' } });
  const hrefElement = wrapper.find('.test-class');
  expect(hrefElement.classes('test-class')).toBe(true);
});

describe('LxButton tooltip', () => {
  beforeEach(() => {
    const poppers = document.createElement('div');
    poppers.id = 'poppers';
    document.body.appendChild(poppers);
    vi.useFakeTimers();
  });

  afterEach(() => {
    closeTooltip();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  function mountButton(props) {
    return mount(LxButton, {
      props,
      attachTo: document.body,
      global: { stubs: { RouterLink: RouterLinkStub } },
    });
  }

  test('hovering shows the LX tooltip instead of a native one', () => {
    wrapper = mountButton({ label: 'Required test label', title: 'Test title' });

    const button = wrapper.find('button').element;
    button.dispatchEvent(new MouseEvent('mousemove', { clientX: 20, clientY: 20 }));
    vi.advanceTimersByTime(OPEN_DELAY);

    expect(document.querySelector('#poppers .popper')).not.toBeNull();
    expect(document.querySelector('.lx-tooltip-text').textContent).toBe('Test title');
  });

  test('busy buttons expose busyTooltip', () => {
    wrapper = mountButton({
      label: 'Required test label',
      title: 'Test title',
      busy: true,
      busyTooltip: 'Busy tooltip',
    });

    expect(wrapper.find('button').attributes('data-lx-tooltip')).toBe('Busy tooltip');
  });

  test('icon-only buttons fall back to the label', () => {
    wrapper = mountButton({ label: 'Required test label', icon: 'add', variant: 'icon-only' });

    expect(wrapper.find('button').attributes('data-lx-tooltip')).toBe('Required test label');
  });

  test('a non-overflowing label that equals the title gets no tooltip', async () => {
    wrapper = mountButton({ label: 'Required test label', title: 'Required test label' });

    // The overflow check runs on mount and needs a re-render before accessibleTitle settles
    await nextTick();
    await nextTick();

    expect(wrapper.find('button').attributes('data-lx-tooltip')).toBeUndefined();
  });
});

test('LxButton hotkey', async () => {
  wrapper = mount(LxButton, {
    props: { label: 'Palīdzība', icon: 'help', variant: 'icon-only', hotkey: 'help' },
    global: { stubs: { RouterLink: RouterLinkStub } },
  });
  const button = wrapper.find('button');
  expect(button.attributes('aria-keyshortcuts')).toBe('F1 Alt+H');
  expect(button.attributes('data-lx-tooltip')).toBe('Palīdzība');

  await wrapper.setProps({ variant: 'default', icon: '' });
  expect(wrapper.find('button').attributes('data-lx-tooltip')).toBe('F1');
});

test('LxButton hides its keys while hotkeys are off', async () => {
  const { enabled } = useHotkeys();
  enabled.value = false;
  wrapper = mount(LxButton, {
    props: { label: 'Atjaunot', kind: 'menuitem', hotkey: { name: 'refresh', keys: ['F5'] } },
    global: { stubs: { RouterLink: RouterLinkStub } },
  });
  expect(wrapper.find('.lx-button-key-tip').exists()).toBe(false);
  expect(wrapper.find('button').attributes('aria-keyshortcuts')).toBeUndefined();
  enabled.value = true;
  await nextTick();
  expect(wrapper.find('.lx-button-key-tip').exists()).toBe(true);
});

test('LxButton hotkey in a menu item', () => {
  wrapper = mount(LxButton, {
    props: { label: 'Atjaunot', kind: 'menuitem', hotkey: { name: 'refresh', keys: ['F5'] } },
    global: { stubs: { RouterLink: RouterLinkStub } },
  });
  const button = wrapper.find('button');
  expect(button.find('.lx-button-content .lx-button-key-tip').text()).toBe('F5');
  expect(button.attributes('data-lx-tooltip')).toBeUndefined();
});

describe('LxButton hotkey click', () => {
  const pressF1 = () =>
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'F1', code: 'F1', cancelable: true }));

  function mountHotkeyButton(props = {}, attachTo = document.body) {
    return mount(LxButton, {
      props: { label: 'Palīdzība', hotkey: 'help', ...props },
      attachTo,
      global: { stubs: { RouterLink: RouterLinkStub } },
    });
  }

  test('pressing the hotkey clicks the button', () => {
    wrapper = mountHotkeyButton();
    pressF1();
    expect(wrapper.emitted('click')).toHaveLength(1);
  });

  test.each([{ disabled: true }, { busy: true }, { loading: true }])(
    'does nothing when %o',
    (state) => {
      wrapper = mountHotkeyButton(state);
      pressF1();
      expect(wrapper.emitted('click')).toBeUndefined();
    }
  );

  test('a button behind a modal (inert) does nothing', () => {
    const host = document.createElement('div');
    host.inert = true;
    document.body.appendChild(host);
    wrapper = mountHotkeyButton({}, host);
    pressF1();
    expect(wrapper.emitted('click')).toBeUndefined();
    host.remove();
  });

  test('two buttons with the same hotkey click only once', () => {
    wrapper = mountHotkeyButton();
    const second = mountHotkeyButton();
    pressF1();
    expect((wrapper.emitted('click')?.length ?? 0) + (second.emitted('click')?.length ?? 0)).toBe(
      1
    );
    second.unmount();
  });

  test('a label change keeps the first button first', async () => {
    wrapper = mountHotkeyButton();
    const second = mountHotkeyButton();
    await wrapper.setProps({ label: 'Aizvērt' });
    pressF1();
    pressF1();
    expect(wrapper.emitted('click')).toHaveLength(2);
    expect(second.emitted('click')).toBeUndefined();
    second.unmount();
  });

  test('a custom hotkey works without registering it first', () => {
    wrapper = mountHotkeyButton({ hotkey: { name: 'archive', keys: ['alt', 'a'] } });
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', altKey: true, cancelable: true })
    );
    expect(wrapper.emitted('click')).toHaveLength(1);
    expect(useHotkeys().available.value.find((h) => h.name === 'archive').label).toBe('Palīdzība');
  });

  test('stops listening after unmount', () => {
    const onClick = vi.fn();
    wrapper = mountHotkeyButton({ onClick });
    wrapper.unmount();
    wrapper = null;
    pressF1();
    expect(onClick).not.toHaveBeenCalled();
  });

  test('the hotkey list follows a label change', async () => {
    wrapper = mountHotkeyButton({ label: 'Lejupielādēt' });
    const { available } = useHotkeys();
    expect(available.value.find((h) => h.name === 'help').label).toBe('Lejupielādēt');
    await wrapper.setProps({ label: 'Saglabāt failu' });
    expect(available.value.find((h) => h.name === 'help').label).toBe('Saglabāt failu');
  });

  test('a display-only hotkey keeps aria-keyshortcuts but is not registered or run', () => {
    wrapper = mountHotkeyButton({ hotkey: { name: 'help', displayOnly: true } });
    pressF1();
    expect(wrapper.emitted('click')).toBeUndefined();
    expect(useHotkeys().isRegistered('help')).toBe(false);
    expect(wrapper.find('button').attributes('aria-keyshortcuts')).toBe('F1 Alt+H');
  });

  test('menu items leave the hotkey to the menu', () => {
    wrapper = mountHotkeyButton({ kind: 'menuitem' });
    pressF1();
    expect(wrapper.emitted('click')).toBeUndefined();
  });
});
