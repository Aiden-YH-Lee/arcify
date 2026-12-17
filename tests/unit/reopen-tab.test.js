import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../../reopen-tab.js', import.meta.url), 'utf8');

function setup() {
    class Element {
        constructor({ editable = false, inField = false } = {}) {
            this.isContentEditable = editable;
            this.inField = inField;
        }
        closest() { return this.inField ? this : null; }
    }
    let onKeydown;
    const sent = [];
    const scope = {
        Element,
        navigator: { platform: 'MacIntel' },
        document: { designMode: 'off' },
        window: { addEventListener: (_type, fn) => { onKeydown = fn; } },
        chrome: { runtime: { id: 'x', sendMessage: message => { sent.push(message); return Promise.resolve(); } } }
    };
    new Function(...Object.keys(scope), source)(...Object.values(scope));
    const press = (keys, target = new Element()) => {
        const event = { key: 'z', metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, repeat: false,
            defaultPrevented: false, composedPath: () => [target], preventDefault() { this.defaultPrevented = true; }, ...keys };
        onKeydown(event);
        return event;
    };
    return { press, sent, Element };
}

test('⌘Z outside a text field reopens a tab; text fields and page-handled undo are left alone', () => {
    const { press, sent, Element } = setup();
    assert.equal(press({ metaKey: true }).defaultPrevented, true);
    assert.deepEqual(sent, [{ action: 'reopenClosedTab' }]);

    press({ metaKey: true }, new Element({ inField: true }));       // <input>/<textarea>
    press({ metaKey: true }, new Element({ editable: true }));      // contenteditable
    press({ metaKey: true, shiftKey: true });                       // ⌘⇧Z is redo
    press({ ctrlKey: true });                                       // Ctrl+Z is not the Mac shortcut
    press({ metaKey: true, defaultPrevented: true });               // page handled its own undo
    press({ metaKey: true, key: 'a' });
    assert.equal(sent.length, 1);
});
