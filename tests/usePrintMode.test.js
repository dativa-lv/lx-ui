import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

describe('usePrintMode', () => {
  let originalMatchMedia;
  let printMode;

  beforeEach(async () => {
    originalMatchMedia = window.matchMedia;
    window.matchMedia = (query) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    });
    document.documentElement.style.setProperty('--lx-print-styles', '1');
    vi.resetModules();
    const { default: usePrintMode } = await import('@/hooks/usePrintMode');
    printMode = usePrintMode();
  });

  afterEach(() => {
    window.dispatchEvent(new Event('pointerdown'));
    window.matchMedia = originalMatchMedia;
    document.documentElement.style.removeProperty('--lx-print-styles');
  });

  test('turns on before print', () => {
    window.dispatchEvent(new Event('beforeprint'));

    expect(printMode.value).toBe(true);
  });

  test('stays on after print until the page is used again', () => {
    window.dispatchEvent(new Event('beforeprint'));
    window.dispatchEvent(new Event('afterprint'));

    expect(printMode.value).toBe(true);

    window.dispatchEvent(new Event('keydown'));

    expect(printMode.value).toBe(false);
  });

  test('a new print keeps it on even after the page is used', () => {
    window.dispatchEvent(new Event('beforeprint'));
    window.dispatchEvent(new Event('afterprint'));
    window.dispatchEvent(new Event('beforeprint'));
    window.dispatchEvent(new Event('pointerdown'));

    expect(printMode.value).toBe(true);
  });

  test('stays off when the print styles are not loaded', () => {
    document.documentElement.style.removeProperty('--lx-print-styles');
    window.dispatchEvent(new Event('beforeprint'));

    expect(printMode.value).toBe(false);
  });
});
