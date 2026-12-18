// Arc's ⌘S and ⌘Z (Ctrl elsewhere), handled in the page because extension shortcuts can't:
// - ⌘S shows / hides the sidebar. Chrome's Save Page always beats an extension shortcut on
//   ⌘S, but a page can claim the key first.
// - ⌘Z outside a text field reopens the last closed tab. A global ⌘Z shortcut would break
//   undo in every text field.
// Runs as a content script on pages and as a plain script in the sidebar.
// ponytail: content scripts can't run on chrome:// pages or the new-tab page; there the
// extension shortcut (⌥S by default) and Chrome's ⌘⇧T still work.
(() => {
    const isMac = /mac/i.test(navigator.userAgentData?.platform ?? navigator.platform);

    function isTextEditing(event) {
        if (document.designMode === 'on') return true;
        const target = event.composedPath()[0]; // sees inside shadow DOM
        return target instanceof Element &&
            (target.isContentEditable || Boolean(target.closest('input, textarea, select, [contenteditable]')));
    }

    // Bubble phase on window runs after the page's own handlers, so a page that uses the key
    // itself and calls preventDefault keeps it (⌘S saving in vscode.dev, undo in canvas editors).
    // ponytail: a page that handles ⌘Z without preventDefault will also reopen a tab.
    window.addEventListener('keydown', event => {
        // isTrusted: only real key presses. A page can dispatch fake keydown events that
        // content scripts also see, and must not be able to reopen tabs or toggle the panel.
        if (!event.isTrusted || event.defaultPrevented || event.repeat || event.shiftKey || event.altKey) return;
        if (isMac ? !event.metaKey || event.ctrlKey : !event.ctrlKey || event.metaKey) return;
        const key = event.key.toLowerCase();
        let action;
        if (key === 's') action = 'toggleSidebar'; // works while typing, as in Arc
        else if (key === 'z' && !isTextEditing(event)) action = 'reopenClosedTab';
        if (!action || !chrome.runtime?.id) return; // no id: extension was reloaded
        event.preventDefault();
        chrome.runtime.sendMessage({ action }).catch(() => {});
    });
})();
