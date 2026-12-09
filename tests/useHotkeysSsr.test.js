import { test, expect, vi } from 'vitest';
import useHotkeys from '@/hooks/useHotkeys';

vi.mock('@vueuse/core', async (original) => ({ ...(await original()), isClient: false }));

test('hotkeys register nothing outside the browser', () => {
  const add = vi.spyOn(globalThis, 'addEventListener');
  const hotkeys = useHotkeys();
  hotkeys.register(['save', { name: 'ssr-custom', keys: ['mod', 'j'] }]);
  hotkeys.on('save', () => {});
  expect(add).not.toHaveBeenCalled();
  expect(useHotkeys().available.value).toEqual([]);
  add.mockRestore();
});
