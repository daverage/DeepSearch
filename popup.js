// Popup script for Deep Search Chrome Extension

document.addEventListener('DOMContentLoaded', async function () {
  try {
    // Get the active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab) {
      console.error('No active tab found');
      return;
    }

    // Check if we can inject scripts into this tab
    if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://') || tab.url.startsWith('edge://') || tab.url.startsWith('about:')) {
      console.error('Cannot run on browser internal pages');
      return;
    }

    // Get URLs for icons that will be needed in the injected script
    const iconUrls = {
      shrink: chrome.runtime.getURL('icons/shrink.png'),
      grow: chrome.runtime.getURL('icons/grow.png'),
      large: chrome.runtime.getURL('icons/large.png'),
      small: chrome.runtime.getURL('icons/small.png'),
      close: chrome.runtime.getURL('icons/cross.png')
    };

    // Inject and execute the search tool in the main world to access page context
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: launchSearchTool,
      args: [iconUrls],
      world: 'MAIN'
    });

    // Close popup immediately after launching
    window.close();

  } catch (error) {
    console.error('Error launching search tool:', error);
  }
});

// Function to be injected into the page
function launchSearchTool(iconUrls) {
  // Check if the search tool is already running
  if (document.getElementById('unifiedSearchHost')) {
    // If it exists, just focus on it or bring it to front
    const existingHost = document.getElementById('unifiedSearchHost');
    if (existingHost) {
      existingHost.style.zIndex = '2147483647';
      return;
    }
  }

  // Execute the search tool directly
  // Deep + Storage Search Tool (Unified Panel with Tabs)
  (function () {
    if (document.getElementById('unifiedSearchHost')) return;

    const host = document.createElement('div');
    host.id = 'unifiedSearchHost';
    document.body.appendChild(host);

    const shadow = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
    #searchUI {
      position: fixed;
      top: 20px;
      right: 20px;
      width: 80%;
      max-width: 1200px;
      max-height: calc(100vh - 40px);
      background: white;
      border: 1px solid #ccc;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.2);
      font-family: sans-serif;
      z-index: 2147483647;
      display: flex;
      flex-direction: column;
    }

    header {
      background: #333;
      color: white;
      padding: 12px 18px;
      font-size: 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-radius: 8px 8px 0 0;
    }
    header span { cursor: pointer; }
    .tabs {
      display: flex;
      border-bottom: 1px solid #ccc;
    }
    .tab {
      flex: 1;
      padding: 10px;
      text-align: center;
      cursor: pointer;
      background: #f9f9f9;
      border-right: 1px solid #ccc;
    }
    .tab:last-child { border-right: none; }
    .tab.active {
      background: white;
      font-weight: bold;
    }
    .tab-content { 
      display: none; 
      padding: 24px;
      flex: 1;
      overflow: hidden;
      flex-direction: column;
    }
    .tab-content.active { 
      display: flex; 
    }

    form {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 12px;
    }
    input, select, button {
      padding: 8px;
      font-size: 14px;
      border-radius: 4px;
    }
    input, select {
      border: 1px solid #ccc;
      flex: 1;
    }
    button {
      background: #007bff;
      color: white;
      border: none;
      cursor: pointer;
    }
    button:hover { background: #0056b3; }
    button.export { background: #28a745; }
    button.export:hover { background: #218838; }
    button:disabled { background: #ccc; cursor: not-allowed; }

    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    th, td {
      padding: 8px;
      border-bottom: 1px solid #ddd;
      text-align: left;
      vertical-align: top;
    }
    th {
      background: #f1f1f1;
      position: sticky;
      top: 0;
      z-index: 1;
      font-weight: 600;
    }
    
    .truncate {
      max-width: 200px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      text-align: left;
      direction: ltr;
    }
    .truncate-short {
      max-width: 150px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      text-align: left;
      direction: ltr;
    }
    .truncate-long {
      max-width: 300px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      text-align: left;
      direction: ltr;
    }
    
    .action-icon {
      color: #007bff;
      cursor: pointer;
      margin-right: 8px;
      padding: 4px;
      border-radius: 4px;
      transition: all 0.2s;
      display: inline-block;
      font-size: 14px;
      text-decoration: none;
      position: relative;
    }
    .action-icon:hover {
      background-color: #e7f3ff;
      color: #0056b3;
      transform: scale(1.1);
    }
    
    .action-icon[title]:hover::after {
      content: attr(title);
      position: absolute;
      bottom: 100%;
      left: 50%;
      transform: translateX(-50%);
      background: #333;
      color: white;
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 12px;
      white-space: nowrap;
      z-index: 2147483647;
      margin-bottom: 4px;
    }
    .action-icon[title]:hover::before {
      content: '';
      position: absolute;
      bottom: 100%;
      left: 50%;
      transform: translateX(-50%);
      border: 4px solid transparent;
      border-top-color: #333;
      z-index: 2147483647;
    }
    
    .action-btn, .ds-copy, .ds-pathcopy, .ds-explore, .ds-expand, .expand-toggle, .copy-code {
      color: #007bff;
      cursor: pointer;
      margin-right: 6px;
      padding: 2px 6px;
      border-radius: 4px;
      transition: background-color 0.2s, color 0.2s;
      display: inline-block;
    }
    .action-btn:hover, .ds-copy:hover, .ds-pathcopy:hover,
    .ds-explore:hover, .ds-expand:hover, .expand-toggle:hover, .copy-code:hover {
      background-color: #e7f3ff;
      color: #0056b3;
    }

    .ds-expand::before {
      content: '\\25B6';
      margin-right: 4px;
    }
    .ds-expand.expanded::before {
      content: '\\25BC';
    }
    .loader {
      border: 4px solid #f3f3f3;
      border-top: 4px solid #3498db;
      border-radius: 50%;
      width: 24px;
      height: 24px;
      animation: spin 1s linear infinite;
      display: none;
      margin: 0 auto;
    }
    @keyframes spin { 0%{transform:rotate(0);}100%{transform:rotate(360deg);} }
    .search-status {
      text-align: center;
      margin: 8px;
      font-style: italic;
      color: #666;
    }
    .search-results {
      flex: 1;
      overflow-y: auto;
      max-height: calc(100vh - 300px);
      border: 1px solid #eee;
      border-radius: 4px;
    }
    
    #ss-results table th:nth-child(1),
    #ss-results table td:nth-child(1) {
      width: 120px;
    }
    #ss-results table th:nth-child(2),
    #ss-results table td:nth-child(2) {
      width: 180px;
    }
    #ss-results table th:nth-child(4),
    #ss-results table td:nth-child(4) {
      width: 100px;
      min-width: 100px;
      text-align: center;
    }
    
    #ds-results table th:nth-child(1),
    #ds-results table td:nth-child(1) {
      width: 40%;
    }
    #ds-results table th:nth-child(2),
    #ds-results table td:nth-child(2) {
      width: 80px;
    }
    #ds-results table th:nth-child(3),
    #ds-results table td:nth-child(3) {
      width: 35%;
    }
    #ds-results table th:nth-child(4),
    #ds-results table td:nth-child(4) {
      width: 120px;
      text-align: center;
    }
    tr.highlighted {
      background-color: #ffff99;
    }
  `;
    shadow.appendChild(style);

    // Extra window control styles
    const winCtrlStyle = document.createElement('style');
    winCtrlStyle.textContent = `
    .window-controls { display: flex; align-items: center; gap: 8px; }
    .window-controls span { cursor: pointer; padding: 2px 6px; border-radius: 4px; }
    .window-controls span:hover { background: rgba(255, 255, 255, 0.12); }
    #searchUI.minimized { width: 350px; max-width: 350px; }
    #searchUI.minimized .tabs, #searchUI.minimized .tab-content { display: none !important; }
    #searchUI.maximized { top: 0; right: 0; width: 100vw; height: 100vh; max-width: none; max-height: none; border-radius: 0; }
  `;
    shadow.appendChild(winCtrlStyle);

    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
    <div id="searchUI">
      <header>
        <div>
          <span>🔍 Deep Search</span>
        </div>
        <div class="window-controls">
          <span id="minimize" title="Minimize" role="button" tabindex="0"><img src="${iconUrls.shrink}" alt="Minimize" style="width: 24px; height: 24px;"></span>
          <span id="maximize" title="Maximize" role="button" tabindex="0"><img src="${iconUrls.large}" alt="Maximize" style="width: 24px; height: 24px;"></span>
          <span id="close" role="button" tabindex="0" title="Close"><img src="${iconUrls.close}" alt="Close" style="width: 24px; height: 24px;"></span>
        </div>
      </header>
      <div class="tabs">
        <div class="tab active" data-tab="deep">Data Layer Search</div>
        <div class="tab" data-tab="storage">Storage Search</div>
        <div class="tab" data-tab="dom">DOM Search</div>
      </div>
      <div id="deep" class="tab-content active"></div>
      <div id="storage" class="tab-content"></div>
      <div id="dom" class="tab-content"></div>
      <div style="font-size: 12px; opacity: 0.8; margin-top: 2px;margin-left:10px;">© Andrzej Marczewski 2025 | <a href="https://marczewski.me.uk/deepsearch" target="_blank" style="color: #007bff; text-decoration: none;">marczewski.me.uk/deepsearch</a></div>
    </div>
  `;
    shadow.appendChild(wrapper);  // Add improved drag functionality using pointer events for the popup header
    const searchUI = shadow.getElementById('searchUI');
    const header = searchUI.querySelector('header');

