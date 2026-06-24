// Service worker — handles persistent storage for search history
chrome.runtime.onMessage.addListener(msg => {
  if (msg.type === 'saveHistory') {
    chrome.storage.local.get('deepSearch_history').then(data => {
      const history = data.deepSearch_history || {};
      history[msg.tab] = msg.terms;
      chrome.storage.local.set({ deepSearch_history: history });
    });
  }
});
