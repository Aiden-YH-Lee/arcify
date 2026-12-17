// ⌘Z (Ctrl+Z elsewhere) outside a text field reopens the last closed tab, as in Arc.
// Runs as a content script on pages and as a plain script in the sidebar.
// Extension shortcuts can't do this: a global ⌘Z would break undo in every text field.
(() => {
    const isMac = /mac/i.test(navigator.userAgentData?.platform ?? navigator.platform);

    function isTextEditing(event) {
        if (document.designMode === 'on') return true;
        const target = event.composedPath()[0]; // sees inside shadow DOM
        return target instanceof Element &&
            (target.isContentEditable || Boolean(target.closest('input, textarea, select, [contenteditable]')));
    }

    // Bubble phase on window runs after the page's own handlers, so apps with their own
    // undo (canvas editors etc.) that call preventDefault keep ⌘Z.
    // ponytail: an app that handles ⌘Z without preventDefault will also reopen a tab.
    window.addEventListener('keydown', event => {
        if (event.defaultPrevented || event.repeat || event.key.toLowerCase() !== 'z') return;
        if (event.shiftKey || event.altKey || (isMac ? !event.metaKey || event.ctrlKey : !event.ctrlKey || event.metaKey)) return;
        if (isTextEditing(event) || !chrome.runtime?.id) return; // no id: extension was reloaded
        event.preventDefault();
        chrome.runtime.sendMessage({ action: 'reopenClosedTab' }).catch(() => {});
    });
})();