let isDragging = false;
let startX, startY;
let savedLeft = searchUI.style.left || 'auto';
let savedTop = searchUI.style.top || 'auto';
let savedRight = searchUI.style.right || 'auto';

const onMouseDown = (e) => {
  if (e.target.closest('.window-controls')) return;
  if (searchUI.classList.contains('maximized')) return;
  if (e.button !== 0) return;
  isDragging = true;
  const rect = searchUI.getBoundingClientRect();
  startX = e.clientX - rect.left;
  startY = e.clientY - rect.top;
  document.body.style.userSelect = 'none';
  header.style.cursor = 'grabbing';
  document.addEventListener('mousemove', onMouseMove);
  document.addEventListener('mouseup', onMouseUp);
  e.preventDefault();
};

const onMouseMove = (e) => {
  if (!isDragging) return;
  searchUI.style.left = `${e.clientX - startX}px`;
  searchUI.style.top = `${e.clientY - startY}px`;
  searchUI.style.right = 'auto';
};

const onMouseUp = (e) => {
  if (isDragging) {
    isDragging = false;
    document.body.style.userSelect = '';
    header.style.cursor = 'move';
    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('mouseup', onMouseUp);
  }
};

function initDrag() {
  header.style.cursor = 'move';
  header.addEventListener('mousedown', onMouseDown);
  header.ondragstart = () => false;
}

function resetDrag() {
  header.removeEventListener('mousedown', onMouseDown);
  header.addEventListener('mousedown', onMouseDown);
}

