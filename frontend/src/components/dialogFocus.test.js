import test from 'node:test';
import assert from 'node:assert/strict';
import { containDialogFocus } from './dialogFocus.js';

test('Modal Tab wraps both edges, skips disabled/hidden controls and preserves normal keys', () => {
  let focused, prevented = 0;
  const control = (name, disabled = false, visible = true) => ({
    tabIndex: 0, matches: () => disabled, getClientRects: () => visible ? [{}] : [], focus: () => { focused = name; },
  });
  const first = control('first'), last = control('last');
  const dialog = {
    ownerDocument: { activeElement: last },
    querySelectorAll: () => [control('disabled', true), first, control('hidden', false, false), last],
    contains: element => [first, last].includes(element), focus: () => { focused = 'dialog'; },
  };
  const press = (key = 'Tab', shiftKey = false) => containDialogFocus({ key, shiftKey, currentTarget: dialog, preventDefault() { prevented++; } });
  press(); assert.equal(focused, 'first'); assert.equal(prevented, 1);
  dialog.ownerDocument.activeElement = first;
  press('Tab', true); assert.equal(focused, 'last'); assert.equal(prevented, 2);
  press(); assert.equal(prevented, 2); // Normal forward movement stays native.
  press('Escape'); assert.equal(prevented, 2); // Busy/Escape policy belongs to caller.
  dialog.ownerDocument.activeElement = {};
  press(); assert.equal(focused, 'first'); assert.equal(prevented, 3);
  dialog.querySelectorAll = () => [];
  press(); assert.equal(focused, 'dialog'); assert.equal(prevented, 4);
});
