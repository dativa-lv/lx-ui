import { nextTick } from 'vue';
import { describe, test, expect, afterEach, beforeEach } from 'vitest';
import { mount, RouterLinkStub } from '@vue/test-utils';
import LxModal from '@/components/Modal.vue';

let wrapper;

beforeEach(() => {
  const el = document.createElement('div');
  el.id = 'modals';
  document.body.appendChild(el);
});

afterEach(() => {
  if (wrapper) {
    wrapper.unmount();
  }
  document.body.innerHTML = '';
});

describe('LxModal nested actions', () => {
  test('places children of a nested group where the group would be', async () => {
    wrapper = mount(LxModal, {
      props: {
        id: 'modal',
        label: 'Test',
        actionDefinitions: [
          { id: 'confirmSave', name: 'Save and confirm', groupId: 'confirm' },
          { id: 'cancel', name: 'Cancel', kind: 'secondary' },
        ],
        actionGroupDefinitions: [
          {
            id: 'confirm',
            name: 'Confirm',
            kind: 'primary',
            nested: true,
            disabled: true,
          },
        ],
      },
      global: { stubs: { RouterLink: RouterLinkStub } },
    });

    wrapper.vm.open();
    await nextTick();

    const ids = [...document.body.querySelectorAll('#modals button[id^="modal-action-"]')].map(
      (b) => b.id
    );
    expect(ids).toEqual(['modal-action-confirmSave', 'modal-action-cancel']);
    expect(document.getElementById('modal-action-confirmSave').disabled).toBe(true);
  });
});
