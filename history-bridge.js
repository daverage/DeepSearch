// Isolated-world bridge: relays custom DOM events from the injected MAIN-world
// script to the background service worker (which has chrome.storage access).
document.addEventListener('__deepSearch_saveHistory', e => {
  chrome.runtime.sendMessage({ type: 'saveHistory', tab: e.detail.tab, terms: e.detail.terms });
});
