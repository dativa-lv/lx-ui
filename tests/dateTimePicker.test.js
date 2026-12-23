// @ts-nocheck
import { test, expect, describe, afterEach, beforeEach, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import LxDateTimePicker from '@/components/datePicker/DateTimePicker.vue';
import LxDayMonthPicker from '@/components/datePicker/DayMonthPicker.vue';
import { ARIA_LIVE_ANNOUNCEMENT_CONSTANTS, DATE_VALIDATION_RESULT } from '@/constants';
import { isSingleChoiceKind } from '@/components/datePicker/helpers';
import { getMonthYearString } from '@/utils/date/intl';

let wrapper;

const dummyClickAway = {
  beforeMount() {},
  mounted() {},
  beforeUnmount() {},
  unmounted() {},
};

function readOnlyTest(wrp) {
  expect(wrp.find('.lx-date-time-picker-wrapper').exists()).toBe(false);
  expect(wrp.find('.lx-data').exists()).toBe(true);
  expect(wrp.find('.lx-data time').exists()).toBe(true);
}

function disabledTest(wrp) {
  expect(wrp.find('.lx-date-time-picker').attributes('disabled')).toBeDefined();
  expect(wrp.find('.lx-date-time-picker-wrapper').attributes('data-disabled')).toBeDefined();
}

function invalidTest(wrp) {
  expect(wrp.find('.lx-date-time-picker.lx-invalid').isVisible()).toBe(true);
  expect(wrp.find('.lx-invalidation-icon').isVisible()).toBe(true);
  const invalidationMessageElement = wrp.find('.lx-field-wrapper').find('.lx-invalidation-message');
  expect(invalidationMessageElement.isVisible()).toBe(true);
  expect(invalidationMessageElement.text()).toBe('Invalid input');
}

beforeEach(() => {
  const el = document.createElement('div');
  el.id = 'poppers';
  document.body.appendChild(el);
});

afterEach(() => {
  document.body.innerHTML = '';
  if (wrapper) {
    wrapper.unmount();
  }
});

// Simple single tests
describe('LxDateTimePicker', () => {
  it('placeholder', () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        placeholder: '02.02.2022',
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });
    const inputElement = wrapper.find('.lx-date-time-picker').element;
    expect(inputElement.placeholder).toBe('02.02.2022');
  });

  it('tooltip', () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        tooltip: 'Tooltip text',
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    expect(wrapper.find('.lx-date-time-picker-wrapper').attributes('data-lx-tooltip')).toBe(
      'Tooltip text'
    );
  });

  describe('kind', () => {
    describe.each([
      ['date', '.lx-calendar-container', '.lx-calendar-day-content', /\d+/],
      ['birth-date', '.lx-calendar-container', '.lx-calendar-day-content', /\d+/],
      ['time', '.lx-calendar-container', '.lx-time-list-item', /\d+/],
      ['date-time', '.lx-calendar-container', '.lx-calendar-day-content', /\d+/],
      ['month', '.lx-calendar-container', '.lx-calendar-month', /Janv\./i],
      ['year', '.lx-calendar-container', '.lx-calendar-year', /\d+/],
      ['month-year', '.lx-calendar-container', '.lx-calendar-month', /Janv\./i],
      ['quarters', '.lx-calendar-container', '.lx-calendar-quarter', /^Q1$/],
    ])('%s', (kind, container, unit, regEx) => {
      test('calendar container renders and there is item to select', async () => {
        expect(LxDateTimePicker).toBeTruthy();

        wrapper = mount(LxDateTimePicker, {
          props: {
            modelValue: '2025-05-14',
            variant: 'default',
            kind,
          },
          global: {
            stubs: ['router-link'],
            directives: {
              ClickAway: dummyClickAway,
            },
          },
        });

        const pickerInput = wrapper.find('.lx-date-time-picker.lx-input-area');
        expect(pickerInput.exists()).toBe(true);

        await pickerInput.trigger('keyup', { key: 'ArrowDown' });

        const calendarContainer = document.body.querySelector(container);
        expect(calendarContainer).toBeTruthy();

        const unitContent = calendarContainer.querySelector(unit);
        expect(unitContent).toBeTruthy();
        expect(unitContent.textContent).toMatch(regEx);
      });
    });

    describe('birth-date drill-down', () => {
      const mountBirthDate = (extraProps = {}) =>
        mount(LxDateTimePicker, {
          props: { variant: 'default', kind: 'birth-date', ...extraProps },
          global: {
            stubs: ['router-link'],
            directives: { ClickAway: dummyClickAway },
          },
        });

      const openPicker = async (wrp) => {
        const pickerInput = wrp.find('.lx-date-time-picker.lx-input-area');
        expect(pickerInput.exists()).toBe(true);
        await pickerInput.trigger('keyup', { key: 'ArrowDown' });
        const container = document.body.querySelector('.lx-calendar-container');
        expect(container).toBeTruthy();
        return container;
      };

      const clickCell = async (wrp, container, selector) => {
        const cell = container.querySelector(selector);
        expect(cell).toBeTruthy();
        cell.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await wrp.vm.$nextTick();
      };

      const inMonthDay = (container) =>
        [
          ...container.querySelectorAll(
            '.lx-calendar-day:not(.lx-different-month) .lx-calendar-day-content'
          ),
        ].find((d) => !d.closest('.lx-disabled-day')) ||
        container.querySelector('.lx-calendar-day-content');

      test('empty picker does not open on render', async () => {
        wrapper = mountBirthDate({ modelValue: null });
        await wrapper.vm.$nextTick();
        await wrapper.vm.$nextTick();

        expect(document.body.querySelector('.lx-calendar-container')).toBeFalsy();
      });

      test('empty picker drills years -> month -> day and stays on the day view after selecting a day', async () => {
        wrapper = mountBirthDate({ modelValue: null });
        const container = await openPicker(wrapper);

        // Opens on the year view.
        expect(container.querySelector('.lx-calendar-years')).toBeTruthy();

        // Year click -> months grid.
        await clickCell(wrapper, container, '.lx-calendar-year:not(.lx-disabled-year)');
        expect(container.querySelector('.lx-calendar-months')).toBeTruthy();

        // Month click -> days grid.
        await clickCell(wrapper, container, '.lx-calendar-month:not(.lx-disabled-month)');
        expect(container.querySelector('.lx-calendar-regular-layout')).toBeTruthy();

        // Day click -> stays on the days grid (does not jump back to years).
        const day = inMonthDay(container);
        day.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await wrapper.vm.$nextTick();
        expect(container.querySelector('.lx-calendar-regular-layout')).toBeTruthy();
        expect(container.querySelector('.lx-calendar-years')).toBeFalsy();
      });

      test('picker with a value opens on the days grid (not years)', async () => {
        wrapper = mountBirthDate({ modelValue: '2000-05-14' });

        const container = await openPicker(wrapper);
        expect(container.querySelector('.lx-calendar-regular-layout')).toBeTruthy();
        expect(container.querySelector('.lx-calendar-years')).toBeFalsy();
      });

      test('inline variant (picker) starts on years when empty and drills to the days grid', async () => {
        wrapper = mountBirthDate({ modelValue: null, variant: 'picker' });
        await wrapper.vm.$nextTick();

        const container = wrapper.find('.lx-calendar-container').element;
        expect(container.querySelector('.lx-calendar-years')).toBeTruthy();

        await clickCell(wrapper, container, '.lx-calendar-year:not(.lx-disabled-year)');
        expect(container.querySelector('.lx-calendar-months')).toBeTruthy();

        await clickCell(wrapper, container, '.lx-calendar-month:not(.lx-disabled-month)');
        expect(container.querySelector('.lx-calendar-regular-layout')).toBeTruthy();
      });

      test('inline variant (full) with a value starts on the days grid (not years)', async () => {
        wrapper = mountBirthDate({ modelValue: '2000-05-14', variant: 'full' });
        await wrapper.vm.$nextTick();

        const container = wrapper.find('.lx-calendar-container').element;
        expect(container.querySelector('.lx-calendar-regular-layout')).toBeTruthy();
        expect(container.querySelector('.lx-calendar-years')).toBeFalsy();
      });
    });

    describe('day-month', () => {
      function mountDayMonth(props) {
        return mount(LxDateTimePicker, {
          props: { modelValue: '06-15', kind: 'day-month', ...props },
          global: {
            stubs: ['router-link'],
            directives: { ClickAway: dummyClickAway },
          },
        });
      }

      test('renders the composite day + month picker (no calendar)', () => {
        wrapper = mountDayMonth();

        expect(wrapper.find('.lx-day-month-picker').exists()).toBe(true);
        expect(wrapper.find('.lx-day-month-day').exists()).toBe(true);
        expect(wrapper.find('.lx-day-month-month').exists()).toBe(true);
        // day-month never renders the calendar-based date picker
        expect(wrapper.find('.lx-datepicker-input-container').exists()).toBe(false);
      });

      test('read-only shows day and lowercase month name', () => {
        wrapper = mountDayMonth({ readOnly: true });

        readOnlyTest(wrapper);
        expect(wrapper.find('.lx-data time').text()).toContain('15. jūnijs');
      });

      test('renders a single shared invalidation message for both fields', () => {
        wrapper = mountDayMonth({ invalid: true, invalidationMessage: 'Bad date' });

        const messages = wrapper
          .findAll('.lx-invalidation-message')
          .filter((m) => m.text() === 'Bad date');
        expect(messages).toHaveLength(1);
      });

      test('inline helper text renders below the fields', () => {
        wrapper = mountDayMonth({ helperText: 'Pick a recurring date' });
        expect(wrapper.find('.lx-helper-text').text()).toBe('Pick a recurring date');
        expect(wrapper.find('.lx-invalidation-message').exists()).toBe(false);
      });

      test('invalid message replaces inline helper text', () => {
        wrapper = mountDayMonth({
          helperText: 'Pick a recurring date',
          invalid: true,
          invalidationMessage: 'Required',
        });
        const withText = wrapper
          .findAll('.lx-invalidation-message')
          .filter((m) => m.text() === 'Required');
        expect(withText).toHaveLength(1);
        expect(wrapper.find('.lx-helper-text').exists()).toBe(false);
      });

      test('icon helper text renders an info wrapper after the month, not inline', () => {
        wrapper = mountDayMonth({ helperText: 'Some info', helperTextKind: 'icon' });
        expect(wrapper.find('.lx-day-month-info').exists()).toBe(true);
        expect(wrapper.find('.lx-helper-text').exists()).toBe(false);
      });
    });
  });

  describe('ArrowDown opens the picker without scrolling the page', () => {
    function mountPicker() {
      return mount(LxDateTimePicker, {
        props: {
          modelValue: '2025-05-14',
          variant: 'default',
          kind: 'date',
        },
        global: {
          stubs: ['router-link'],
          directives: {
            ClickAway: dummyClickAway,
          },
        },
      });
    }

    function dispatchKeydown(element, key) {
      // Cancelable so we can read defaultPrevented, which `wrapper.trigger` does not expose.
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      element.dispatchEvent(event);
      return event;
    }

    it('prevents the default ArrowDown action on keydown so the page does not scroll', () => {
      wrapper = mountPicker();
      const input = wrapper.find('.lx-date-time-picker.lx-input-area').element;

      const event = dispatchKeydown(input, 'ArrowDown');

      // Mirrors LxDropDownMenu's @keydown.down.prevent: native scroll suppressed at keydown.
      expect(event.defaultPrevented).toBe(true);
    });

    it('prevents the default ArrowUp action on keydown so the page does not scroll', () => {
      wrapper = mountPicker();
      const input = wrapper.find('.lx-date-time-picker.lx-input-area').element;

      expect(dispatchKeydown(input, 'ArrowUp').defaultPrevented).toBe(true);
    });

    it('does not prevent the default for unrelated keys on keydown', () => {
      wrapper = mountPicker();
      const input = wrapper.find('.lx-date-time-picker.lx-input-area').element;

      expect(dispatchKeydown(input, 'a').defaultPrevented).toBe(false);
    });

    it('does not prevent the default Space action in input modes (e.g. date)', () => {
      wrapper = mountPicker();
      const input = wrapper.find('.lx-date-time-picker.lx-input-area').element;

      expect(dispatchKeydown(input, ' ').defaultPrevented).toBe(false);
    });

    it('still opens the calendar on ArrowDown keyup', async () => {
      wrapper = mountPicker();
      const pickerInput = wrapper.find('.lx-date-time-picker.lx-input-area');

      await pickerInput.trigger('keyup', { key: 'ArrowDown' });

      expect(document.body.querySelector('.lx-calendar-container')).toBeTruthy();
    });
  });

  describe('Tab focus trap is limited to the dropdown variant', () => {
    function dispatchTab(element, shiftKey = false) {
      const event = new KeyboardEvent('keydown', {
        key: 'Tab',
        shiftKey,
        bubbles: true,
        cancelable: true,
      });
      element.dispatchEvent(event);
      return event;
    }

    function mountPicker(variant) {
      return mount(LxDateTimePicker, {
        props: {
          modelValue: '2025-05-14',
          variant,
          kind: 'date',
        },
        global: {
          stubs: ['router-link'],
          directives: {
            ClickAway: dummyClickAway,
          },
        },
      });
    }

    it('does not trap Tab for the inline "full" variant so focus can leave the calendar', () => {
      wrapper = mountPicker('full');
      const container = wrapper.find('.lx-calendar-container').element;

      expect(dispatchTab(container).defaultPrevented).toBe(false);
      expect(dispatchTab(container, true).defaultPrevented).toBe(false);
    });

    it('does not trap Tab for the inline "picker" variant', () => {
      wrapper = mountPicker('picker');
      const container = wrapper.find('.lx-calendar-container').element;

      expect(dispatchTab(container).defaultPrevented).toBe(false);
    });

    it('still traps Tab within the dropdown "default" variant', async () => {
      wrapper = mountPicker('default');
      await wrapper
        .find('.lx-date-time-picker.lx-input-area')
        .trigger('keyup', { key: 'ArrowDown' });

      const container = document.body.querySelector('.lx-calendar-container');
      expect(container).toBeTruthy();

      expect(dispatchTab(container).defaultPrevented).toBe(true);
    });
  });

  describe('Touch mode keeps the active unit-grid cell keyboard-focusable', () => {
    let originalMatchMedia;

    beforeEach(() => {
      originalMatchMedia = window.matchMedia;
      // Simulate a coarse/no pointer (e.g. a Windows touch/hybrid device) so isTouchMode is true.
      window.matchMedia = (query) => ({
        matches: /pointer:\s*coarse|pointer:\s*none/.test(query),
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      });
    });

    afterEach(() => {
      window.matchMedia = originalMatchMedia;
    });

    async function openPicker(kind) {
      wrapper = mount(LxDateTimePicker, {
        props: { modelValue: '2025-05-14', variant: 'default', kind },
        global: {
          stubs: ['router-link'],
          directives: { ClickAway: dummyClickAway },
        },
      });
      await wrapper
        .find('.lx-date-time-picker.lx-input-area')
        .trigger('keyup', { key: 'ArrowDown' });
      await nextTick();
      return document.body.querySelector('.lx-calendar-container');
    }

    // Quarters/months/years used to force every cell to tabindex="-1" in touch mode, which
    // trapped keyboard focus on the header nav buttons with no way to reach a cell to select.
    it.each([
      ['quarters', '.lx-calendar-quarter'],
      ['month', '.lx-calendar-month'],
      ['year', '.lx-calendar-year'],
    ])(
      '%s: at least one cell stays tabbable when a coarse pointer is reported',
      async (kind, cell) => {
        const container = await openPicker(kind);
        expect(container).toBeTruthy();

        const tabbable = container.querySelectorAll(`${cell}[tabindex="0"]`);
        expect(tabbable.length).toBeGreaterThan(0);
      }
    );
  });

  describe('Space does not scroll the page in non-input modes', () => {
    function mountPicker(kind) {
      return mount(LxDateTimePicker, {
        props: {
          modelValue: '2025-05-14',
          variant: 'default',
          kind,
        },
        global: {
          stubs: ['router-link'],
          directives: {
            ClickAway: dummyClickAway,
          },
        },
      });
    }

    function dispatchKeydown(element, key) {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      element.dispatchEvent(event);
      return event;
    }

    test.each(['month', 'month-year', 'quarters'])(
      'prevents the default Space action on keydown for kind %s',
      (kind) => {
        wrapper = mountPicker(kind);
        const input = wrapper.find('.lx-date-time-picker.lx-input-area').element;

        expect(dispatchKeydown(input, ' ').defaultPrevented).toBe(true);
      }
    );
  });

  describe('isSingleChoiceKind (pure)', () => {
    const cur = new Date(2025, 4, 14); // 14 May 2025

    it('treats year / month / quarters as single-choice regardless of range', () => {
      expect(isSingleChoiceKind('year', cur, null, null)).toBe(true);
      expect(isSingleChoiceKind('month', cur, null, null)).toBe(true);
      expect(isSingleChoiceKind('quarters', cur, null, null)).toBe(true);
    });

    it('treats time / date-time as multi-choice regardless of range', () => {
      expect(isSingleChoiceKind('time', cur, cur, cur)).toBe(false);
      expect(isSingleChoiceKind('time-full', cur, cur, cur)).toBe(false);
      expect(isSingleChoiceKind('date-time', cur, cur, cur)).toBe(false);
      expect(isSingleChoiceKind('date-time-full', cur, cur, cur)).toBe(false);
    });

    it('month-year is single-choice only when the year is fixed', () => {
      expect(isSingleChoiceKind('month-year', cur, null, null)).toBe(false);
      expect(
        isSingleChoiceKind('month-year', cur, new Date(2025, 0, 1), new Date(2025, 11, 31))
      ).toBe(true);
      expect(
        isSingleChoiceKind('month-year', cur, new Date(2024, 0, 1), new Date(2026, 11, 31))
      ).toBe(false);
    });

    it('date is single-choice only when both month and year are fixed', () => {
      expect(isSingleChoiceKind('date', cur, null, null)).toBe(false);
      // one year, many months -> still multi-choice
      expect(isSingleChoiceKind('date', cur, new Date(2025, 0, 1), new Date(2025, 11, 31))).toBe(
        false
      );
      // one month -> single (day) choice
      expect(isSingleChoiceKind('date', cur, new Date(2025, 4, 1), new Date(2025, 4, 31))).toBe(
        true
      );
    });
  });

  describe('auto-close on single choice', () => {
    const openCalendar = async (kind, extraProps = {}) => {
      wrapper = mount(LxDateTimePicker, {
        props: {
          variant: 'default',
          kind,
          ...extraProps,
        },
        global: {
          stubs: ['router-link'],
          directives: {
            ClickAway: dummyClickAway,
          },
        },
      });

      const pickerInput = wrapper.find('.lx-date-time-picker.lx-input-area');
      await pickerInput.trigger('keyup', { key: 'ArrowDown' });

      const container = document.body.querySelector('.lx-calendar-container');
      expect(container).toBeTruthy();
      return container;
    };

    const clickCell = async (container, selector) => {
      const cell = container.querySelector(selector);
      expect(cell).toBeTruthy();
      cell.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await wrapper.vm.$nextTick();
    };

    const isOpen = () => Boolean(document.body.querySelector('.lx-calendar-container'));

    test.each([
      ['year', '.lx-calendar-year:not(.lx-disabled-year)'],
      ['month', '.lx-calendar-month:not(.lx-disabled-month)'],
      ['quarters', '.lx-calendar-quarter:not(.lx-disabled-quarter)'],
    ])('kind %s closes the picker when the choice is clicked', async (kind, selector) => {
      const container = await openCalendar(kind, { modelValue: null });
      await clickCell(container, selector);
      expect(isOpen()).toBe(false);
    });

    test('month-year with a selectable year stays open on month click', async () => {
      const container = await openCalendar('month-year', { modelValue: '2026-02' });
      await clickCell(container, '.lx-calendar-month:not(.lx-disabled-month)');
      expect(isOpen()).toBe(true);
    });

    test('month-year closes on month click when the year is disabled (single year range)', async () => {
      const container = await openCalendar('month-year', {
        modelValue: '2026-06',
        minDate: new Date(2026, 0, 1),
        maxDate: new Date(2026, 11, 31),
      });
      // The whole selectable range sits in one year, so the year selector is
      // disabled and the picker collapses to a single (month) choice.
      expect(container.querySelector('.lx-calendar-years-select-button').disabled).toBe(true);
      await clickCell(container, '.lx-calendar-month:not(.lx-disabled-month)');
      expect(isOpen()).toBe(false);
    });

    test('kind date stays open on day click (multi-choice, unchanged)', async () => {
      const container = await openCalendar('date', { modelValue: '2025-05-14' });
      await clickCell(container, '.lx-calendar-day:not(.lx-other-month):not(.lx-disabled-date)');
      expect(isOpen()).toBe(true);
    });

    test('kind date stays open when only the year is fixed but months are navigable', async () => {
      // Whole of 2025 is selectable: the year selector is disabled but the month
      // selector is not, so the picker still offers more than one choice.
      const container = await openCalendar('date', {
        modelValue: '2025-05-14',
        minDate: new Date(2025, 0, 1),
        maxDate: new Date(2025, 11, 31),
      });
      expect(container.querySelector('.lx-calendar-years-select-button').disabled).toBe(true);
      expect(container.querySelector('.lx-calendar-months-select-button').disabled).toBe(false);
      await clickCell(container, '.lx-calendar-day:not(.lx-other-month):not(.lx-disabled-date)');
      expect(isOpen()).toBe(true);
    });

    test('kind date closes on day click when confined to a single month', async () => {
      // min/max sit inside one month, disabling both the month and year selectors,
      // so the only remaining choice is the day.
      const container = await openCalendar('date', {
        modelValue: '2025-05-14',
        minDate: new Date(2025, 4, 1),
        maxDate: new Date(2025, 4, 31),
      });
      expect(container.querySelector('.lx-calendar-years-select-button').disabled).toBe(true);
      expect(container.querySelector('.lx-calendar-months-select-button').disabled).toBe(true);
      await clickCell(container, '.lx-calendar-day:not(.lx-other-month):not(.lx-disabled-date)');
      expect(isOpen()).toBe(false);
    });
  });

  describe('keyboard: enter closes, space keeps open', () => {
    const open = async (kind, extraProps = {}) => {
      wrapper = mount(LxDateTimePicker, {
        props: { variant: 'default', kind, modelValue: null, ...extraProps },
        global: {
          stubs: ['router-link'],
          directives: { ClickAway: dummyClickAway },
        },
      });
      const input = wrapper.find('.lx-date-time-picker.lx-input-area');
      await input.trigger('keyup', { key: 'ArrowDown' });
      const container = document.body.querySelector('.lx-calendar-container');
      expect(container).toBeTruthy();
      return container;
    };

    const isOpen = () => Boolean(document.body.querySelector('.lx-calendar-container'));

    const press = async (el, type, key) => {
      expect(el).toBeTruthy();
      el.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }));
      await wrapper.vm.$nextTick();
    };

    const timeItem = (c, column) =>
      c.querySelector(`.lx-time-list-item[data-column="${column}"]:not(.is-disabled)`);
    const monthCell = (c) => c.querySelector('.lx-calendar-month:not(.lx-disabled-month)');
    const clickDay = async (c) => {
      const day = c.querySelector('.lx-calendar-day:not(.lx-other-month):not(.lx-disabled-date)');
      expect(day).toBeTruthy();
      day.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await wrapper.vm.$nextTick();
    };
    const dayCell = (c) =>
      c.querySelector('.lx-calendar-day:not(.lx-other-month):not(.lx-disabled-date)');

    // Selects every part except the last, then presses Enter on the last -> should close.
    // key/value: the ordered columns to fill; the final one is committed with Enter.
    const timeColumns = {
      time: ['hours', 'minutes'],
      'time-full': ['hours', 'minutes', 'seconds'],
      'date-time': ['hours', 'minutes'],
      'date-time-full': ['hours', 'minutes', 'seconds'],
    };

    test.each(['time', 'time-full', 'date-time', 'date-time-full'])(
      'kind %s: Enter closes only once the last part is selected',
      async (kind) => {
        const c = await open(kind);
        if (kind === 'date-time' || kind === 'date-time-full') await clickDay(c);

        const cols = timeColumns[kind];
        // Select all but the last part with Space; the picker must stay open.
        for (let i = 0; i < cols.length - 1; i += 1) {
          // eslint-disable-next-line no-await-in-loop
          await press(timeItem(c, cols[i]), 'keydown', ' ');
          expect(isOpen()).toBe(true);
        }
        // Enter on the last part completes the value and closes.
        await press(timeItem(c, cols[cols.length - 1]), 'keydown', 'Enter');
        expect(isOpen()).toBe(false);
      }
    );

    test.each(['time', 'time-full', 'date-time', 'date-time-full'])(
      'kind %s: Enter on the first part does NOT close (incomplete)',
      async (kind) => {
        const c = await open(kind);
        if (kind === 'date-time' || kind === 'date-time-full') await clickDay(c);
        await press(timeItem(c, 'hours'), 'keydown', 'Enter');
        expect(isOpen()).toBe(true);
      }
    );

    // Reverse order: fill the time first, then select the day last with Enter -> should close.
    test.each(['date-time', 'date-time-full'])(
      'kind %s: Enter on the day closes when time was selected first',
      async (kind) => {
        const c = await open(kind);

        // Fill every time part first; without a day the picker must stay open.
        await timeColumns[kind].reduce(async (previousSelection, col) => {
          await previousSelection;
          await press(timeItem(c, col), 'keydown', 'Enter');
          expect(isOpen()).toBe(true);
        }, Promise.resolve());
        // Day selected last completes the value and closes.
        await press(dayCell(c), 'keyup', 'Enter');
        expect(isOpen()).toBe(false);
      }
    );

    test('time: Space on the last part selects but keeps the picker open', async () => {
      const c = await open('time');
      await press(timeItem(c, 'hours'), 'keydown', ' ');
      await press(timeItem(c, 'minutes'), 'keydown', ' ');
      expect(isOpen()).toBe(true);
    });

    test('month-year: Enter on a month closes the picker', async () => {
      const c = await open('month-year', { modelValue: '2026-02' });
      await press(monthCell(c), 'keyup', 'Enter');
      expect(isOpen()).toBe(false);
    });

    test('month-year: Space on a month keeps the picker open', async () => {
      const c = await open('month-year', { modelValue: '2026-02' });
      await press(monthCell(c), 'keyup', ' ');
      expect(isOpen()).toBe(true);
    });
  });

  describe('month-year finalizes on the month, not the year', () => {
    const open = async (extraProps = {}) => {
      wrapper = mount(LxDateTimePicker, {
        props: { variant: 'default', kind: 'month-year', modelValue: '2026-02', ...extraProps },
        global: {
          stubs: ['router-link'],
          directives: { ClickAway: dummyClickAway },
        },
      });
      const input = wrapper.find('.lx-date-time-picker.lx-input-area');
      await input.trigger('keyup', { key: 'ArrowDown' });
      const container = document.body.querySelector('.lx-calendar-container');
      expect(container).toBeTruthy();
      return container;
    };
    const click = async (el) => {
      expect(el).toBeTruthy();
      el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await wrapper.vm.$nextTick();
    };
    const emitCount = () => wrapper.emitted('update:modelValue')?.length ?? 0;

    it('selecting a year does not emit; picking a month afterwards does', async () => {
      const c = await open();

      // Open the year layout and pick a year.
      await click(c.querySelector('.lx-calendar-years-select-button'));
      const before = emitCount();
      await click(c.querySelector('.lx-calendar-year:not(.lx-disabled-year)'));

      // Year alone must NOT emit and must return to the month grid.
      expect(emitCount()).toBe(before);
      expect(c.querySelector('.lx-calendar-month')).toBeTruthy();

      // Picking a month finalizes the value and emits.
      await click(c.querySelector('.lx-calendar-month:not(.lx-disabled-month)'));
      expect(emitCount()).toBe(before + 1);
    });

    it('keeps the month highlight on the committed year while browsing another year', async () => {
      const c = await open(); // committed 2026-02

      // The committed month is highlighted in its own (2026) grid.
      expect(c.querySelector('.lx-calendar-month.lx-selected-month')).toBeTruthy();

      // Browse to a different year without picking a month.
      await click(c.querySelector('.lx-calendar-years-select-button'));
      const otherYear = [...c.querySelectorAll('.lx-calendar-year:not(.lx-disabled-year)')].find(
        (el) => el.textContent.trim() !== '2026'
      );
      await click(otherYear);

      // The other year's grid shows no selected month (the value still belongs to 2026).
      expect(c.querySelector('.lx-calendar-month.lx-selected-month')).toBeNull();
    });
  });

  describe('date-time entry order', () => {
    const openCalendar = async (kind) => {
      wrapper = mount(LxDateTimePicker, {
        props: {
          modelValue: null,
          variant: 'default',
          kind,
        },
        global: {
          stubs: ['router-link'],
          directives: {
            ClickAway: dummyClickAway,
          },
        },
      });

      const pickerInput = wrapper.find('.lx-date-time-picker.lx-input-area');
      await pickerInput.trigger('keyup', { key: 'ArrowDown' });

      const container = document.body.querySelector('.lx-calendar-container');
      expect(container).toBeTruthy();
      return container;
    };

    // mirrors a real parent: whatever the picker emits is bound straight back to it
    const openCalendarWithBoundModel = async (kind) => {
      wrapper = mount(LxDateTimePicker, {
        props: {
          modelValue: null,
          variant: 'default',
          kind,
          'onUpdate:modelValue': (value) => wrapper.setProps({ modelValue: value }),
        },
        global: {
          stubs: ['router-link'],
          directives: {
            ClickAway: dummyClickAway,
          },
        },
      });

      const pickerInput = wrapper.find('.lx-date-time-picker.lx-input-area');
      await pickerInput.trigger('keyup', { key: 'ArrowDown' });

      const container = document.body.querySelector('.lx-calendar-container');
      expect(container).toBeTruthy();
      return container;
    };

    const clickTime = async (container, column) => {
      const item = container.querySelector(
        `.lx-time-list-item[data-column="${column}"]:not(.is-disabled)`
      );
      expect(item).toBeTruthy();
      item.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await wrapper.vm.$nextTick();
      return Number(item.getAttribute('data-value'));
    };

    const clickDay = async (container) => {
      const day = container.querySelector(
        '.lx-calendar-day:not(.lx-other-month):not(.lx-disabled-date)'
      );
      expect(day).toBeTruthy();
      const dayNumber = Number(day.querySelector('.lx-calendar-day-content').textContent.trim());
      day.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await wrapper.vm.$nextTick();
      return dayNumber;
    };

    const clickTimeAt = async (container, column, index) => {
      const items = container.querySelectorAll(
        `.lx-time-list-item[data-column="${column}"]:not(.is-disabled)`
      );
      const item = items[index];
      expect(item).toBeTruthy();
      item.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await wrapper.vm.$nextTick();
      return Number(item.getAttribute('data-value'));
    };

    const selectYear = async (container, year) => {
      container
        .querySelector('.lx-calendar-years-select-button')
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await wrapper.vm.$nextTick();

      const cell = container.querySelector(`.lx-calendar-year[aria-label="${year}"]`);
      expect(cell).toBeTruthy();
      cell.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await wrapper.vm.$nextTick();
    };

    const selectMonth = async (container, monthIndex) => {
      container
        .querySelector('.lx-calendar-months-select-button')
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await wrapper.vm.$nextTick();

      const cell = container.querySelectorAll('.lx-calendar-month')[monthIndex];
      expect(cell).toBeTruthy();
      cell.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await wrapper.vm.$nextTick();
    };

    const slide = async (container, direction) => {
      const button = container.querySelector(`.lx-${direction}-slide-button`);
      expect(button).toBeTruthy();

      // the slide buttons are debounced, so the timers are run without waiting for them
      vi.useFakeTimers();
      try {
        button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        vi.advanceTimersByTime(100);
      } finally {
        vi.useRealTimers();
      }
      await wrapper.vm.$nextTick();
    };

    const emittedCount = () => wrapper.emitted('update:modelValue')?.length ?? 0;

    const lastEmittedDate = () => {
      const emitted = wrapper.emitted('update:modelValue');
      expect(emitted).toBeTruthy();
      const last = emitted[emitted.length - 1][0];
      expect(last).toBeTruthy();
      const date = last instanceof Date ? last : new Date(last);
      expect(Number.isNaN(date.getTime())).toBe(false);
      return date;
    };

    describe.each(['date-time', 'date-time-full'])('%s', (kind) => {
      const isFull = kind === 'date-time-full';

      it('emits the value when time is entered before the day (time-first)', async () => {
        const container = await openCalendar(kind);

        const hour = await clickTime(container, 'hours');
        const minute = await clickTime(container, 'minutes');
        const second = isFull ? await clickTime(container, 'seconds') : null;

        const dayNumber = await clickDay(container);

        const value = lastEmittedDate();
        expect(value.getDate()).toBe(dayNumber);
        expect(value.getHours()).toBe(hour);
        expect(value.getMinutes()).toBe(minute);
        if (isFull) expect(value.getSeconds()).toBe(second);
      });

      it('emits the value when the day is selected before the time (date-first)', async () => {
        const container = await openCalendar(kind);

        const dayNumber = await clickDay(container);

        const hour = await clickTime(container, 'hours');
        const minute = await clickTime(container, 'minutes');
        const second = isFull ? await clickTime(container, 'seconds') : null;

        const value = lastEmittedDate();
        expect(value.getDate()).toBe(dayNumber);
        expect(value.getHours()).toBe(hour);
        expect(value.getMinutes()).toBe(minute);
        if (isFull) expect(value.getSeconds()).toBe(second);
      });

      it('keeps emitting on every time change while the date stays the same', async () => {
        const container = await openCalendar(kind);

        const dayNumber = await clickDay(container);
        await clickTime(container, 'hours');
        await clickTime(container, 'minutes');
        if (isFull) await clickTime(container, 'seconds');

        const emitCount = emittedCount();
        const hour = await clickTimeAt(container, 'hours', 2);

        expect(emittedCount()).toBe(emitCount + 1);
        const value = lastEmittedDate();
        expect(value.getDate()).toBe(dayNumber);
        expect(value.getHours()).toBe(hour);
      });

      it('applies a time change to the emitted date while the year picker moved on', async () => {
        const container = await openCalendar(kind);

        const dayNumber = await clickDay(container);
        await clickTime(container, 'hours');
        await clickTime(container, 'minutes');
        if (isFull) await clickTime(container, 'seconds');

        const emitted = lastEmittedDate();
        const year = emitted.getFullYear() + 3;
        await selectYear(container, year);

        const emitCount = emittedCount();
        const hour = await clickTimeAt(container, 'hours', 2);

        // the browsed year is not part of the value yet, only the new hour is
        expect(emittedCount()).toBe(emitCount + 1);
        const timeOnly = lastEmittedDate();
        expect(timeOnly.getFullYear()).toBe(emitted.getFullYear());
        expect(timeOnly.getMonth()).toBe(emitted.getMonth());
        expect(timeOnly.getDate()).toBe(dayNumber);
        expect(timeOnly.getHours()).toBe(hour);

        const newDayNumber = await clickDay(container);

        const value = lastEmittedDate();
        expect(value.getFullYear()).toBe(year);
        expect(value.getDate()).toBe(newDayNumber);
        expect(value.getHours()).toBe(hour);
      });

      it('applies a time change to the emitted date while the month picker moved on', async () => {
        const container = await openCalendar(kind);

        const dayNumber = await clickDay(container);
        await clickTime(container, 'hours');
        await clickTime(container, 'minutes');
        if (isFull) await clickTime(container, 'seconds');

        const emitted = lastEmittedDate();
        const month = (emitted.getMonth() + 1) % 12;
        await selectMonth(container, month);

        const emitCount = emittedCount();
        const hour = await clickTimeAt(container, 'hours', 2);

        expect(emittedCount()).toBe(emitCount + 1);
        const timeOnly = lastEmittedDate();
        expect(timeOnly.getMonth()).toBe(emitted.getMonth());
        expect(timeOnly.getDate()).toBe(dayNumber);
        expect(timeOnly.getHours()).toBe(hour);

        const newDayNumber = await clickDay(container);

        const value = lastEmittedDate();
        expect(value.getMonth()).toBe(month);
        expect(value.getDate()).toBe(newDayNumber);
        expect(value.getHours()).toBe(hour);
      });

      it('applies a time change to the emitted date while the slide arrows moved on', async () => {
        const container = await openCalendar(kind);

        const dayNumber = await clickDay(container);
        await clickTime(container, 'hours');
        await clickTime(container, 'minutes');
        if (isFull) await clickTime(container, 'seconds');

        const emitted = lastEmittedDate();
        await slide(container, 'next');

        const emitCount = emittedCount();
        const hour = await clickTimeAt(container, 'hours', 2);

        expect(emittedCount()).toBe(emitCount + 1);
        const timeOnly = lastEmittedDate();
        expect(timeOnly.getMonth()).toBe(emitted.getMonth());
        expect(timeOnly.getDate()).toBe(dayNumber);
        expect(timeOnly.getHours()).toBe(hour);

        const newDayNumber = await clickDay(container);

        const value = lastEmittedDate();
        expect(value.getMonth()).toBe((emitted.getMonth() + 1) % 12);
        expect(value.getDate()).toBe(newDayNumber);
        expect(value.getHours()).toBe(hour);
      });

      it('keeps the date on time changes made after sliding back and forth', async () => {
        const container = await openCalendar(kind);

        const dayNumber = await clickDay(container);
        await clickTime(container, 'hours');
        await clickTime(container, 'minutes');
        if (isFull) await clickTime(container, 'seconds');

        const emitted = lastEmittedDate();
        await slide(container, 'next');
        await slide(container, 'previous');

        const emitCount = emittedCount();
        const hour = await clickTimeAt(container, 'hours', 2);

        expect(emittedCount()).toBe(emitCount + 1);
        const value = lastEmittedDate();
        expect(value.getMonth()).toBe(emitted.getMonth());
        expect(value.getDate()).toBe(dayNumber);
        expect(value.getHours()).toBe(hour);
      });

      it('keeps the browsed month out of the value when the model is bound back', async () => {
        const container = await openCalendarWithBoundModel(kind);

        const dayNumber = await clickDay(container);
        await clickTime(container, 'hours');
        await clickTime(container, 'minutes');
        if (isFull) await clickTime(container, 'seconds');

        const emitted = lastEmittedDate();
        await slide(container, 'next');

        const hour = await clickTimeAt(container, 'hours', 2);

        const timeOnly = lastEmittedDate();
        expect(timeOnly.getMonth()).toBe(emitted.getMonth());
        expect(timeOnly.getDate()).toBe(dayNumber);
        expect(timeOnly.getHours()).toBe(hour);

        const newDayNumber = await clickDay(container);

        const value = lastEmittedDate();
        expect(value.getMonth()).toBe((emitted.getMonth() + 1) % 12);
        expect(value.getDate()).toBe(newDayNumber);
        expect(value.getHours()).toBe(hour);
      });

      it('keeps emitting when the year picker is left on the selected year', async () => {
        const container = await openCalendar(kind);

        await clickDay(container);
        await clickTime(container, 'hours');
        await clickTime(container, 'minutes');
        if (isFull) await clickTime(container, 'seconds');

        await selectYear(container, lastEmittedDate().getFullYear());

        const emitCount = emittedCount();
        const hour = await clickTimeAt(container, 'hours', 2);

        expect(emittedCount()).toBe(emitCount + 1);
        expect(lastEmittedDate().getHours()).toBe(hour);
      });
    });
  });

  // Regression: the minDate day used to auto-fill the time and emit, while any other day waited
  // for the full entry.
  describe('date-time with bounds waits for the full entry', () => {
    // 11th of next month, so the calendar always opens on the minDate month
    const today = new Date();
    const minDate = new Date(today.getFullYear(), today.getMonth() + 1, 11, 17, 0, 0);

    const openCalendar = async (kind) => {
      wrapper = mount(LxDateTimePicker, {
        props: { modelValue: null, variant: 'default', kind, minDate },
        global: {
          stubs: ['router-link'],
          directives: { ClickAway: dummyClickAway },
        },
      });

      const pickerInput = wrapper.find('.lx-date-time-picker.lx-input-area');
      await pickerInput.trigger('keyup', { key: 'ArrowDown' });

      const container = document.body.querySelector('.lx-calendar-container');
      expect(container).toBeTruthy();
      return container;
    };

    const clickDayNumber = async (container, dayNumber) => {
      const day = [
        ...container.querySelectorAll(
          '.lx-calendar-day:not(.lx-other-month):not(.lx-disabled-date)'
        ),
      ].find(
        (el) =>
          Number(el.querySelector('.lx-calendar-day-content').textContent.trim()) === dayNumber
      );
      expect(day).toBeTruthy();
      day.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await wrapper.vm.$nextTick();
    };

    const clickTime = async (container, column) => {
      const item = container.querySelector(
        `.lx-time-list-item[data-column="${column}"]:not(.is-disabled)`
      );
      expect(item).toBeTruthy();
      item.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await wrapper.vm.$nextTick();
      return Number(item.getAttribute('data-value'));
    };

    const emittedCount = () => wrapper.emitted('update:modelValue')?.length ?? 0;

    const lastEmittedDate = () => {
      const emitted = wrapper.emitted('update:modelValue');
      expect(emitted).toBeTruthy();
      const last = emitted[emitted.length - 1][0];
      expect(last).toBeTruthy();
      return last instanceof Date ? last : new Date(last);
    };

    describe.each(['date-time', 'date-time-full'])('%s', (kind) => {
      const isFull = kind === 'date-time-full';

      it('does not emit when the minDate day is picked without a time', async () => {
        const container = await openCalendar(kind);

        const before = emittedCount();
        await clickDayNumber(container, minDate.getDate());

        expect(emittedCount()).toBe(before);
      });

      it('emits the same way for the minDate day and a later day', async () => {
        const container = await openCalendar(kind);

        const before = emittedCount();
        await clickDayNumber(container, minDate.getDate() + 1);
        const afterLaterDay = emittedCount();

        await clickDayNumber(container, minDate.getDate());

        expect(afterLaterDay).toBe(before);
        expect(emittedCount()).toBe(before);
      });

      it('emits once the time is entered on the minDate day, respecting the bound', async () => {
        const container = await openCalendar(kind);

        await clickDayNumber(container, minDate.getDate());
        const before = emittedCount();

        await clickTime(container, 'hours');
        const minute = await clickTime(container, 'minutes');
        if (isFull) await clickTime(container, 'seconds');

        expect(emittedCount()).toBeGreaterThan(before);
        const value = lastEmittedDate();
        expect(value.getDate()).toBe(minDate.getDate());
        expect(value.getHours()).toBeGreaterThanOrEqual(minDate.getHours());
        expect(value.getMinutes()).toBe(minute);
      });

      it('still clamps an already entered time when the minDate day is picked', async () => {
        const container = await openCalendar(kind);

        await clickDayNumber(container, minDate.getDate() + 1);
        const hour = await clickTime(container, 'hours');
        const minute = await clickTime(container, 'minutes');
        if (isFull) await clickTime(container, 'seconds');

        await clickDayNumber(container, minDate.getDate());

        const value = lastEmittedDate();
        expect(value.getDate()).toBe(minDate.getDate());
        expect(value.getHours()).toBe(Math.max(hour, minDate.getHours()));
        expect(value.getMinutes()).toBe(minute);
      });
    });
  });

  // Regression: closing with only the day picked used to commit 00:00, which falls outside a
  // minDate on that same day and got cleared on the next open.
  describe('date-time falls back to the bound time on the bound day', () => {
    const today = new Date();

    const openCalendar = async (kind, { minDate, maxDate }) => {
      wrapper = mount(LxDateTimePicker, {
        props: { modelValue: null, variant: 'default', kind, minDate, maxDate },
        global: {
          stubs: ['router-link'],
          directives: { ClickAway: dummyClickAway },
        },
      });

      const pickerInput = wrapper.find('.lx-date-time-picker.lx-input-area');
      await pickerInput.trigger('keyup', { key: 'ArrowDown' });

      const container = document.body.querySelector('.lx-calendar-container');
      expect(container).toBeTruthy();
      return container;
    };

    const clickDayNumber = async (container, dayNumber) => {
      const day = [
        ...container.querySelectorAll(
          '.lx-calendar-day:not(.lx-other-month):not(.lx-disabled-date)'
        ),
      ].find(
        (el) =>
          Number(el.querySelector('.lx-calendar-day-content').textContent.trim()) === dayNumber
      );
      expect(day).toBeTruthy();
      day.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await wrapper.vm.$nextTick();
    };

    const clickTime = async (container, column) => {
      const item = container.querySelector(
        `.lx-time-list-item[data-column="${column}"]:not(.is-disabled)`
      );
      expect(item).toBeTruthy();
      item.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await wrapper.vm.$nextTick();
      return Number(item.getAttribute('data-value'));
    };

    // closing the picker is what commits a half-entered value
    const closePicker = async () => {
      await wrapper.find('.lx-date-time-picker.lx-input-area').trigger('keydown', {
        key: 'Escape',
      });
      await wrapper.vm.$nextTick();
    };

    const lastEmittedDate = () => {
      const emitted = wrapper.emitted('update:modelValue');
      expect(emitted).toBeTruthy();
      const last = emitted[emitted.length - 1][0];
      expect(last).toBeTruthy();
      return last instanceof Date ? last : new Date(last);
    };

    describe.each(['date-time', 'date-time-full'])('%s', (kind) => {
      const boundSeconds = kind === 'date-time-full' ? 30 : 0;
      // both bounds are in the future, so the calendar opens on the minDate month
      const minDate = new Date(today.getFullYear(), today.getMonth() + 1, 11, 17, 45, boundSeconds);
      const maxDate = new Date(today.getFullYear(), today.getMonth() + 1, 20, 9, 15, boundSeconds);
      const bounds = { minDate, maxDate };

      it('commits the minDate time when only the minDate day was picked', async () => {
        const container = await openCalendar(kind, bounds);

        await clickDayNumber(container, minDate.getDate());
        await closePicker();

        const value = lastEmittedDate();
        expect(value.getDate()).toBe(minDate.getDate());
        expect(value.getHours()).toBe(minDate.getHours());
        expect(value.getMinutes()).toBe(minDate.getMinutes());
        expect(value.getSeconds()).toBe(boundSeconds);
        expect(value.getTime()).toBeGreaterThanOrEqual(minDate.getTime());
      });

      it('commits the maxDate time when only the maxDate day was picked', async () => {
        const container = await openCalendar(kind, bounds);

        await clickDayNumber(container, maxDate.getDate());
        await closePicker();

        const value = lastEmittedDate();
        expect(value.getDate()).toBe(maxDate.getDate());
        expect(value.getHours()).toBe(maxDate.getHours());
        expect(value.getMinutes()).toBe(maxDate.getMinutes());
        expect(value.getSeconds()).toBe(boundSeconds);
        expect(value.getTime()).toBeLessThanOrEqual(maxDate.getTime());
      });

      it('pulls a half-entered time on the minDate day up to the bound', async () => {
        const container = await openCalendar(kind, bounds);

        await clickDayNumber(container, minDate.getDate());
        const hour = await clickTime(container, 'hours');
        expect(hour).toBe(minDate.getHours());
        await closePicker();

        const value = lastEmittedDate();
        expect(value.getHours()).toBe(minDate.getHours());
        expect(value.getMinutes()).toBe(minDate.getMinutes());
      });

      it('still falls back to midnight on a day between the bounds', async () => {
        const container = await openCalendar(kind, bounds);

        await clickDayNumber(container, minDate.getDate() + 1);
        await closePicker();

        const value = lastEmittedDate();
        expect(value.getDate()).toBe(minDate.getDate() + 1);
        expect(value.getHours()).toBe(0);
        expect(value.getMinutes()).toBe(0);
        expect(value.getSeconds()).toBe(0);
      });
    });
  });

  it('readOnly', () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        readOnly: true,
        modelValue: '2002-02-18',
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    readOnlyTest(wrapper);
  });

  it('readOnly date-time without seconds', () => {
    wrapper = mount(LxDateTimePicker, {
      props: { readOnly: true, kind: 'date-time', modelValue: '2025-12-18T13:20' },
      global: { stubs: ['router-link'], directives: { ClickAway: dummyClickAway } },
    });

    expect(wrapper.find('p.lx-data').text()).toContain('18.12.2025. 13:20');
  });

  it('disabled', () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        disabled: true,
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    disabledTest(wrapper);
  });

  it('invalid', () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        invalid: true,
        invalidationMessage: 'Invalid input',
        modelValue: '2002-02-18',
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    invalidTest(wrapper);
  });

  it('modelValue', async () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: '2002-02-18',
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });
    await wrapper.trigger('');
    expect(wrapper.find('input').element.value).toBe('18.02.2002.');
  });

  describe('texts', () => {
    it('todayButton', () => {
      expect(LxDateTimePicker).toBeTruthy();

      wrapper = mount(LxDateTimePicker, {
        props: {
          modelValue: '2002-02-18',
          variant: 'picker',
          kind: 'date',
          texts: {
            todayButton: 'Today',
          },
        },
        global: {
          stubs: ['router-link'],
          directives: {
            ClickAway: dummyClickAway,
          },
        },
      });

      expect(
        wrapper.find('.lx-button.lx-button-ghost.lx-button-icon-only').attributes('data-lx-tooltip')
      ).toBe('Today');
    });

    it('clearButton', () => {
      expect(LxDateTimePicker).toBeTruthy();

      wrapper = mount(LxDateTimePicker, {
        props: {
          modelValue: '2002-02-18',
          variant: 'picker',
          kind: 'date',
          texts: {
            clearButton: 'Attīrīt vērtību',
          },
        },
        global: {
          stubs: ['router-link'],
          directives: {
            ClickAway: dummyClickAway,
          },
        },
      });

      const clearButtons = wrapper.findAll('.lx-button.lx-button-ghost');
      const clearButton = clearButtons.find(
        (btn) => btn.attributes('data-lx-tooltip') === 'Attīrīt vērtību'
      );
      expect(clearButton).toBeTruthy();
    });

    it('clear', () => {
      expect(LxDateTimePicker).toBeTruthy();

      wrapper = mount(LxDateTimePicker, {
        props: {
          modelValue: '00:00',
          variant: 'picker',
          kind: 'time',
          texts: {
            clear: 'Attīrīt',
          },
        },
        global: {
          stubs: ['router-link'],
          directives: {
            ClickAway: dummyClickAway,
          },
        },
      });

      const clearButtons = wrapper.findAll('.lx-button.lx-button-ghost');
      const clearButton = clearButtons.find((btn) => btn.text('Attīrīt'));
      expect(clearButton).toBeTruthy();
    });
  });

  it('min/max', async () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: '2002-02-18',
        minDate: new Date('2002-02-01'),
        maxDate: new Date('2002-02-28'),
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    await wrapper.setProps({ modelValue: '2002-02-20' });
    expect(wrapper.find('input').element.value).toBe('20.02.2002.');

    //   Set prop higher than maxDate
    wrapper.setProps({ modelValue: '2002-03-20' });
    expect(wrapper.find('input').element.value).toBe('20.02.2002.');

    //   Set prop below than minDate
    wrapper.setProps({ modelValue: '2002-01-20' });
    expect(wrapper.find('input').element.value).toBe('20.02.2002.');
  });

  it('min/max outside of today in future', async () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: '2030-05-14',
        variant: 'picker',
        kind: 'date',
        minDate: new Date('2030-06-01'),
        maxDate: new Date('2030-07-28'),
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    const monthSelectButton = wrapper.find('.lx-button.lx-calendar-months-select-button');
    expect(monthSelectButton).toBeTruthy();
    expect(monthSelectButton.attributes('aria-label')).toBe('Jūnijs');
  });

  it('min/max outside of today in future different year', async () => {
    expect(LxDateTimePicker).toBeTruthy();

    const now = new Date();
    const futureYear = now.getFullYear() + 2;
    const today = now.toISOString().slice(0, 10);

    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: today,
        variant: 'picker',
        kind: 'date',
        minDate: new Date(futureYear, 5, 1),
        maxDate: new Date(futureYear, 6, 28),
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    const monthSelectButton = wrapper.find('.lx-button.lx-calendar-months-select-button');
    expect(monthSelectButton).toBeTruthy();
    expect(monthSelectButton.attributes('aria-label')).toBe('Jūnijs');

    const yearSelectButton = wrapper.find('.lx-button.lx-calendar-years-select-button');
    expect(yearSelectButton).toBeTruthy();
    expect(yearSelectButton.attributes('aria-label')).toBe(String(futureYear));
  });

  it('min/max outside of today in future different year', async () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: '2025-05-14',
        variant: 'picker',
        kind: 'date',
        minDate: new Date('2030-06-01'),
        maxDate: new Date('2030-07-28'),
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    const monthSelectButton = wrapper.find('.lx-button.lx-calendar-months-select-button');
    expect(monthSelectButton).toBeTruthy();
    expect(monthSelectButton.attributes('aria-label')).toBe('Jūnijs');

    const yearSelectButton = wrapper.find('.lx-button.lx-calendar-years-select-button');
    expect(yearSelectButton).toBeTruthy();
    expect(yearSelectButton.attributes('aria-label')).toBe('2030');
  });

  it('min outside of today in future, max in not provided', async () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: '2025-05-14',
        variant: 'default',
        kind: 'date',
        minDate: new Date('2030-06-01'),
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    const pickerInput = wrapper.find('.lx-date-time-picker.lx-input-area');
    expect(pickerInput.exists()).toBe(true);

    await pickerInput.trigger('keyup', { key: 'ArrowDown' });

    const calendarContainer = document.body.querySelector('.lx-calendar-container');
    expect(calendarContainer).toBeTruthy();

    const monthSelectButton = calendarContainer.querySelector(
      '.lx-button.lx-calendar-months-select-button'
    );
    expect(monthSelectButton).toBeTruthy();
    expect(monthSelectButton.getAttribute('aria-label')).toBe('Jūnijs');
  });

  it('it max outside of today in past, min in not provided', async () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: '2025-05-14',
        variant: 'default',
        kind: 'date',
        maxDate: new Date('2025-04-01'),
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    const pickerInput = wrapper.find('.lx-date-time-picker.lx-input-area');
    expect(pickerInput.exists()).toBe(true);

    await pickerInput.trigger('keyup', { key: 'ArrowDown' });

    const calendarContainer = document.body.querySelector('.lx-calendar-container');
    expect(calendarContainer).toBeTruthy();

    const monthSelectButton = calendarContainer.querySelector(
      '.lx-button.lx-calendar-months-select-button'
    );
    expect(monthSelectButton).toBeTruthy();
    expect(monthSelectButton.getAttribute('aria-label')).toBe('Aprīlis');
  });

  it('kind: default, variant: picker, specialDates, dictionary', async () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: '2025-05-07',
        kind: 'date',
        variant: 'picker',
        specialDates: [
          { category: 'one', dates: ['2025-05-02', '2025-05-05', '2025-05-07'] },
          { category: 'two', dates: ['2025-05-05', '2025-05-07'] },
          { category: 'three', dates: ['2025-05-01', '2025-05-07'] },
        ],
        dictionary: [
          { id: 'one', name: 'LX standup', displayType: 'blue' },
          { id: 'two', name: 'LX/UI new release', displayType: 'red-full' },
          { id: 'three', name: 'LX lecture', displayType: 'black' },
        ],
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    // 'one'
    const specialDayOne = wrapper.findAll('.lx-calendar-day').find((day) => {
      const content = day.find('.lx-calendar-day-content');
      return content.exists() && content.text().trim() === '7';
    });
    expect(specialDayOne).toBeTruthy();
    const barsWrapperOne = specialDayOne.find('.lx-day-layer-bars');
    expect(barsWrapperOne.exists()).toBe(true);

    const barsOne = barsWrapperOne.findAll('.lx-day-layer-bar');
    expect(barsOne.length).toBe(3);

    const blueBarsOne = barsOne.filter((bar) => bar.classes().includes('bar-lx-blue'));
    const redBarsOne = barsOne.filter((bar) => bar.classes().includes('bar-lx-red'));
    const blackBarsOne = barsOne.filter((bar) => bar.classes().includes('bar-lx-black'));
    expect(blueBarsOne.length).toBe(1);
    expect(redBarsOne.length).toBe(1);
    expect(blackBarsOne.length).toBe(1);

    // 'two'
    const specialDayTwo = wrapper.findAll('.lx-calendar-day').find((day) => {
      const content = day.find('.lx-calendar-day-content');
      return content.exists() && content.text().trim() === '5';
    });
    expect(specialDayTwo).toBeTruthy();
    const barsWrapperTwo = specialDayTwo.find('.lx-day-layer-bars');
    expect(barsWrapperTwo.exists()).toBe(true);

    const barsTwo = barsWrapperTwo.findAll('.lx-day-layer-bar');
    expect(barsTwo.length).toBe(2);

    const blueBarsTwo = barsTwo.filter((bar) => bar.classes().includes('bar-lx-blue'));
    const redBarsTwo = barsTwo.filter((bar) => bar.classes().includes('bar-lx-red'));
    expect(blueBarsTwo.length).toBe(1);
    expect(redBarsTwo.length).toBe(1);

    // 'three'
    const specialDayThree = wrapper.findAll('.lx-calendar-day').find((day) => {
      const content = day.find('.lx-calendar-day-content');
      return content.exists() && content.text().trim() === '1';
    });
    expect(specialDayThree).toBeTruthy();
    const barsWrapperThree = specialDayThree.find('.lx-day-layer-bars');
    expect(barsWrapperThree.exists()).toBe(true);

    const barsThree = barsWrapperThree.findAll('.lx-day-layer-bar');
    expect(barsThree.length).toBe(1);

    const blackBarsThree = barsThree.filter((bar) => bar.classes().includes('bar-lx-black'));
    expect(blackBarsThree.length).toBe(1);
  });

  it('specialDates dictionary resolves semantic displayTypes to colours', async () => {
    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: '2025-05-07',
        kind: 'date',
        variant: 'picker',
        specialDates: [
          { category: 'one', dates: ['2025-05-07'] },
          { category: 'two', dates: ['2025-05-07'] },
          { category: 'three', dates: ['2025-05-07'] },
        ],
        dictionary: [
          { id: 'one', name: 'Editing', displayType: 'editing' },
          { value: 'two', displayName: 'Signed', displayType: 'signed' },
          { id: 'three', name: 'Teal', displayType: 'teal-full' },
        ],
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    const day = wrapper.findAll('.lx-calendar-day').find((d) => {
      const content = d.find('.lx-calendar-day-content');
      return content.exists() && content.text().trim() === '7';
    });
    const bars = day.findAll('.lx-day-layer-bar').map((bar) => bar.classes());
    expect(bars).toEqual([
      ['lx-day-layer-bar', 'bar-lx-editing'],
      ['lx-day-layer-bar', 'bar-lx-purple'],
      ['lx-day-layer-bar', 'bar-lx-teal'],
    ]);
  });

  describe('locale', () => {
    it('ENG', () => {
      expect(LxDateTimePicker).toBeTruthy();

      wrapper = mount(LxDateTimePicker, {
        props: {
          modelValue: '2025-05-02',
          variant: 'picker',
          locale: {
            locale: 'en-EN',
          },
        },
        global: {
          stubs: ['router-link'],
          directives: {
            ClickAway: dummyClickAway,
          },
        },
      });

      const targetDay = wrapper
        .findAll('.lx-calendar-day-content')
        .find((el) => el.attributes('aria-label')?.includes('Friday, May 2, 2025'));
      expect(targetDay).toBeTruthy();
    });

    it('LV', () => {
      expect(LxDateTimePicker).toBeTruthy();

      wrapper = mount(LxDateTimePicker, {
        props: {
          modelValue: '2025-05-02',
          variant: 'picker',
          locale: {
            locale: 'lv-LV',
          },
        },
        global: {
          stubs: ['router-link'],
          directives: {
            ClickAway: dummyClickAway,
          },
        },
      });

      const targetDay = wrapper
        .findAll('.lx-calendar-day-content')
        .find((el) => el.attributes('aria-label')?.includes('Piektdiena, 2025. gada 2. maijs'));
      expect(targetDay).toBeTruthy();
    });
  });

  // Change tests
  it('modelValue change', async () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: '2002-02-18',
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });
    await wrapper.trigger('');
    expect(wrapper.find('input').element.value).toBe('18.02.2002.');
    await wrapper.setProps({ modelValue: '2002-02-19' });
    await wrapper.trigger('');
    expect(wrapper.find('input').element.value).toBe('19.02.2002.');
  });

  it('modelValue change to null', async () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: '2002-02-18',
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    await wrapper.setProps({ modelValue: null });
    expect(wrapper.find('input').element.value).toBe('');
  });

  it('modelValue change to empty string', async () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: '2002-02-18',
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    await wrapper.setProps({ modelValue: '' });
    expect(wrapper.find('input').element.value).toBe('');
  });

  it('modelValue change to undefined', async () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: '2002-02-18',
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    await wrapper.setProps({ modelValue: undefined });
    expect(wrapper.find('input').element.value).toBe('');
  });

  it('modelValue change to undefined and back to date', async () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: '2002-02-18',
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    await wrapper.setProps({ modelValue: undefined });
    expect(wrapper.find('input').element.value).toBe('');
    await wrapper.setProps({ modelValue: '2002-02-18' });
    expect(wrapper.find('input').element.value).toBe('18.02.2002.');
  });

  it('modelValue change to null and back to date', async () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: '2002-02-18',
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    await wrapper.setProps({ modelValue: null });
    expect(wrapper.find('input').element.value).toBe('');
    await wrapper.setProps({ modelValue: '2002-02-18' });
    expect(wrapper.find('input').element.value).toBe('18.02.2002.');
  });

  it('modelValue change to empty string and back to empty string', async () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: '',
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    await wrapper.trigger('');
    expect(wrapper.find('input').element.value).toBe('');
    await wrapper.setProps({ modelValue: '' });
    await wrapper.trigger('');
    expect(wrapper.find('input').element.value).toBe('');
  });

  it('kind: date, variant: picker', async () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: '2002-02-18',
        kind: 'date',
        variant: 'picker',
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    expect(wrapper.find('.lx-calendar-container').exists()).toBe(true);
    expect(wrapper.find('.lx-calendar-header').exists()).toBe(true);
    expect(wrapper.find('.lx-calendar-main').exists()).toBe(true);
    expect(wrapper.find('.lx-calendar-footer').exists()).toBe(true);
    expect(wrapper.find('.lx-calendar-weekdays').exists()).toBe(true);
    expect(wrapper.find('.lx-calendar-weeks').exists()).toBe(true);
  });

  it('date click', async () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: '2025-05-13',
        kind: 'date',
        variant: 'picker',
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    const selectedDate = wrapper.findAll('.lx-calendar-day').find((day) => {
      const content = day.find('.lx-calendar-day-content');
      return content.exists() && content.text().trim() === '13';
    });

    expect(selectedDate).toBeTruthy();
    expect(selectedDate.classes()).toContain('lx-selected-day');

    await wrapper
      .findAll('.lx-calendar-day')
      .find((day) => {
        const content = day.find('.lx-calendar-day-content');
        return content.exists() && content.text().trim() === '7';
      })
      .trigger('click');

    const oldSelected = wrapper.findAll('.lx-calendar-day').find((day) => {
      const content = day.find('.lx-calendar-day-content');
      return content.exists() && content.text().trim() === '13';
    });

    expect(oldSelected.classes()).not.toContain('lx-selected-day');

    const newSelected = wrapper.findAll('.lx-calendar-day').find((day) => {
      const content = day.find('.lx-calendar-day-content');
      return content.exists() && content.text().trim() === '7';
    });

    expect(newSelected.classes()).toContain('lx-selected-day');
  });

  it('clear click', async () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: '2025-05-13',
        kind: 'date',
        variant: 'picker',
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });
    const selectedDate = wrapper.findAll('.lx-calendar-day').find((day) => {
      const content = day.find('.lx-calendar-day-content');
      return content.exists() && content.text().trim() === '13';
    });

    expect(selectedDate).toBeTruthy();
    expect(selectedDate.classes()).toContain('lx-selected-day');

    // Find and click clear button
    const clearButtons = wrapper.findAll('.lx-button.lx-button-ghost');
    const clearButton = clearButtons.find(
      (btn) =>
        btn.attributes('data-lx-tooltip') === 'Attīrīt vērtību' &&
        btn.attributes('aria-label') === 'Attīrīt'
    );
    expect(clearButton).toBeTruthy();
    await clearButton.trigger('click');

    const stillSelected = wrapper
      .findAll('.lx-calendar-day')
      .find((day) => day.classes().includes('lx-selected-day'));
    expect(stillSelected).toBeFalsy();

    const emits = wrapper.emitted('update:modelValue');
    expect(emits).toBeTruthy();
    expect(emits[emits.length - 1][0]).toBe(null);
  });

  it('today click', async () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: '2025-04-18',
        variant: 'picker',
        kind: 'date',
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    const monthSelectButton = wrapper.find('.lx-button.lx-calendar-months-select-button');
    expect(monthSelectButton).toBeTruthy();
    expect(monthSelectButton.attributes('aria-label')).toBe('Aprīlis');

    // Find and click today button
    const todayButton = wrapper.find('.lx-button.lx-calendar-return-to-today-button');
    expect(todayButton).toBeTruthy();
    await todayButton.trigger('click');

    const currentMonthName = new Intl.DateTimeFormat('lv-LV', {
      month: 'long',
    }).format(new Date());

    const capitalizedMonthName =
      currentMonthName.charAt(0).toUpperCase() + currentMonthName.slice(1);

    expect(monthSelectButton.attributes('aria-label')).toBe(capitalizedMonthName);
  });

  describe('kind time input value normalization', () => {
    function mountTimePicker() {
      return mount(LxDateTimePicker, {
        props: {
          modelValue: null,
          kind: 'time',
          'onUpdate:modelValue': (v) => {
            wrapper.setProps({ modelValue: v });
          },
        },
        global: {
          stubs: ['router-link'],
          directives: { ClickAway: {} },
        },
      });
    }

    const normalizeCases = [
      ['5', '05:00'],
      ['17', '17:00'],
      ['830', '08:30'],
      ['1730', '17:30'],
      ['2:50', '02:50'],
      ['11.11', '11:11'],
      ['11,11', '11:11'],
    ];

    normalizeCases.forEach(([input, expected]) => {
      it(`"${input}" → "${expected}"`, async () => {
        wrapper = mountTimePicker();
        const pickerInput = wrapper.find('.lx-date-time-picker.lx-input-area');
        expect(pickerInput.exists()).toBe(true);

        await pickerInput.setValue(input);
        await pickerInput.trigger('change');

        expect(pickerInput.element.value).toBe(expected);
      });
    });
  });

  describe('kind time-full input value normalization', () => {
    function mountTimePicker() {
      return mount(LxDateTimePicker, {
        props: {
          modelValue: null,
          kind: 'time-full',
          'onUpdate:modelValue': (v) => {
            wrapper.setProps({ modelValue: v });
          },
        },
        global: {
          stubs: ['router-link'],
          directives: { ClickAway: {} },
        },
      });
    }

    const normalizeCases = [
      ['5', '05:00:00'],
      ['17', '17:00:00'],
      ['830', '08:30:00'],
      ['1730', '17:30:00'],
      ['2:50', '02:50:00'],
      ['11.11', '11:11:00'],
      ['11,11', '11:11:00'],
    ];

    normalizeCases.forEach(([input, expected]) => {
      it(`"${input}" → "${expected}"`, async () => {
        wrapper = mountTimePicker();
        const pickerInput = wrapper.find('.lx-date-time-picker.lx-input-area');
        expect(pickerInput.exists()).toBe(true);

        await pickerInput.setValue(input);
        await pickerInput.trigger('change');

        expect(pickerInput.element.value).toBe(expected);
      });
    });
  });

  describe('kind date input value normalization', () => {
    function mountTimePicker() {
      return mount(LxDateTimePicker, {
        props: {
          modelValue: null,
          kind: 'date',
          'onUpdate:modelValue': (v) => {
            wrapper.setProps({ modelValue: v });
          },
        },
        global: {
          stubs: ['router-link'],
          directives: { ClickAway: {} },
        },
      });
    }

    const normalizeCases = [
      ['24112025', '24.11.2025.'],
      ['241125', '24.11.2025.'],
      ['1.1.25 ', '01.01.2025.'],
      ['1.1.5', '01.01.2005.'],
      ['1.1.55', '01.01.2055.'],
      ['1/1/25', '01.01.2025.'],
      ['01-01-25', '01.01.2025.'],
    ];

    normalizeCases.forEach(([input, expected]) => {
      it(`"${input}" → "${expected}"`, async () => {
        wrapper = mountTimePicker();
        const pickerInput = wrapper.find('.lx-date-time-picker.lx-input-area');
        expect(pickerInput.exists()).toBe(true);

        await pickerInput.setValue(input);
        await pickerInput.trigger('change');

        expect(pickerInput.element.value).toBe(expected);
      });
    });
  });

  describe('kind date-time input value normalization', () => {
    function mountTimePicker() {
      return mount(LxDateTimePicker, {
        props: {
          modelValue: null,
          kind: 'date-time',
          'onUpdate:modelValue': (v) => {
            wrapper.setProps({ modelValue: v });
          },
        },
        global: {
          stubs: ['router-link'],
          directives: { ClickAway: {} },
        },
      });
    }

    const normalizeCases = [
      ['24112025 5', '24.11.2025. 05:00'],
      ['241125 17', '24.11.2025. 17:00'],
      ['1.1.25 830', '01.01.2025. 08:30'],
      ['1.1.5 1730', '01.01.2005. 17:30'],
      ['1.1.55 2:50', '01.01.2055. 02:50'],
      ['1/1/25 11.11', '01.01.2025. 11:11'],
      ['01-01-25 11,11', '01.01.2025. 11:11'],
    ];

    normalizeCases.forEach(([input, expected]) => {
      it(`"${input}" → "${expected}"`, async () => {
        wrapper = mountTimePicker();
        const pickerInput = wrapper.find('.lx-date-time-picker.lx-input-area');
        expect(pickerInput.exists()).toBe(true);

        await pickerInput.setValue(input);
        await pickerInput.trigger('change');

        expect(pickerInput.element.value).toBe(expected);
      });
    });
  });

  describe('kind date-time-full input value normalization', () => {
    function mountTimePicker() {
      return mount(LxDateTimePicker, {
        props: {
          modelValue: null,
          kind: 'date-time-full',
          'onUpdate:modelValue': (v) => {
            wrapper.setProps({ modelValue: v });
          },
        },
        global: {
          stubs: ['router-link'],
          directives: { ClickAway: {} },
        },
      });
    }

    const normalizeCases = [
      ['24112025 5', '24.11.2025. 05:00:00'],
      ['241125 17', '24.11.2025. 17:00:00'],
      ['1.1.25 83025', '01.01.2025. 08:30:25'],
      ['1.1.5 173015', '01.01.2005. 17:30:15'],
      ['1.1.55 2:50:5', '01.01.2055. 02:50:05'],
      ['1/1/25 11.11.11', '01.01.2025. 11:11:11'],
      ['01-01-25 11,11,11', '01.01.2025. 11:11:11'],
    ];

    normalizeCases.forEach(([input, expected]) => {
      it(`"${input}" → "${expected}"`, async () => {
        wrapper = mountTimePicker();
        const pickerInput = wrapper.find('.lx-date-time-picker.lx-input-area');
        expect(pickerInput.exists()).toBe(true);

        await pickerInput.setValue(input);
        await pickerInput.trigger('change');

        expect(pickerInput.element.value).toBe(expected);
      });
    });
  });

  describe('kind date input value normalization in curr or pre century when max-date', () => {
    function mountTimePicker() {
      return mount(LxDateTimePicker, {
        props: {
          modelValue: null,
          kind: 'date',
          maxDate: new Date('2030-12-12'),
          'onUpdate:modelValue': (v) => {
            wrapper.setProps({ modelValue: v });
          },
        },
        global: {
          stubs: ['router-link'],
          directives: { ClickAway: {} },
        },
      });
    }

    const normalizeCases = [
      ['241125', '24.11.2025.'],
      ['241130', '24.11.2030.'],
      ['241131', '24.11.1931.'],
    ];

    normalizeCases.forEach(([input, expected]) => {
      it(`"${input}" → "${expected}"`, async () => {
        wrapper = mountTimePicker();
        const pickerInput = wrapper.find('.lx-date-time-picker.lx-input-area');
        expect(pickerInput.exists()).toBe(true);

        await pickerInput.setValue(input);
        await pickerInput.trigger('change');

        expect(pickerInput.element.value).toBe(expected);
      });
    });
  });

  describe('kind date-time input value normalization in curr or pre century when max-date', () => {
    function mountTimePicker() {
      return mount(LxDateTimePicker, {
        props: {
          modelValue: null,
          kind: 'date-time',
          maxDate: new Date('2030-12-12'),
          'onUpdate:modelValue': (v) => {
            wrapper.setProps({ modelValue: v });
          },
        },
        global: {
          stubs: ['router-link'],
          directives: { ClickAway: {} },
        },
      });
    }

    const normalizeCases = [
      ['241125 5', '24.11.2025. 05:00'],
      ['241130 17', '24.11.2030. 17:00'],
      ['241131 830', '24.11.1931. 08:30'],
    ];

    normalizeCases.forEach(([input, expected]) => {
      it(`"${input}" → "${expected}"`, async () => {
        wrapper = mountTimePicker();
        const pickerInput = wrapper.find('.lx-date-time-picker.lx-input-area');
        expect(pickerInput.exists()).toBe(true);

        await pickerInput.setValue(input);
        await pickerInput.trigger('change');

        expect(pickerInput.element.value).toBe(expected);
      });
    });
  });

  describe('kind date-time-full input value normalization in curr or pre century when max-date', () => {
    function mountTimePicker() {
      return mount(LxDateTimePicker, {
        props: {
          modelValue: null,
          kind: 'date-time-full',
          maxDate: new Date('2030-12-12'),
          'onUpdate:modelValue': (v) => {
            wrapper.setProps({ modelValue: v });
          },
        },
        global: {
          stubs: ['router-link'],
          directives: { ClickAway: {} },
        },
      });
    }

    const normalizeCases = [
      ['241125 5', '24.11.2025. 05:00:00'],
      ['241130 17', '24.11.2030. 17:00:00'],
      ['241131 83050', '24.11.1931. 08:30:50'],
    ];

    normalizeCases.forEach(([input, expected]) => {
      it(`"${input}" → "${expected}"`, async () => {
        wrapper = mountTimePicker();
        const pickerInput = wrapper.find('.lx-date-time-picker.lx-input-area');
        expect(pickerInput.exists()).toBe(true);

        await pickerInput.setValue(input);
        await pickerInput.trigger('change');

        expect(pickerInput.element.value).toBe(expected);
      });
    });
  });

  describe('kind date-time pre unix and historical date handling', () => {
    function mountTimePicker() {
      return mount(LxDateTimePicker, {
        props: {
          modelValue: null,
          kind: 'date-time',
          'onUpdate:modelValue': (v) => {
            wrapper.setProps({ modelValue: v });
          },
        },
        global: {
          stubs: ['router-link'],
          directives: { ClickAway: {} },
        },
      });
    }

    const normalizeCases = [
      ['01011965 5', '01.01.1965. 05:00'],
      ['02051935 17', '02.05.1935. 17:00'],
      ['15051920 830', '15.05.1920. 08:30'],
      ['07091820 0000', '07.09.1820. 00:00'],
      ['23111215 00', '23.11.1215. 00:00'],
    ];

    normalizeCases.forEach(([input, expected]) => {
      it(`"${input}" → "${expected}"`, async () => {
        wrapper = mountTimePicker();
        const pickerInput = wrapper.find('.lx-date-time-picker.lx-input-area');
        expect(pickerInput.exists()).toBe(true);

        await pickerInput.setValue(input);
        await pickerInput.trigger('change');

        expect(pickerInput.element.value).toBe(expected);
      });
    });
  });

  it('kind date-time readOnly date formatting', async () => {
    expect(LxDateTimePicker).toBeTruthy();

    wrapper = mount(LxDateTimePicker, {
      props: {
        modelValue: '2025-04-18',
        variant: 'picker',
        kind: 'date',
      },
      global: {
        stubs: ['router-link'],
        directives: {
          ClickAway: dummyClickAway,
        },
      },
    });

    const monthSelectButton = wrapper.find('.lx-button.lx-calendar-months-select-button');
    expect(monthSelectButton).toBeTruthy();
    expect(monthSelectButton.attributes('aria-label')).toBe('Aprīlis');
  });

  describe('kind', () => {
    describe.each([
      ['date', '2026-02-05', '05.02.2026.'],
      ['time', '13:50', '13:50'],
      ['time-full', '13:50:15', '13:50:15'],
      ['date-time', '2026-02-05T13:50:15', '05.02.2026. 13:50'],
      ['date-time-full', '2026-02-05T13:50:15', '05.02.2026. 13:50:15'],
      ['month', '2', 'Februāris'],
      ['year', '2026', '2026'],
      ['month-year', '2026-02', getMonthYearString('lv-LV', 1, 2026)],
      ['quarters', '2026-Q1', '2026-Q1'],
    ])('%s', (kind, modelValue, readOnlyDate) => {
      test(`kind ${kind} readOnly date formatting`, async () => {
        expect(LxDateTimePicker).toBeTruthy();

        wrapper = mount(LxDateTimePicker, {
          props: {
            modelValue,
            variant: 'default',
            kind,
            readOnly: true,
          },
          global: {
            stubs: ['router-link'],
            directives: {
              ClickAway: dummyClickAway,
            },
          },
        });

        const pickerInput = wrapper.find('.date-time-readonly');
        expect(pickerInput.exists()).toBe(true);
        expect(pickerInput.text()).toBe(readOnlyDate);
      });
    });
  });

  // LxDayMonthPicker is the composite UI behind kind="day-month"; these unit
  // tests drive it directly (value pickers stubbed) to cover the emit/reconcile
  // logic that can't easily be exercised through the parent.
  describe('LxDayMonthPicker', () => {
    const ValuePickerStub = {
      name: 'LxValuePicker',
      props: ['modelValue', 'items', 'placeholder'],
      emits: ['update:modelValue'],
      template: '<div class="vp-stub"></div>',
    };

    function mountPicker(props = {}) {
      return mount(LxDayMonthPicker, {
        props,
        global: { stubs: { LxValuePicker: ValuePickerStub } },
      });
    }

    // pickers[0] = day, pickers[1] = month (template order)
    function pickers() {
      return wrapper.findAllComponents(ValuePickerStub);
    }
    async function emitDay(value) {
      pickers()[0].vm.$emit('update:modelValue', value);
      await nextTick();
    }
    async function emitMonth(value) {
      pickers()[1].vm.$emit('update:modelValue', value);
      await nextTick();
    }
    function lastEmitted() {
      const events = wrapper.emitted('update:modelValue');
      return events ? events[events.length - 1][0] : undefined;
    }

    test('emits MM-dd only once both month and day are chosen', async () => {
      wrapper = mountPicker({ modelValue: null });

      await emitMonth('06');
      // still incomplete: no value is emitted (and no redundant null emit)
      expect(wrapper.emitted('update:modelValue')).toBeFalsy();

      await emitDay('15');
      expect(lastEmitted()).toBe('06-15');
    });

    test('splits an incoming MM-dd value into the two sub-pickers', () => {
      wrapper = mountPicker({ modelValue: '02-15' });
      expect(pickers()[0].props('modelValue')).toBe('15');
      expect(pickers()[1].props('modelValue')).toBe('02');
    });

    test('rejects an impossible incoming value (02-31) — clears both and emits null', () => {
      wrapper = mountPicker({ modelValue: '02-31' });
      expect(lastEmitted()).toBe(null);
      expect(pickers()[0].props('modelValue')).toBe(null);
      expect(pickers()[1].props('modelValue')).toBe(null);
    });

    test('rejects a partial/malformed incoming value — clears both and emits null', () => {
      wrapper = mountPicker({ modelValue: '06' });
      expect(lastEmitted()).toBe(null);
      expect(pickers()[0].props('modelValue')).toBe(null);
      expect(pickers()[1].props('modelValue')).toBe(null);
    });

    test('rejects an invalid value and emits null even right after a prior null emit', async () => {
      wrapper = mountPicker({ modelValue: '06-15' });
      await emitDay(null); // internally emits null (our last emitted value is now null)
      const countBefore = wrapper.emitted('update:modelValue').length;

      await wrapper.setProps({ modelValue: '02-31' }); // impossible date pushed via code
      const events = wrapper.emitted('update:modelValue');
      expect(events.length).toBeGreaterThan(countBefore); // a fresh null emit happened
      expect(events[events.length - 1][0]).toBe(null);
      expect(pickers()[0].props('modelValue')).toBe(null);
      expect(pickers()[1].props('modelValue')).toBe(null);
    });

    test('clearing the value via code (null) clears both sub-selections', async () => {
      wrapper = mountPicker({ modelValue: '06-15' });
      expect(pickers()[0].props('modelValue')).toBe('15');
      expect(pickers()[1].props('modelValue')).toBe('06');

      await wrapper.setProps({ modelValue: null });
      expect(pickers()[0].props('modelValue')).toBe(null);
      expect(pickers()[1].props('modelValue')).toBe(null);
    });

    test('day options always show the full 1..31 range (even for February)', () => {
      wrapper = mountPicker({ modelValue: '02-01' });
      expect(pickers()[0].props('items')).toHaveLength(31);
    });

    test('clamps the day to the month max when clearIfNotExact is false', async () => {
      wrapper = mountPicker({ modelValue: '01-31', clearIfNotExact: false });
      await emitMonth('04'); // April has 30 days
      await nextTick();
      expect(lastEmitted()).toBe('04-30');
    });

    test('clears the day on an impossible date when clearIfNotExact is true', async () => {
      wrapper = mountPicker({ modelValue: '01-31', clearIfNotExact: true });
      await emitMonth('04');
      await nextTick();
      expect(lastEmitted()).toBe(null);
    });

    test('keeps the day when it fits the newly selected month', async () => {
      wrapper = mountPicker({ modelValue: '01-15' });
      await emitMonth('04');
      await nextTick();
      expect(lastEmitted()).toBe('04-15');
    });

    test('month picked last: an incompatible day clamps to the month max (clearIfNotExact false)', async () => {
      wrapper = mountPicker({ modelValue: null });
      await emitDay('31');
      await emitMonth('02'); // February picked last → day clamps
      expect(lastEmitted()).toBe('02-29');
    });

    test('month picked last: an incompatible day is cleared (clearIfNotExact true)', async () => {
      wrapper = mountPicker({ modelValue: null, clearIfNotExact: true });
      await emitDay('31');
      await emitMonth('02');
      expect(pickers()[0].props('modelValue')).toBe(null); // day cleared
      expect(pickers()[1].props('modelValue')).toBe('02'); // month kept
    });

    test('day picked last: an incompatible day shifts the month to the closest fit, ties preferring the previous month (28.Feb → 31 → January)', async () => {
      wrapper = mountPicker({ modelValue: '02-28' });
      await emitDay('31'); // day picked last → month adapts
      expect(lastEmitted()).toBe('01-31');
    });

    test('day picked last: clears the month when clearIfNotExact is true', async () => {
      wrapper = mountPicker({ modelValue: '02-28', clearIfNotExact: true });
      await emitDay('31');
      expect(pickers()[0].props('modelValue')).toBe('31'); // day kept
      expect(pickers()[1].props('modelValue')).toBe(null); // month cleared
    });

    function liveRegionText() {
      return wrapper.find('[role="status"]').text();
    }
    // Extra ms waited on top of the announce delay, so the component's (imprecise)
    // setTimeout has definitely fired before we assert — avoids a timing race.
    const ANNOUNCE_TIMER_BUFFER = 50;
    // announce() clears then re-sets after ARIA_LIVE_ANNOUNCEMENT_CONSTANTS.DELAY, so wait it out.
    const flushAnnounce = () =>
      new Promise((resolve) => {
        setTimeout(resolve, ARIA_LIVE_ANNOUNCEMENT_CONSTANTS.DELAY + ANNOUNCE_TIMER_BUFFER);
      });

    test('announces the day adjustment when a month change clamps the day', async () => {
      wrapper = mountPicker({ modelValue: '01-31' });
      await emitMonth('02'); // February → day clamps to 29
      await flushAnnounce();
      expect(liveRegionText()).toContain('29');
    });

    test('announces the month change when a day change shifts the month', async () => {
      wrapper = mountPicker({ modelValue: '02-28' });
      await emitDay('31'); // shifts month to January
      await flushAnnounce();
      expect(liveRegionText()).toContain('Janvāris');
    });

    test('announces day cleared when clearIfNotExact clears the day on a month change', async () => {
      wrapper = mountPicker({ modelValue: '01-31', clearIfNotExact: true });
      await emitMonth('02');
      await flushAnnounce();
      expect(liveRegionText()).toContain('attīrīta');
    });

    test('announces month cleared when clearIfNotExact clears the month on a day change', async () => {
      wrapper = mountPicker({ modelValue: '02-28', clearIfNotExact: true });
      await emitDay('31');
      await flushAnnounce();
      expect(liveRegionText()).toContain('attīrīts');
    });

    test('deselecting one field keeps the other (no cross-clear)', async () => {
      wrapper = mountPicker({ modelValue: '06-15' });

      // Deselect the month; the parent round-trips the now-null model back.
      await emitMonth(null);
      await wrapper.setProps({ modelValue: lastEmitted() });
      expect(pickers()[1].props('modelValue')).toBe(null); // month cleared
      expect(pickers()[0].props('modelValue')).toBe('15'); // day preserved

      // Re-select the month, then deselect the day.
      await emitMonth('06');
      await wrapper.setProps({ modelValue: lastEmitted() });
      await emitDay(null);
      await wrapper.setProps({ modelValue: lastEmitted() });
      expect(pickers()[0].props('modelValue')).toBe(null); // day cleared
      expect(pickers()[1].props('modelValue')).toBe('06'); // month preserved
    });
  });
});

