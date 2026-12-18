import test from 'node:test';
import assert from 'node:assert/strict';
import { Utils } from '../../utils.js';

const item = (left, right, top = 100) => ({ left, right, top });

test('a submenu stays inside a narrow sidebar', () => {
    // Room on the right: open there.
    assert.deepEqual(Utils.placeSubmenu(item(10, 160), 150, 100, 400, 800), { left: 160, top: 95 });
    // No room on the right, room on the left: open on the left.
    assert.deepEqual(Utils.placeSubmenu(item(200, 350), 150, 100, 400, 800), { left: 50, top: 95 });
    // No room on either side (the reported bug): overlap the menu, fully on screen.
    assert.deepEqual(Utils.placeSubmenu(item(100, 250), 180, 100, 320, 800), { left: 136, top: 95 });
    // Near the bottom: shift up to fit.
    assert.deepEqual(Utils.placeSubmenu(item(10, 160, 750), 150, 100, 400, 800), { left: 160, top: 696 });
});
