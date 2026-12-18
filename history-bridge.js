// Isolated-world bridge: relays custom DOM events from the injected MAIN-world
// script to the background service worker (which has chrome.storage access).
document.addEventListener('__deepSearch_saveHistory', e => {
  const sendMessage = globalThis.chrome?.runtime?.sendMessage;
  if (!sendMessage || !e.detail) return;

  try {
    sendMessage.call(chrome.runtime, {
      type: 'saveHistory',
      tab: e.detail.tab,
      terms: e.detail.terms
    });
  } catch (error) {
    // Extension context may be invalidated after reload/update; ignore this save.
  }
});