// Regression: month-year must only allow months inside [minDate, maxDate].
// Bug was a probe date built with currentDate.getDate(): when currentDate landed on
// day 31 (e.g. maxDate = May 31), `new Date(year, 3 /*Apr*/, 31)` overflowed into May,
// so April was wrongly reported selectable. Covers past/present/future because
// moveCalendar picks currentDate differently in each (max / today / min).
describe('LxDateTimePicker month-year min/max selectability', () => {
  // Fixed "now" = 31 May 2026 so the present window's currentDate lands on day 31,
  // reproducing the same overflow the past window hits via maxDate.
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 4, 31, 12, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // Build dates from local components so getMonth()/getDate() are timezone-independent.
  function mayWindow(year) {
    return { minDate: new Date(year, 4, 1), maxDate: new Date(year, 4, 31) };
  }

  function mountMonthYear({ minDate, maxDate }) {
    return mount(LxDateTimePicker, {
      props: { kind: 'month-year', variant: 'default', minDate, maxDate },
      global: {
        stubs: ['router-link'],
        directives: { ClickAway: dummyClickAway },
      },
    });
  }

  // Opens the calendar and returns the 12 month cells in Jan..Dec order.
  async function openMonthCells(wrp) {
    await wrp.find('.lx-date-time-picker.lx-input-area').trigger('keyup', { key: 'ArrowDown' });
    await nextTick();
    const container = document.body.querySelector('.lx-calendar-container');
    expect(container).toBeTruthy();
    return [...container.querySelectorAll('.lx-calendar-month')];
  }

  // Jan-first grid: April = index 3, May = index 4.
  async function assertOnlyMaySelectable(wrp) {
    const cells = await openMonthCells(wrp);
    expect(cells).toHaveLength(12);

    const disabled = cells.map((c) => c.classList.contains('lx-disabled-month'));
    expect(disabled[4]).toBe(false); // May: in range, selectable
    expect(disabled[3]).toBe(true); // April: out of range, must NOT be selectable
    // Exactly one selectable month in the whole grid.
    expect(disabled.filter((d) => !d)).toHaveLength(1);
  }

  test('past window (min/max both before today) allows only May', async () => {
    wrapper = mountMonthYear(mayWindow(2025));
    await assertOnlyMaySelectable(wrapper);
  });

  test('present window (today inside min/max) allows only May', async () => {
    wrapper = mountMonthYear(mayWindow(2026));
    await assertOnlyMaySelectable(wrapper);
  });

  test('future window (min/max both after today) allows only May', async () => {
    wrapper = mountMonthYear(mayWindow(2027));
    await assertOnlyMaySelectable(wrapper);
  });
});