initDrag();

    const $ = id => shadow.getElementById(id);
    function escapeHTML(str) {
      return str ? str.replace(/[&<>'"]/g, c =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\'': '&#39;', '"': '&quot;' }[c])
      ) : '';
    }
    function safeStringify(obj, space = 2) {
      const seen = new WeakSet();
      return JSON.stringify(obj, (k, v) => {
        if (typeof v === 'object' && v !== null) { if (seen.has(v)) return "[Circular]"; seen.add(v); }
        return v;
      }, space);
    }
    function copyText(t) { navigator.clipboard.writeText(t); }

    function makeCodeSnippet(r) {
      if (r.location === 'Cookie') {
        return `document.cookie.split('; ').find(c => c.startsWith("${r.key}="))?.split('=')[1]`;
      }
      if (r.location === 'localStorage') {
        return `localStorage.getItem("${r.key}")`;
      }
      if (r.location === 'sessionStorage') {
        return `sessionStorage.getItem("${r.key}")`;
      }
      return '';
    }

    function makeDataLayerCodeSnippet(path) {
      // Remove 'window.' prefix if present for cleaner code
      const cleanPath = path.replace(/^window\./, '');
      return cleanPath || 'window';
    }

    // Tabs
    shadow.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        shadow.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        shadow.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        tab.classList.add('active');
        $(tab.dataset.tab).classList.add('active');
      });
    });
    shadow.getElementById('close').onclick = () => {
      host.remove();
      if (window.cancelSearch) {
        window.cancelSearch = true;
      }
      const existingHost = document.getElementById('unifiedSearchHost');
      if (existingHost) {
        existingHost.remove();
      }
      if (window.__deepSearchCleanup) {
        window.__deepSearchCleanup();
      }
    };

    // Minimize/Maximize handlers
    const searchUIEl = shadow.getElementById('searchUI');
    const minimizeBtn = shadow.getElementById('minimize');
    const maximizeBtn = shadow.getElementById('maximize');
    let isMinimized = false;
    let isMaximized = false;
    
    // Helper function to ensure popup stays on screen
    function ensureOnScreen(element, savedLeft, savedTop) {
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const popupWidth = element.offsetWidth || 800; // Default width if not set
      const popupHeight = element.offsetHeight || 600; // Default height if not set
      
      // Parse saved positions (default to centered if invalid)
      let leftPos = parseInt(savedLeft) || (viewportWidth - popupWidth) / 2;
      let topPos = parseInt(savedTop) || (viewportHeight - popupHeight) / 2;
      
      // Ensure popup is visible on screen (at least 100px visible)
      leftPos = Math.min(Math.max(leftPos, -popupWidth + 100), viewportWidth - 100);
      topPos = Math.min(Math.max(topPos, 0), viewportHeight - 100);
      
      return { left: leftPos, top: topPos };
    }
    
    const setMaxBtn = () => {
      if (isMaximized) { maximizeBtn.innerHTML = '<img src="' + iconUrls.small + '" alt="Restore" style="width: 24px; height: 24px;">'; maximizeBtn.title = 'Restore'; } else { maximizeBtn.innerHTML = '<img src="' + iconUrls.large + '" alt="Maximize" style="width: 24px; height: 24px;">'; maximizeBtn.title = 'Maximize'; }
    };
    const setMinBtn = () => {
      if (isMinimized) { minimizeBtn.innerHTML = '<img src="' + iconUrls.grow + '" alt="Restore" style="width: 24px; height: 24px;">'; minimizeBtn.title = 'Restore'; } else { minimizeBtn.innerHTML = '<img src="' + iconUrls.shrink + '" alt="Minimize" style="width: 24px; height: 24px;">'; minimizeBtn.title = 'Minimize'; }
    };
    if (minimizeBtn && maximizeBtn) {
      setMinBtn();
      setMaxBtn();
      minimizeBtn.onclick = () => {
        isMinimized = !isMinimized;
        if (isMinimized) {
          savedLeft = searchUIEl.style.left;
          savedTop = searchUIEl.style.top;
          savedRight = searchUIEl.style.right;
          isMaximized = false;
          searchUIEl.classList.remove('maximized');
          searchUIEl.classList.add('minimized');
          setMaxBtn();
        } else {
          searchUIEl.classList.remove('minimized');
          
          // Apply saved position with bounds checking
          const position = ensureOnScreen(searchUIEl, savedLeft, savedTop);
          searchUIEl.style.left = `${position.left}px`;
          searchUIEl.style.top = `${position.top}px`;
          searchUIEl.style.right = 'auto';
        }
        setMinBtn();
        setMaxBtn();
        resetDrag();
      };

      maximizeBtn.onclick = () => {
        if (isMaximized) {
          isMaximized = false;
          searchUIEl.classList.remove('maximized');
          
          // Apply saved position with bounds checking
          const position = ensureOnScreen(searchUIEl, savedLeft, savedTop);
          searchUIEl.style.left = `${position.left}px`;
          searchUIEl.style.top = `${position.top}px`;
          searchUIEl.style.right = 'auto';
        } else {
          // Save current position before maximizing
          savedLeft = searchUIEl.style.left;
          savedTop = searchUIEl.style.top;
          savedRight = searchUIEl.style.right;
          
          // Clear position styles when maximizing to use the CSS for maximized class
          searchUIEl.style.left = '';
          searchUIEl.style.top = '';
          searchUIEl.style.right = '';
          
          isMinimized = false;
          searchUIEl.classList.remove('minimized');
          isMaximized = true;
          searchUIEl.classList.add('maximized');
        }
        setMinBtn();
        setMaxBtn();
        resetDrag();
      };

      [minimizeBtn, maximizeBtn, shadow.getElementById('close')].forEach(btn => {
        if (!btn) return;
        btn.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            btn.click();
          }
        });
      });
    }

    // Storage Search Implementation
    function storageSearch(term, mode, matchType) {
      const results = [];
      const isMatch = s => s && (matchType === 'full' ? s.toLowerCase() === term.toLowerCase() : s.toLowerCase().includes(term.toLowerCase()));

      // Cookies
      document.cookie.split(';').forEach(c => {
        const [k, ...rest] = c.split('=');
        const key = k.trim(); const val = rest.join('=').trim();
        if ((mode === 'both' && (isMatch(key) || isMatch(val))) || (mode === 'key' && isMatch(key)) || (mode === 'value' && isMatch(val))) {
          results.push({ location: 'Cookie', key, value: val });
        }
      });

      // localStorage
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i); const val = localStorage.getItem(key);
        if ((mode === 'both' && (isMatch(key) || isMatch(val))) || (mode === 'key' && isMatch(key)) || (mode === 'value' && isMatch(val))) {
          results.push({ location: 'localStorage', key, value: val });
        }
      }

      // sessionStorage
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i); const val = sessionStorage.getItem(key);
        if ((mode === 'both' && (isMatch(key) || isMatch(val))) || (mode === 'key' && isMatch(key)) || (mode === 'value' && isMatch(val))) {
          results.push({ location: 'sessionStorage', key, value: val });
        }
      }

      return results;
    }

    function renderStorageResults(results) {
      const container = shadow.getElementById('ss-results');
      if (!results.length) {
        container.innerHTML = '<p style="padding:10px;color:#666;">No matches found.</p>';
        return;
      }
      const table = document.createElement('table');
      table.innerHTML = '<thead><tr><th>Location</th><th>Key</th><th>Value</th><th>Actions</th></tr></thead>';
      const tbody = document.createElement('tbody');
      results.forEach(r => {
        const row = document.createElement('tr');
        const truncatedKey = r.key.length > 30 ? '...' + r.key.slice(-27) : r.key;
        const truncatedValue = r.value.length > 60 ? '...' + r.value.slice(-57) : r.value;

        row.innerHTML = `
        <td class="truncate-short" title="${escapeHTML(r.location)}">${escapeHTML(r.location)}</td>
        <td class="truncate" title="${escapeHTML(r.key)}">${escapeHTML(truncatedKey)}</td>
        <td class="truncate-long" title="${escapeHTML(r.value)}">${escapeHTML(truncatedValue)}</td>
        <td>
          <span class="action-icon copy-key" title="Copy Key">🔑</span>
          <span class="action-icon copy-val" title="Copy Value">📄</span>
          <span class="action-icon copy-code" title="Copy Code">💻</span>
        </td>
      `;
        row.querySelector('.copy-key').onclick = () => copyText(r.key);
        row.querySelector('.copy-val').onclick = () => copyText(r.value);
        row.querySelector('.copy-code').onclick = () => copyText(makeCodeSnippet(r));
        tbody.appendChild(row);
      });
      table.appendChild(tbody);
      container.innerHTML = '';
      container.appendChild(table);
    }

    // Initialize UI
    $('deep').innerHTML = `
    <form id="ds-form">
      <input type="text" id="ds-term" placeholder="Enter search term..." required />
      <select id="ds-mode">
        <option value="both">Keys + Values</option>
        <option value="key">Keys Only</option>
        <option value="value">Values Only</option>
      </select>
      <select id="ds-match">
        <option value="partial">Partial</option>
        <option value="full">Full</option>
      </select>
      <select id="ds-depth">
        <option value="2">Depth 2</option>
        <option value="5" selected>Depth 5</option>
        <option value="10">Depth 10</option>
        <option value="20">Depth 20</option>
      </select>
      <button type="submit">Search</button>
      <button type="button" id="ds-stop" style="background:#dc3545;display:none;">Stop</button>
      <button type="button" id="ds-export-json" class="export" disabled>Export JSON</button>
      <button type="button" id="ds-export-csv" class="export" disabled>Export CSV</button>
    </form>
    <div id="ds-context" style="display:none;background:#f0f8ff;border:1px solid #007bff;border-radius:4px;padding:8px;margin:8px 0;font-size:13px;">
      <strong>Exploring:</strong> <span id="ds-context-path"></span>
      <button type="button" id="ds-reset" style="background:#6c757d;color:white;border:none;padding:4px 8px;margin-left:10px;border-radius:3px;font-size:12px;cursor:pointer;">Reset to Main Search</button>
    </div>
    <div class="loader" id="ds-loader"></div>
    <div id="ds-status" class="search-status"></div>
    <div id="ds-results" class="search-results"></div>
  `;

    $('storage').innerHTML = `
    <form id="ss-form">
      <input id="ss-term" type="text" placeholder="Enter search term..." required />
      <select id="ss-mode">
        <option value="both">Keys + Values</option>
        <option value="key">Keys Only</option>
        <option value="value">Values Only</option>
      </select>
      <select id="ss-match">
        <option value="partial">Partial</option>
        <option value="full">Full</option>
      </select>
      <button type="submit">Search</button>
    </form>
    <div id="ss-status" class="search-status"></div>
    <div id="ss-results" class="search-results"></div>
  `;

    $('dom').innerHTML = `
    <form id="dom-form">
      <input type="text" id="dom-term" placeholder="Enter search term..." required />
      <select id="dom-mode">
        <option value="both">Tag + Text</option>
        <option value="tag">Tag Only</option>
        <option value="text">Text Only</option>
      </select>
      <select id="dom-match">
        <option value="partial">Partial</option>
        <option value="full">Full</option>
        <option value="word">Word</option>
      </select>
      <select id="dom-depth">
        <option value="2">Depth 2</option>
        <option value="5">Depth 5</option>
        <option value="10">Depth 10</option>
        <option value="20" selected>Depth 20</option>
        <option value="100">Depth 100</option>
      </select>
      <button type="submit">Search</button>
      <button type="button" id="dom-stop" style="background:#dc3545;display:none;">Stop</button>
      <button type="button" id="dom-export-json" class="export" disabled>Export JSON</button>
      <button type="button" id="dom-export-csv" class="export" disabled>Export CSV</button>
    </form>
    <div id="dom-context" style="display:none;background:#f0f8ff;border:1px solid #007bff;border-radius:4px;padding:8px;margin:8px 0;font-size:13px;">
      <strong>Exploring:</strong> <span id="dom-context-path"></span>
      <button type="button" id="dom-reset" style="background:#6c757d;color:white;border:none;padding:4px 8px;margin-left:10px;border-radius:3px;font-size:12px;cursor:pointer;">Reset to Main Search</button>
    </div>
    <div class="loader" id="dom-loader"></div>
    <div id="dom-status" class="search-status"></div>
    <div id="dom-results" class="search-results"></div>
  `;

    // === Data Layer Search Logic ===
    let cancelSearch = false;
    let currentResults = [];
    let filteredResults = [];
    let resultsTable = null;
    let lastRenderedIndex = 0;
    let originalResults = []; // Store original search results for reset
    let isExploring = false; // Track if we're in exploration mode

    // === Initialization and Cleanup ===
    // Initialize timer tracking
    if (!window.__deepSearchTimers) {
      window.__deepSearchTimers = [];
    }

    // Cleanup function for complete removal
    window.__deepSearchCleanup = function () {
      cancelSearch = true;
      currentResults = [];
      filteredResults = [];
      resultsTable = null;
      lastRenderedIndex = 0;

      // Clear any running timers or intervals
      if (window.__deepSearchTimers) {
        window.__deepSearchTimers.forEach(timer => clearTimeout(timer));
        window.__deepSearchTimers = [];
      }

      // Remove the cleanup function itself
      delete window.__deepSearchCleanup;
      delete window.__deepSearchTimers;
    };

    // === Core Utility Functions ===
    function hasNonVarChars(name) {
      if (typeof name !== 'string') return true;
      for (let i = 0; i < name.length; i++) {
        if (!/[A-Za-z0-9_$]/.test(name[i])) return true;
      }
      return false;
    }

    function updateSearchStatus(elementId, message) {
      const element = shadow.getElementById(elementId);
      if (element) {
        element.textContent = message;
      }
    }

    function validateSearchForm(termId) {
      const term = shadow.getElementById(termId).value.trim();
      if (!term) {
        updateSearchStatus('ds-status', 'Please enter a search term');
        return null;
      }
      return term;
    }

    function getFormValues(prefix) {
      return {
        mode: shadow.getElementById(prefix + '-mode').value,
        matchType: shadow.getElementById(prefix + '-match').value
      };
    }

    function createTableHeader(headers) {
      return '<thead><tr>' + headers.map(h => `<th>${h}</th>`).join('') + '</tr></thead>';
    }

    // === Data Layer Search Algorithm ===
    async function dataLayerSearch(obj, searchTerm, onPartialUpdate, { charLimit = 1e8, maxDepth = 100, blacklist = [
      // Core JavaScript internals
      'constructor', 'prototype', '__proto__', '__ds_results',
      // Browser/DOM internals that add noise
      'webkitStorageInfo', 'webkitIndexedDB', 'webkitRequestFileSystem', 'webkitResolveLocalFileSystemURL',
      'chrome', 'safari', 'opera', 'moz', 'webkit', 'ms',
      // Large DOM collections and elements
      'document', 'frames', 'parent', 'top', 'self', 'window',
      'HTMLElement', 'Element', 'Node', 'NodeList', 'HTMLCollection',
      'HTMLDocument', 'DocumentFragment', 'Text', 'Comment',
      // Browser APIs not relevant to data layers
      'navigator', 'screen', 'history', 'location', 'localStorage', 'sessionStorage',
      'performance', 'console', 'crypto', 'indexedDB', 'caches',
      // Rendering contexts and graphics APIs
      'CSS2Properties', 'CSSStyleDeclaration', 'CSSRule', 'CSSRuleList',
      'WebGLRenderingContext', 'WebGL2RenderingContext', 'CanvasRenderingContext2D',
      'AudioContext', 'MediaStream', 'RTCPeerConnection',
      // Common framework internals
      'jQuery', '$', 'angular', 'React', 'Vue', 'Ember', 'Backbone',
      '_', 'lodash', 'moment', 'Modernizr',
      // Event and timing APIs
      'addEventListener', 'removeEventListener', 'setTimeout', 'setInterval',
      'requestAnimationFrame', 'cancelAnimationFrame',
      // Large objects that rarely contain useful data
      'clientInformation', 'external', 'speechSynthesis', 'applicationCache'
    ], maxResults = 1000, mode = 'both', matchType = 'partial' } = {}) {
      const results = [], visited = new Set();
      let totalChars = 0;
      const isMatch = t => typeof t === 'string' && (matchType === 'full' ? t.toLowerCase() === searchTerm.toLowerCase() : t.toLowerCase().includes(searchTerm.toLowerCase()));
      function stringValue(val) {
        try {
          if (val === null) return 'null';
          if (typeof val === 'string') return val;
          if (typeof val === 'function') return val.toString();
          if (typeof val === 'object') {
            let type = Object.prototype.toString.call(val);
            if (type === '[object Object]') {
              try { return JSON.stringify(val); } catch (e) { }
            }
            return type;
          }
          return String(val);
        } catch (e) { return '[unintelligible]'; }
      }
      const queue = [{ current: obj, path: 'window', depth: 0 }];
      await new Promise(resolve => {
        function processBatch() {
          for (let i = 0; i < 50 && queue.length; i++) {
            const { current, path, depth } = queue.shift();
            updateSearchStatus('ds-status', `Scanning: ${path} (Depth ${depth}, Queue ${queue.length})`);
            if (depth > maxDepth || totalChars >= charLimit || results.length >= maxResults) continue;
            if (current === null || (typeof current !== 'object' && typeof current !== 'function')) continue;
            if (visited.has(current)) continue;
            visited.add(current);
            let keys;
            try { keys = Object.getOwnPropertyNames(current); } catch (e) { continue; }
            for (const key of keys) {
              if (blacklist.includes(key)) continue;
              let newPath;
              if (hasNonVarChars(key)) newPath = `${path}[${JSON.stringify(key)}]`;
              else if (!isNaN(key) && key.trim() !== '') newPath = `${path}[${key}]`;
              else newPath = path ? `${path}.${key}` : key;
              let value;
              try { value = current[key]; } catch (e) { continue; }
              const valueStr = stringValue(value);
              const keyMatches = isMatch(key), valMatches = isMatch(valueStr);
              const match = (mode === 'both' && (keyMatches || valMatches)) || (mode === 'key' && keyMatches) || (mode === 'value' && valMatches);
              if (match) { results.push({ path: newPath, value, type: typeof value }); }
              if ((typeof value === 'object' || typeof value === 'function') && value !== null) {
                queue.push({ current: value, path: newPath, depth: depth + 1 });
              }
            }
          }
          if (cancelSearch) { updateSearchStatus('ds-status', 'Cancelled'); onPartialUpdate(results, true); resolve(); return; }
          onPartialUpdate(results, false);
          if (queue.length) {
            const timer = setTimeout(processBatch, 0);
            if (window.__deepSearchTimers) {
              window.__deepSearchTimers.push(timer);
            }
          } else {
            onPartialUpdate(results, true);
            resolve();
          }
        }
        processBatch();
      });
      return results;
    }

    // === Data Layer Search UI Functions ===
    function initializeResultsTable() {
      const box = shadow.getElementById('ds-results');
      box.innerHTML = '';
      resultsTable = document.createElement('table');
      resultsTable.innerHTML = createTableHeader(['Path', 'Type', 'Preview', 'Actions']) + '<tbody></tbody>';
      box.appendChild(resultsTable);
      lastRenderedIndex = 0;
    }

    function createResultRow(r, i, results) {
      const row = document.createElement('tr');
      const val = r.value, fullPath = r.path, displayPath = fullPath.replace(/^window\.?/, '') || 'window';
      const isObj = typeof val === 'object' && val !== null;
      const preview = isObj ? '[Object]' : escapeHTML(String(val));
      const expandSpan = isObj ? '<span class="ds-expand" tabindex="0"></span>' : '';
      // Truncate long paths and values for better display
      const truncatedPath = displayPath.length > 50 ? '...' + displayPath.slice(-47) : displayPath;
      const truncatedPreview = preview.length > 80 ? '...' + preview.slice(-77) : preview;

      row.innerHTML = `
      <td class="truncate-long" title="${escapeHTML(displayPath)}">${expandSpan}${escapeHTML(truncatedPath)}</td>
      <td class="truncate-short">${r.type}</td>
      <td class="truncate-long" title="${preview}">${truncatedPreview}</td>
      <td>
        <span class="action-icon ds-pathcopy" data-path="${escapeHTML(fullPath)}" title="Copy Path">📋</span>
        <span class="action-icon ds-copy" data-idx="${i}" title="Copy Value">📄</span>
        <span class="action-icon copy-code" data-path="${escapeHTML(fullPath)}" title="Copy Code">💻</span>
        ${isObj ? '<span class="action-icon ds-explore" data-idx="' + i + '" title="Explore Object">🔍</span>' : ''}
      </td>`;
      // Copy listeners
      row.querySelector('.ds-copy').onclick = () => copyText(typeof val === 'string' ? val : safeStringify(val));
      row.querySelector('.ds-pathcopy').onclick = () => copyText(fullPath);
      row.querySelector('.copy-code').onclick = () => copyText(makeDataLayerCodeSnippet(fullPath));
      if (isObj) {
        row.querySelector('.ds-explore').onclick = () => exploreObject(val, fullPath);
        const expand = row.querySelector('.ds-expand');
        expand.addEventListener('click', () => {
          expand.classList.toggle('expanded');
          toggleExpand(row, val, fullPath);
        });
      }
      return row;
    }
    function toggleExpand(row, obj, basePath) {
      const expand = row.querySelector('.ds-expand');
      if (expand.classList.contains('expanded')) {
        // opening
        const subRow = document.createElement('tr');
        const subTd = document.createElement('td');
        subTd.colSpan = 4;
        subTd.style.paddingLeft = '20px';
        subTd.style.backgroundColor = '#f9f9f9';
        subTd.style.borderLeft = '2px solid #007bff';

        const subTable = document.createElement('table');
        subTable.style.width = '100%';
        const subTbody = document.createElement('tbody');
        let subIndex = 1;
        for (let key in obj) {
          if (Object.prototype.hasOwnProperty.call(obj, key)) {
            const val = obj[key];
            const subPath = `${basePath}.${key}`;
            const subR = { path: subPath, value: val, type: typeof val };
            const subResultRow = createResultRow(subR, subIndex++, [subR]);
            subTbody.appendChild(subResultRow);
          }
        }
        subTable.appendChild(subTbody);
        subTd.appendChild(subTable);
        subRow.appendChild(subTd);
        row.parentNode.insertBefore(subRow, row.nextSibling);
        row.expandedSubRow = subRow;
      } else {
        // closing
        if (row.expandedSubRow) {
          row.expandedSubRow.remove();
          delete row.expandedSubRow;
        }
      }
    }

    function appendResults(newResults, isFinal) {
      if (!resultsTable) return;
      const tbody = resultsTable.querySelector('tbody');
      newResults.slice(lastRenderedIndex).forEach((r, i) => {
        const row = createResultRow(r, lastRenderedIndex + i, newResults);
        tbody.appendChild(row);
      });
      lastRenderedIndex = newResults.length;
      if (isFinal) {
        shadow.getElementById('ds-export-json').disabled = !newResults.length;
        shadow.getElementById('ds-export-csv').disabled = !newResults.length;
      }
    }

    // === Data Layer Search Exploration ===
    async function exploreObject(obj, basePath) {
      const loader = shadow.getElementById('ds-loader'); loader.style.display = 'block';
      updateSearchStatus('ds-status', 'Exploring...');

      // Store original results if not already exploring
      if (!isExploring) {
        originalResults = [...currentResults];
        isExploring = true;
      }

      // Show context indicator
      const contextDiv = shadow.getElementById('ds-context');
      const contextPath = shadow.getElementById('ds-context-path');
      contextDiv.style.display = 'block';
      contextPath.textContent = basePath.replace(/^window\.?/, '') || 'window';

      try {
        const term = shadow.getElementById('ds-term').value.trim();
        const formValues = getFormValues('ds');
        const maxDepth = parseInt(shadow.getElementById('ds-depth').value, 10);
        const res = await dataLayerSearch(obj, term, () => { }, { mode: formValues.mode, matchType: formValues.matchType, maxDepth });
        currentResults = res.map(r => ({ ...r, path: basePath + r.path.replace(/^window\.?/, '') }));
        initializeResultsTable();
        appendResults(currentResults, true);
      } finally {
        loader.style.display = 'none';
      }
    }

    // Reset function
    function resetToMainSearch() {
      if (isExploring && originalResults.length > 0) {
        currentResults = [...originalResults];
        filteredResults = currentResults;
        initializeResultsTable();
        appendResults(currentResults, true);
      }
      isExploring = false;
      originalResults = [];
      shadow.getElementById('ds-context').style.display = 'none';
    }

    // Export functions
    function exportResults(format) {
      if (!currentResults.length) return;

      let content, filename, mimeType;

      if (format === 'json') {
        content = JSON.stringify(currentResults.map(r => ({
          path: r.path,
          type: r.type,
          value: typeof r.value === 'object' ? safeStringify(r.value) : r.value
        })), null, 2);
        filename = 'data-layer-search-results.json';
        mimeType = 'application/json';
      } else if (format === 'csv') {
        const headers = ['Path', 'Type', 'Value'];
        const rows = currentResults.map(r => [
          r.path,
          r.type,
          typeof r.value === 'object' ? safeStringify(r.value) : String(r.value)
        ]);
        content = [headers, ...rows].map(row =>
          row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
        ).join('\n');
        filename = 'data-layer-search-results.csv';
        mimeType = 'text/csv';
      }

      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    }

    // === Data Layer Search Event Handlers ===
    shadow.getElementById('ds-form').onsubmit = async e => {
      e.preventDefault();
      const term = validateSearchForm('ds-term');
      if (!term) return;

      // Reset exploration context when doing new search
      isExploring = false;
      originalResults = [];
      shadow.getElementById('ds-context').style.display = 'none';

      const loader = shadow.getElementById('ds-loader'); loader.style.display = 'block';
      shadow.getElementById('ds-stop').style.display = 'inline-block';
      cancelSearch = false;
      initializeResultsTable();
      try {
        const formValues = getFormValues('ds');
        const maxDepth = parseInt(shadow.getElementById('ds-depth').value, 10);
        currentResults = await dataLayerSearch(window, term, (partial, isFinal) => {
          appendResults(partial, isFinal);
          if (isFinal) updateSearchStatus('ds-status', `Found ${partial.length} results`);
        }, { mode: formValues.mode, matchType: formValues.matchType, maxDepth });
      } finally {
        loader.style.display = 'none';
        shadow.getElementById('ds-stop').style.display = 'none';
      }
    };

    shadow.getElementById('ds-stop').onclick = () => {
      cancelSearch = true;
      shadow.getElementById('ds-stop').style.display = 'none';
    };

    shadow.getElementById('ds-reset').onclick = resetToMainSearch;
    shadow.getElementById('ds-export-json').onclick = () => exportResults('json');
    shadow.getElementById('ds-export-csv').onclick = () => exportResults('csv');

    // Storage Search
    shadow.getElementById('ss-form').onsubmit = e => {
      e.preventDefault();
      const term = shadow.getElementById('ss-term').value.trim();
      if (!term) return;

      const mode = shadow.getElementById('ss-mode').value;
      const matchType = shadow.getElementById('ss-match').value;

      shadow.getElementById('ss-status').textContent = 'Searching storage...';
      const results = storageSearch(term, mode, matchType);
      renderStorageResults(results);
      shadow.getElementById('ss-status').textContent = results.length ? `Found ${results.length} matches` : 'No matches found';
    };

    // DOM Search Logic
    let cancelDomSearch = false;
    let domResults = [];

    function minimizeUI() {
      isMinimized = true;
      isMaximized = false;
      searchUIEl.classList.remove('maximized');
      searchUIEl.classList.add('minimized');
      setMinBtn();
      setMaxBtn();
    }

    function getUniqueSelector(el) {
      const path = [];
      while (el && el.nodeType === 1 && el !== document.documentElement) {
        let sel = el.tagName.toLowerCase();
        if (el.id) {
          sel += '#' + el.id;
          path.unshift(sel);
          break;
        } else {
          if (el.className) {
            const classes = el.className.trim().split(/\s+/).filter(c => c).map(c => '.' + CSS.escape(c)).join('');
            sel += classes;
          }
          let nth = 1;
          let sib = el;
          while (sib = sib.previousElementSibling) {
            nth++;
          }
          if (nth !== 1) sel += `:nth-child(${nth})`;
        }
        path.unshift(sel);
        el = el.parentElement;
      }
      return path.join(' > ');
    }

    async function domSearch(searchTerm, onPartialUpdate, { mode = 'both', matchType = 'partial', maxDepth = 5 } = {}) {
      const results = [];
      const isMatch = t => {
        if (typeof t !== 'string') return false;

        if (matchType === 'full') {
          return t.toLowerCase() === searchTerm.toLowerCase();
        } else if (matchType === 'word') {
          const regex = new RegExp('\\b' + searchTerm.toLowerCase() + '\\b', 'i');
          return regex.test(t.toLowerCase());
        } else { // partial
          return t.toLowerCase().includes(searchTerm.toLowerCase());
        }
      };

      const seen = new Set();

      async function searchSubtree(root, results, isMatch, mode, onPartialUpdate, maxDepth, currentDepth = 0) {
        if (currentDepth > maxDepth || cancelDomSearch) return;

        const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);

        let node;
        let batch = 0;

        while ((node = walker.nextNode()) && !cancelDomSearch) {
          if (node.nodeType === Node.TEXT_NODE) {
            const value = node.textContent.trim();
            if ((mode === 'text' || mode === 'both') && isMatch(value)) {
              const parent = node.parentElement;
              if (parent && parent.id !== 'unifiedSearchHost') {
                const selector = getUniqueSelector(parent);
                if (!seen.has(selector)) {
                  seen.add(selector);
                  results.push({ selector, tag: parent.tagName.toLowerCase(), value });
                }
              }
            }
          } else if (node.nodeType === Node.ELEMENT_NODE) {
            if (node.id === 'unifiedSearchHost') continue;

            let value = node.value !== undefined ? node.value : '';
            ['aria-label', 'title', 'alt', 'placeholder', 'data-text'].forEach(attr => {
              const val = node.getAttribute(attr);
              if (val) value += ' ' + val.trim();
            });
            try {
              const beforeContent = window.getComputedStyle(node, '::before').getPropertyValue('content');
              if (beforeContent && beforeContent !== 'none') value += ' ' + beforeContent.replace(/['\"]/g, '').trim();
              const afterContent = window.getComputedStyle(node, '::after').getPropertyValue('content');
              if (afterContent && afterContent !== 'none') value += ' ' + afterContent.replace(/['\"]/g, '').trim();
            } catch (e) {
              console.warn('Could not access pseudo-element content:', e);
            }

            const tagMatch = isMatch(node.tagName.toLowerCase());
            const valueMatch = isMatch(value);
            const matches = (mode === 'both' && (tagMatch || valueMatch)) || (mode === 'tag' && tagMatch) || (mode === 'text' && valueMatch);
            if (matches) {
              const selector = getUniqueSelector(node);
              if (!seen.has(selector)) {
                seen.add(selector);
                results.push({ selector, tag: node.tagName.toLowerCase(), value });
              }
            }

            if (node.shadowRoot) {
              await searchSubtree(node.shadowRoot, results, isMatch, mode, onPartialUpdate, maxDepth, currentDepth + 1);
            }
            if (node.tagName === 'IFRAME') {
              try {
                if (node.contentDocument && node.contentDocument.body) {
                  await searchSubtree(node.contentDocument.body, results, isMatch, mode, onPartialUpdate, maxDepth, currentDepth + 1);
                }
              } catch (e) {
                console.warn('Could not access iframe content:', e);
              }
            }
          }

          batch++;
          if (batch % 50 === 0) {
            onPartialUpdate(results, false);
            await new Promise(resolve => setTimeout(resolve, 0));
          }
        }
      }

      await searchSubtree(document.body, results, isMatch, mode, onPartialUpdate, maxDepth);
      if (!cancelDomSearch) onPartialUpdate(results, true);

      return results;
    }

    function escapeRegExp(string) {
      return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function highlightText(el, term, matchType) {
      if (!term) return;
      let regex;
      if (matchType === 'full') {
        regex = new RegExp('^' + escapeRegExp(term) + '$', 'gi');
      } else if (matchType === 'word') {
        regex = new RegExp('\\b' + escapeRegExp(term) + '\\b', 'gi');
      } else {
        regex = new RegExp(escapeRegExp(term), 'gi');
      }

      function traverse(node) {
        if (node.nodeType === 3) { // Text node
          const text = node.textContent;
          let match;
          let lastIdx = 0;
          const fragments = [];
          while ((match = regex.exec(text)) !== null) {
            fragments.push(document.createTextNode(text.slice(lastIdx, match.index)));
            const span = document.createElement('span');
            span.textContent = text.slice(match.index, match.index + match[0].length);
            span.style.backgroundColor = 'red';
            span.style.transition = 'background-color 5s ease-out';
            fragments.push(span);
            lastIdx = match.index + match[0].length;
          }
          if (fragments.length) {
            fragments.push(document.createTextNode(text.slice(lastIdx)));
            const frag = document.createDocumentFragment();
            fragments.forEach(f => frag.appendChild(f));
            node.parentNode.replaceChild(frag, node);
            // Fade and remove
            fragments.filter(f => f.tagName === 'SPAN').forEach(span => {
              setTimeout(() => {
                span.style.backgroundColor = 'transparent';
              }, 0);
              setTimeout(() => {
                span.replaceWith(...span.childNodes);
              }, 5000);
            });
          }
          return;
        }
        if (node.nodeType === 1 && !['SCRIPT', 'STYLE'].includes(node.tagName)) {
          Array.from(node.childNodes).forEach(traverse);
        }
      }
      traverse(el);
    }

    function renderDomResults(results) {
      const container = shadow.getElementById('dom-results');
      if (!results.length) {
        container.innerHTML = '<p style="padding:10px;color:#666;">No matches found.</p>';
        return;
      }

      const table = document.createElement('table');
      table.innerHTML = '<thead><tr><th>Tag</th><th>Selector</th><th>Value</th><th>Actions</th></tr></thead>';
      const tbody = document.createElement('tbody');

      results.forEach(r => {
        const truncatedSelector = r.selector.length > 50 ? '...' + r.selector.slice(-47) : r.selector;
        const truncatedValue = r.value.length > 60 ? '...' + r.value.slice(-57) : r.value;

        const row = document.createElement('tr');
        row.innerHTML = `
        <td class="truncate-short" title="${escapeHTML(r.tag)}">${escapeHTML(r.tag)}</td>
        <td class="truncate-long" title="${escapeHTML(r.selector)}">${escapeHTML(truncatedSelector)}</td>
        <td class="truncate-long" title="${escapeHTML(r.value)}">${escapeHTML(truncatedValue)}</td>
        <td>
          <span class="action-icon copy-selector" title="Copy Selector">📋</span>
          <span class="action-icon copy-value" title="Copy Value">📄</span>
          <span class="action-icon highlight-el" title="Highlight Element">🔦</span>
        </td>
      `;

        row.querySelector('.copy-selector').onclick = () => copyText(r.selector);
        row.querySelector('.copy-value').onclick = () => copyText(r.value);
        row.querySelector('.highlight-el').onclick = () => {
          const el = document.querySelector(r.selector);
          if (el) {
            const mode = shadow.getElementById('dom-mode').value;
            const matchType = shadow.getElementById('dom-match').value;
            const term = shadow.getElementById('dom-term').value.trim();
            let shouldHighlightText = false;
            if (mode !== 'tag' && term) {
              const lowerValue = r.value.toLowerCase();
              const lowerTerm = term.toLowerCase();
              if (matchType === 'partial') {
                shouldHighlightText = lowerValue.includes(lowerTerm);
              } else if (matchType === 'full') {
                shouldHighlightText = lowerValue === lowerTerm;
              } else if (matchType === 'word') {
                const regex = new RegExp('\\b' + escapeRegExp(lowerTerm) + '\\b', 'i');
                shouldHighlightText = regex.test(r.value);
              }
            }
            if (shouldHighlightText) {
              highlightText(el, term, matchType);
              console.log('Highlighted element for inspection:', el);
            }
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            const originalOutline = el.style.outline;
            el.style.transition = 'outline-color 5s ease-out';
            el.style.outline = '3px solid red';
            setTimeout(() => {
              el.style.outline = '3px solid rgba(255, 0, 0, 0)';
            }, 0);
            setTimeout(() => {
              el.style.outline = originalOutline;
              el.style.transition = '';
            }, 5000);
            minimizeUI();

            // Row highlighting
            if (row.classList.contains('highlighted')) {
              row.classList.remove('highlighted');
            } else {
              shadow.querySelectorAll('#dom-results table tr.highlighted').forEach(tr => tr.classList.remove('highlighted'));
              row.classList.add('highlighted');
            }
          }
        };

        tbody.appendChild(row);
      });

      table.appendChild(tbody);
      container.innerHTML = '';
      container.appendChild(table);
    }

    // DOM Search Event Handlers
    shadow.getElementById('dom-form').onsubmit = async e => {
      e.preventDefault();
      const term = shadow.getElementById('dom-term').value.trim();
      if (!term) {
        updateSearchStatus('dom-status', 'Please enter a search term');
        return;
      }

      const loader = shadow.getElementById('dom-loader');
      loader.style.display = 'block';
      shadow.getElementById('dom-stop').style.display = 'inline-block';
      cancelDomSearch = false;
      domResults = [];

      updateSearchStatus('dom-status', 'Searching DOM...');

      try {
        const options = {
          mode: shadow.getElementById('dom-mode').value,
          matchType: shadow.getElementById('dom-match').value,
          maxDepth: parseInt(shadow.getElementById('dom-depth').value, 10)
        };

        domResults = await domSearch(term, (partial, isFinal) => {
          if (isFinal) {
            renderDomResults(partial);
            updateSearchStatus('dom-status', `Found ${partial.length} results`);
          }
        }, options);

        shadow.getElementById('dom-export-json').disabled = !domResults.length;
        shadow.getElementById('dom-export-csv').disabled = !domResults.length;
      } finally {
        loader.style.display = 'none';
        shadow.getElementById('dom-stop').style.display = 'none';
      }
    };

    shadow.getElementById('dom-stop').onclick = () => {
      cancelDomSearch = true;
      shadow.getElementById('dom-stop').style.display = 'none';
      updateSearchStatus('dom-status', 'Search cancelled');
    };

    // Export for DOM (duplicate of data layer export, adjusted for domResults)
    function exportDomResults(format) {
      if (!domResults.length) return;

      let content, filename, mimeType;

      if (format === 'json') {
        content = JSON.stringify(domResults, null, 2);
        filename = 'dom-search-results.json';
        mimeType = 'application/json';
      } else if (format === 'csv') {
        const headers = ['Tag', 'Selector', 'Value'];
        const rows = domResults.map(r => [r.tag, r.selector, r.value]);
        content = [headers, ...rows].map(row =>
          row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
        ).join('\n');
        filename = 'dom-search-results.csv';
        mimeType = 'text/csv';
      }

      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    }

    shadow.getElementById('dom-export-json').onclick = () => exportDomResults('json');
    shadow.getElementById('dom-export-csv').onclick = () => exportDomResults('csv');

    // Hide context since no exploration implemented
    shadow.getElementById('dom-context').style.display = 'none';

  })();

}