describe('LxDateTimePicker required', () => {
  test('required hands aria-required to the date input', () => {
    wrapper = mount(LxDateTimePicker, { props: { required: true } });
    expect(wrapper.find('.lx-date-time-picker').attributes('aria-required')).toBe('true');
  });

  test('aria-required is omitted by default', () => {
    wrapper = mount(LxDateTimePicker);
    expect(wrapper.find('.lx-date-time-picker').attributes('aria-required')).toBeUndefined();
  });

  test('composite kind hands required to both value pickers', () => {
    wrapper = mount(LxDayMonthPicker, {
      props: { required: true },
      global: { stubs: { LxValuePicker: true } },
    });
    const pickers = wrapper.findAllComponents({ name: 'LxValuePicker' });
    expect(pickers.length).toBe(2);
    expect(pickers.every((picker) => picker.props('required') === true)).toBe(true);
  });
});

describe('LxDateTimePicker outOfRange', () => {
  const mountPicker = (props) =>
    mount(LxDateTimePicker, {
      props: { kind: 'date', ...props },
      global: {
        stubs: ['router-link'],
        directives: { ClickAway: dummyClickAway },
      },
    });

  const typeDate = async (wrp, value) => {
    const input = wrp.find('.lx-date-time-picker');
    input.element.value = value;
    await input.trigger('change');
    await nextTick();
  };

  test('emits OUT_OF_RANGE_MIN for a date before minDate', async () => {
    wrapper = mountPicker({ minDate: new Date(2026, 0, 1) });
    await typeDate(wrapper, '01.01.2020.');
    expect(wrapper.emitted('outOfRange')).toEqual([[DATE_VALIDATION_RESULT.OUT_OF_RANGE_MIN]]);
  });

  test('emits OUT_OF_RANGE_MAX for a date after maxDate', async () => {
    wrapper = mountPicker({ maxDate: new Date(2026, 0, 1) });
    await typeDate(wrapper, '01.01.2030.');
    expect(wrapper.emitted('outOfRange')).toEqual([[DATE_VALIDATION_RESULT.OUT_OF_RANGE_MAX]]);
  });

  test('stays silent for a date inside the range', async () => {
    wrapper = mountPicker({ minDate: new Date(2026, 0, 1), maxDate: new Date(2026, 11, 31) });
    await typeDate(wrapper, '15.06.2026.');
    expect(wrapper.emitted('outOfRange')).toBeUndefined();
  });

  test('stays silent for an unparsable value', async () => {
    wrapper = mountPicker({ minDate: new Date(2026, 0, 1) });
    await typeDate(wrapper, 'not-a-date');
    expect(wrapper.emitted('outOfRange')).toBeUndefined();
  });
});

test.each(['date', 'time', 'date-time', 'month', 'year', 'month-year', 'quarters'])(
  'LxDateTimePicker kind %s calendar panel does not reuse the input id',
  async (kind) => {
    wrapper = mount(LxDateTimePicker, {
      props: { id: 'dtp', kind },
      global: { stubs: ['router-link'], directives: { ClickAway: dummyClickAway } },
      attachTo: document.body,
    });
    await wrapper.find('.lx-date-time-picker.lx-input-area').trigger('keyup', { key: 'ArrowDown' });

    expect(document.querySelector('.lx-calendar-container')).toBeTruthy();
    expect(document.querySelectorAll('#dtp')).toHaveLength(1);
  }
);
