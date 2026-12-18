// Popup script for Deep Search Chrome Extension

document.addEventListener('DOMContentLoaded', async function () {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) { console.error('No active tab found'); return; }
    if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://') ||
        tab.url.startsWith('edge://') || tab.url.startsWith('about:')) {
      console.error('Cannot run on browser internal pages');
      return;
    }

    // Load persisted search history
    const historyData = await chrome.storage.local.get('deepSearch_history').catch(() => ({}));
    const searchHistory = (historyData && historyData.deepSearch_history) || {};

    // Load cookie metadata for the active tab (needs cookies permission)
    let cookieMetadata = {};
    try {
      const cookies = await chrome.cookies.getAll({ url: tab.url });
      cookies.forEach(c => { cookieMetadata[c.name] = c; });
    } catch (e) { /* cookies permission may be unavailable */ }

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: launchSearchTool,
      args: [cookieMetadata, searchHistory],
      world: 'MAIN'
    });

    window.close();
  } catch (error) {
    console.error('Error launching search tool:', error);
  }
});

// ─── Injected function (runs in page's MAIN world) ───────────────────────────
function launchSearchTool(cookieMetadata, searchHistory) {
  const existingHost = document.getElementById('unifiedSearchHost');
  if (existingHost) { existingHost.style.zIndex = '2147483647'; return; }

  (function () {
    const host = document.createElement('div');
    host.id = 'unifiedSearchHost';
    document.body.appendChild(host);
    const shadow = host.attachShadow({ mode: 'open' });

    // ── Styles ────────────────────────────────────────────────────────────────
    const style = document.createElement('style');
    style.textContent = `
    #searchUI {
      position: fixed; top: 20px; right: 20px;
      width: 80%; max-width: 1200px;
      height: 65vh; min-height: 420px; max-height: calc(100vh - 40px);
      background: white; border: 1px solid #ccc; border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.2); font-family: sans-serif;
      z-index: 2147483647; display: flex; flex-direction: column;
    }
    header {
      background: #333; color: white; padding: 8px 14px; font-size: 16px;
      display: flex; justify-content: space-between; align-items: center;
      border-radius: 8px 8px 0 0; white-space: nowrap; gap: 8px;
    }
    header .panel-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    header span { cursor: pointer; }
    .tabs { display: flex; border-bottom: 1px solid #ccc; }
    .tab {
      flex: 1; padding: 10px; text-align: center; cursor: pointer;
      background: #f9f9f9; border-right: 1px solid #ccc; position: relative;
      font-size: 13px;
    }
    .tab:last-child { border-right: none; }
    .tab.active { background: white; font-weight: bold; }
    .tab-content { display: none; padding: 24px; flex: 1; overflow: hidden; flex-direction: column; }
    .tab-content.active { display: flex; }
    form { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 8px; }
    input, select, button { padding: 8px; font-size: 14px; border-radius: 4px; }
    input, select { border: 1px solid #ccc; flex: 1; }
    button { background: #007bff; color: white; border: none; cursor: pointer; }
    button:hover { background: #0056b3; }
    button.export { background: #28a745; }
    button.export:hover { background: #218838; }
    button.danger { background: #dc3545; }
    button.danger:hover { background: #b02a37; }
    button:disabled { background: #ccc; cursor: not-allowed; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { padding: 8px; border-bottom: 1px solid #ddd; text-align: left; vertical-align: top; }
    th { background: #f1f1f1; position: sticky; top: 0; z-index: 1; font-weight: 600; }
    .truncate, .truncate-short, .truncate-long {
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      text-align: left; direction: ltr;
    }
    .truncate { max-width: 200px; }
    .truncate-short { max-width: 150px; }
    .truncate-long { max-width: 300px; }
    .action-icon {
      color: #007bff; cursor: pointer; margin-right: 8px; padding: 4px;
      border-radius: 4px; transition: all 0.2s; display: inline-block;
      font-size: 14px; text-decoration: none; position: relative;
    }
    .action-icon:hover { background-color: #e7f3ff; color: #0056b3; transform: scale(1.1); }
    #ds-floating-tooltip {
      position: fixed; background: #333; color: white;
      padding: 4px 8px; border-radius: 4px; font-size: 12px;
      white-space: nowrap; z-index: 2147483647; pointer-events: none;
      display: none;
    }
    #ds-floating-tooltip::after {
      content: ''; position: absolute; top: 100%; left: 50%;
      transform: translateX(-50%); border: 4px solid transparent;
      border-top-color: #333;
    }
    .action-btn, .ds-copy, .ds-pathcopy, .ds-explore, .ds-expand, .copy-code {
      color: #007bff; cursor: pointer; margin-right: 6px; padding: 2px 6px;
      border-radius: 4px; transition: background-color 0.2s, color 0.2s; display: inline-block;
    }
    .action-btn:hover, .ds-copy:hover, .ds-pathcopy:hover,
    .ds-explore:hover, .ds-expand:hover, .copy-code:hover {
      background-color: #e7f3ff; color: #0056b3;
    }
    .ds-expand::before { content: '\\25B6'; margin-right: 4px; }
    .ds-expand.expanded::before { content: '\\25BC'; }
    .loader {
      border: 4px solid #f3f3f3; border-top: 4px solid #3498db;
      border-radius: 50%; width: 24px; height: 24px;
      animation: spin 1s linear infinite; display: none; margin: 0 auto;
    }
    @keyframes spin { 0%{transform:rotate(0);}100%{transform:rotate(360deg);} }
    .search-status { text-align: center; margin: 8px; font-style: italic; color: #666; }
    .search-results { flex: 1; overflow-y: auto; min-height: 0; border: 1px solid #eee; border-radius: 4px; }

    /* History chips */
    .history-bar { display: none; align-items: center; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; font-size: 12px; }
    .history-label { color: #888; }
    .history-chip {
      background: #f0f0f0; border: 1px solid #ddd; border-radius: 12px;
      padding: 2px 10px; cursor: pointer; color: #444; transition: background 0.15s;
    }
    .history-chip:hover { background: #ddd; }

    /* Filter bar */
    .filter-bar { display: none; align-items: center; gap: 8px; margin-bottom: 8px; }
    .filter-bar input { flex: 1; min-width: 0; }
    .filter-clear { flex: none; background: #6c757d; color: white; border: none; padding: 6px 10px; border-radius: 4px; cursor: pointer; font-size: 14px; }
    .filter-clear:hover { background: #5a6268; }
    .filter-count { font-size: 12px; color: #666; white-space: nowrap; flex: none; }

    /* Type badge — objects are clickable to explore */
    .type-obj {
      color: #007bff; cursor: pointer; border-bottom: 1px dotted #007bff; font-weight: 500;
    }
    .type-obj:hover { color: #0056b3; }

    /* Sub-detail rows (decode / cookie metadata) */
    .sub-row td { background: #f8f9fa; }
    .sub-detail { padding: 8px 12px; border-left: 3px solid #007bff; font-size: 12px; }
    .sub-detail pre { margin: 4px 0; white-space: pre-wrap; word-break: break-all; font-family: monospace; max-height: 200px; overflow-y: auto; }
    .meta-grid { display: grid; grid-template-columns: 110px 1fr; gap: 3px 12px; }
    .meta-label { color: #888; }
    .meta-flag { display: inline-block; background: #e7f3ff; color: #0056b3; border-radius: 3px; padding: 1px 5px; margin-right: 4px; font-size: 11px; }

    /* Monitor tab */
    .monitor-controls { display: flex; gap: 8px; align-items: center; margin-bottom: 8px; flex-wrap: wrap; }
    .monitor-status-text { font-size: 13px; color: #666; }
    .monitor-log {
      flex: 1; min-height: 0; overflow-y: auto; font-family: monospace; font-size: 12px;
      border: 1px solid #333; border-radius: 4px; background: #1e1e1e; color: #d4d4d4;
    }
    .monitor-event { border-bottom: 1px solid #2d2d2d; padding: 6px 10px; }
    .monitor-event:hover { background: #252525; }
    .monitor-time { color: #6a9955; margin-right: 8px; }
    .monitor-event-type { color: #9cdcfe; font-weight: bold; margin-right: 6px; }
    .monitor-event pre { margin: 4px 0 0 0; white-space: pre-wrap; word-break: break-all; color: #ce9178; }
    .monitor-badge {
      position: absolute; top: 3px; right: 3px;
      background: #dc3545; color: white; border-radius: 10px;
      font-size: 10px; padding: 1px 5px; font-weight: bold; display: none;
    }

    /* Column widths */
    #ss-results table th:nth-child(1), #ss-results table td:nth-child(1) { width: 110px; }
    #ss-results table th:nth-child(2), #ss-results table td:nth-child(2) { width: 170px; }
    #ss-results table th:nth-child(4), #ss-results table td:nth-child(4) { width: 130px; min-width: 130px; text-align: center; }
    #ds-results table th:nth-child(1), #ds-results table td:nth-child(1) { width: 40%; }
    #ds-results table th:nth-child(2), #ds-results table td:nth-child(2) { width: 80px; }
    #ds-results table th:nth-child(3), #ds-results table td:nth-child(3) { width: 35%; }
    #ds-results table th:nth-child(4), #ds-results table td:nth-child(4) { width: 120px; text-align: center; }
    tr.highlighted { background-color: #ffff99; }
    `;
    shadow.appendChild(style);

    const winCtrlStyle = document.createElement('style');
    winCtrlStyle.textContent = `
    .window-controls { display: flex; align-items: center; gap: 4px; }
    .window-controls span {
      cursor: pointer; padding: 0 8px; border-radius: 4px;
      font-size: 18px; line-height: 32px; height: 32px;
      display: inline-flex; align-items: center; justify-content: center;
      min-width: 32px; color: white; user-select: none; font-family: system-ui, sans-serif;
    }
    .window-controls span:hover { background: rgba(255,255,255,0.18); }
    #close:hover { background: rgba(220,53,69,0.7) !important; }
    #searchUI.minimized { width: 350px; max-width: 350px; height: auto; min-height: 0; }
    #searchUI.minimized .tabs, #searchUI.minimized .tab-content, #searchUI.minimized .panel-footer { display: none !important; }
    #searchUI.maximized { top: 0; right: 0; width: 100vw; height: 100vh; max-width: none; max-height: none; border-radius: 0; }
    `;
    shadow.appendChild(winCtrlStyle);

    // ── HTML ──────────────────────────────────────────────────────────────────
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
    <div id="searchUI">
      <header>
        <div class="panel-title">🔍 Deep Search</div>
        <div class="window-controls">
          <span id="minimize" title="Minimize" role="button" tabindex="0">&#9662;</span>
          <span id="maximize" title="Maximize" role="button" tabindex="0">&#8862;</span>
          <span id="close" role="button" tabindex="0" title="Close">&#10005;</span>
        </div>
      </header>
      <div class="tabs">
        <div class="tab active" data-tab="deep">Data Layer</div>
        <div class="tab" data-tab="storage">Storage</div>
        <div class="tab" data-tab="dom">DOM</div>
        <div class="tab" data-tab="monitor">Monitor<span class="monitor-badge" id="monitor-badge"></span></div>
      </div>
      <div id="deep" class="tab-content active"></div>
      <div id="storage" class="tab-content"></div>
      <div id="dom" class="tab-content"></div>
      <div id="monitor" class="tab-content"></div>
      <div class="panel-footer" style="font-size:12px;opacity:0.8;margin-top:2px;margin-left:10px;">© Andrzej Marczewski 2025 | <a href="https://marczewski.me.uk/deepsearch" target="_blank" style="color:#007bff;text-decoration:none;">marczewski.me.uk/deepsearch</a></div>
    </div>
    `;
    shadow.appendChild(wrapper);

    // ── Floating tooltip (position:fixed, appended outside any overflow/clip ancestor) ──
    const floatingTooltip = document.createElement('div');
    floatingTooltip.id = 'ds-floating-tooltip';
    shadow.appendChild(floatingTooltip);

    let tooltipTarget = null;
    const showFloatingTooltip = el => {
      const text = el.getAttribute('title');
      if (!text) return;
      tooltipTarget = el;
      el.dataset.dsTitle = text;
      el.removeAttribute('title'); // suppress native tooltip so only the floating one shows
      floatingTooltip.textContent = text;
      floatingTooltip.style.display = 'block';
      positionFloatingTooltip(el);
    };
    const positionFloatingTooltip = el => {
      const rect = el.getBoundingClientRect();
      const tipRect = floatingTooltip.getBoundingClientRect();
      let left = rect.left + rect.width / 2 - tipRect.width / 2;
      left = Math.max(4, Math.min(left, window.innerWidth - tipRect.width - 4));
      let top = rect.top - tipRect.height - 6;
      if (top < 4) top = rect.bottom + 6; // flip below if no room above
      floatingTooltip.style.left = `${left}px`;
      floatingTooltip.style.top = `${top}px`;
    };
    const hideFloatingTooltip = () => {
      if (tooltipTarget && tooltipTarget.dataset.dsTitle) {
        tooltipTarget.setAttribute('title', tooltipTarget.dataset.dsTitle);
        delete tooltipTarget.dataset.dsTitle;
      }
      tooltipTarget = null;
      floatingTooltip.style.display = 'none';
    };
    shadow.addEventListener('mouseover', e => {
      const el = e.target.closest('[title]');
      if (!el || el === tooltipTarget) return;
      if (tooltipTarget) hideFloatingTooltip();
      showFloatingTooltip(el);
    });
    shadow.addEventListener('mouseout', e => {
      if (!tooltipTarget) return;
      if (e.target.closest('[title], [data-ds-title]') === tooltipTarget &&
          !tooltipTarget.contains(e.relatedTarget)) hideFloatingTooltip();
    });
    shadow.addEventListener('scroll', () => { if (tooltipTarget) positionFloatingTooltip(tooltipTarget); }, true);

    // ── Drag ──────────────────────────────────────────────────────────────────
    const searchUI = shadow.getElementById('searchUI');
    const headerEl = searchUI.querySelector('header');
    let isDragging = false, startX, startY;
    let savedLeft = 'auto', savedTop = 'auto';

    const onMouseDown = e => {
      if (e.target.closest('.window-controls') || searchUI.classList.contains('maximized') || e.button !== 0) return;
      isDragging = true;
      const rect = searchUI.getBoundingClientRect();
      startX = e.clientX - rect.left; startY = e.clientY - rect.top;
      document.body.style.userSelect = 'none';
      headerEl.style.cursor = 'grabbing';
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
      e.preventDefault();
    };
    const onMouseMove = e => {
      if (!isDragging) return;
      searchUI.style.left = `${e.clientX - startX}px`;
      searchUI.style.top = `${e.clientY - startY}px`;
      searchUI.style.right = 'auto';
    };
    const onMouseUp = () => {
      if (!isDragging) return;
      isDragging = false;
      document.body.style.userSelect = '';
      headerEl.style.cursor = 'move';
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
    headerEl.style.cursor = 'move';
    headerEl.addEventListener('mousedown', onMouseDown);
    headerEl.ondragstart = () => false;

    const shieldedPanelEvents = [
      'click', 'dblclick', 'mousedown', 'mouseup', 'pointerdown', 'pointerup',
      'keydown', 'keypress', 'keyup', 'beforeinput', 'input', 'paste', 'copy',
      'cut', 'compositionstart', 'compositionupdate', 'compositionend', 'wheel',
      'submit', 'change', 'focusin', 'focusout'
    ];
    const shieldPanelEvent = e => {
      if (e.composedPath().includes(searchUI)) e.stopPropagation();
    };
    const isEditableTextInput = el => el instanceof HTMLInputElement &&
      !el.disabled && !el.readOnly &&
      ['email', 'password', 'search', 'tel', 'text', 'url'].includes(el.type);
    const dispatchTextInput = (input, inputType, data = null) => {
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType, data }));
    };
    const repairCancelledTextInput = e => {
      if (!e.defaultPrevented || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
      const input = e.target;
      if (!isEditableTextInput(input)) return;
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? input.value.length;

      if (e.key.length === 1) {
        input.setRangeText(e.key, start, end, 'end');
        dispatchTextInput(input, 'insertText', e.key);
      } else if (e.key === 'Backspace' && (start > 0 || start !== end)) {
        input.setRangeText('', start === end ? start - 1 : start, end, 'end');
        dispatchTextInput(input, 'deleteContentBackward');
      } else if (e.key === 'Delete' && (start < input.value.length || start !== end)) {
        input.setRangeText('', start, start === end ? end + 1 : end, 'end');
        dispatchTextInput(input, 'deleteContentForward');
      } else if (e.key === 'Enter') {
        input.form?.requestSubmit();
      }
    };
    const repairCancelledPaste = e => {
      if (!e.defaultPrevented) return;
      const input = e.target;
      if (!isEditableTextInput(input)) return;
      const text = e.clipboardData?.getData('text');
      if (!text) return;
      input.setRangeText(text, input.selectionStart ?? input.value.length, input.selectionEnd ?? input.value.length, 'end');
      dispatchTextInput(input, 'insertFromPaste', text);
    };
    searchUI.addEventListener('keydown', repairCancelledTextInput);
    searchUI.addEventListener('paste', repairCancelledPaste);
    shieldedPanelEvents.forEach(type => searchUI.addEventListener(type, shieldPanelEvent));

    // ── Utilities ─────────────────────────────────────────────────────────────
    const $ = id => shadow.getElementById(id);
    const escapeHTML = str => str ? str.replace(/[&<>'"]/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c])) : '';
    const safeStringify = (obj, space = 2) => {
      const seen = new WeakSet();
      return JSON.stringify(obj, (k, v) => {
        if (typeof v === 'object' && v !== null) { if (seen.has(v)) return '[Circular]'; seen.add(v); }
        return v;
      }, space);
    };
    const copyText = t => navigator.clipboard.writeText(t);
    const hasNonVarChars = name => typeof name !== 'string' || /[^A-Za-z0-9_$]/.test(name);
    const escapeRegExp = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    function updateSearchStatus(id, msg) {
      const el = shadow.getElementById(id);
      if (el) el.textContent = msg;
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
    function makeCodeSnippet(r) {
      if (r.location === 'Cookie') return `document.cookie.split('; ').find(c => c.startsWith("${r.key}="))?.split('=').slice(1).join('=')`;
      if (r.location === 'localStorage') return `localStorage.getItem("${r.key}")`;
      if (r.location === 'sessionStorage') return `sessionStorage.getItem("${r.key}")`;
      return '';
    }
    function makeDataLayerCodeSnippet(path) { return path.replace(/^window\./, '') || 'window'; }

    // ── Search History ────────────────────────────────────────────────────────
    const localHistory = {
      deep:    (searchHistory.deep    || []).slice(),
      storage: (searchHistory.storage || []).slice(),
      dom:     (searchHistory.dom     || []).slice()
    };

    function pushHistory(tabKey, term) {
      const arr = localHistory[tabKey] || [];
      localHistory[tabKey] = [term, ...arr.filter(t => t !== term)].slice(0, 5);
      document.dispatchEvent(new CustomEvent('__deepSearch_saveHistory', {
        detail: { tab: tabKey, terms: localHistory[tabKey] }
      }));
      renderHistoryChips(tabKey);
    }

    function renderHistoryChips(tabKey) {
      const bar = shadow.getElementById(tabKey + '-history');
      if (!bar) return;
      const terms = localHistory[tabKey] || [];
      if (!terms.length) { bar.style.display = 'none'; return; }
      bar.style.display = 'flex';
      bar.innerHTML = `<span class="history-label">Recent:</span>` +
        terms.map(t => `<span class="history-chip" data-term="${escapeHTML(t)}">${escapeHTML(t)}</span>`).join('');
      bar.querySelectorAll('.history-chip').forEach(chip => {
        chip.onclick = () => {
          const inputMap = { deep: 'ds-term', storage: 'ss-term', dom: 'dom-term' };
          const input = shadow.getElementById(inputMap[tabKey]);
          if (input) { input.value = chip.dataset.term; input.closest('form').requestSubmit(); }
        };
      });
    }

    // ── Filter-Within-Results ─────────────────────────────────────────────────
    function setupFilter(filterInputId, countId, resultsContainerId) {
      const filterInput = shadow.getElementById(filterInputId);
      if (!filterInput) return;
      filterInput.addEventListener('input', () => {
        const term = filterInput.value.toLowerCase();
        const rows = shadow.getElementById(resultsContainerId)
          ?.querySelectorAll('tbody tr:not(.sub-row)') || [];
        let visible = 0;
        rows.forEach(row => {
          const show = !term || row.textContent.toLowerCase().includes(term);
          row.style.display = show ? '' : 'none';
          if (show) visible++;
        });
        const countEl = shadow.getElementById(countId);
        if (countEl) countEl.textContent = term ? `${visible} of ${rows.length}` : '';
      });
      const bar = filterInput.closest('.filter-bar');
      if (bar) {
        bar.querySelector('.filter-clear').onclick = () => {
          filterInput.value = '';
          filterInput.dispatchEvent(new Event('input'));
        };
      }
    }

    function showFilterBar(prefix) {
      const bar = shadow.getElementById(prefix + '-filter-bar');
      if (bar) bar.style.display = 'flex';
    }

    // ── Tabs ──────────────────────────────────────────────────────────────────
    shadow.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        shadow.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        shadow.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        tab.classList.add('active');
        $(tab.dataset.tab).classList.add('active');
        if (tab.dataset.tab === 'monitor') {
          const badge = $('monitor-badge');
          if (badge) { badge.style.display = 'none'; badge.textContent = ''; }
        }
      });
    });

    $('close').onclick = () => {
      if (window.__deepSearchCleanup) window.__deepSearchCleanup();
      host.remove();
    };

    // ── Minimize / Maximize ───────────────────────────────────────────────────
    const searchUIEl = shadow.getElementById('searchUI');
    const minimizeBtn = $('minimize');
    const maximizeBtn = $('maximize');
    let isMinimized = false, isMaximized = false;

    function ensureOnScreen(el, sl, st) {
      const vw = window.innerWidth, vh = window.innerHeight;
      const pw = el.offsetWidth || 800, ph = el.offsetHeight || 600;
      let left = parseInt(sl) || (vw - pw) / 2;
      let top  = parseInt(st) || (vh - ph) / 2;
      return {
        left: Math.min(Math.max(left, -pw + 100), vw - 100),
        top:  Math.min(Math.max(top, 0), vh - 100)
      };
    }

    const setMaxBtn = () => {
      // ⊞ = maximize (box+plus), ⊟ = restore (box+minus)
      maximizeBtn.textContent = isMaximized ? '⊟' : '⊞';
      maximizeBtn.title = isMaximized ? 'Restore' : 'Maximize';
    };
    const setMinBtn = () => {
      // ▾ = minimize (collapse), ▴ = restore (expand)
      minimizeBtn.textContent = isMinimized ? '▴' : '▾';
      minimizeBtn.title = isMinimized ? 'Restore' : 'Minimize';
    };
    setMinBtn(); setMaxBtn();

    minimizeBtn.onclick = () => {
      isMinimized = !isMinimized;
      if (isMinimized) {
        savedLeft = searchUIEl.style.left; savedTop = searchUIEl.style.top;
        isMaximized = false;
        searchUIEl.classList.remove('maximized');
        searchUIEl.classList.add('minimized');
        setMaxBtn();
      } else {
        searchUIEl.classList.remove('minimized');
        const pos = ensureOnScreen(searchUIEl, savedLeft, savedTop);
        searchUIEl.style.left = `${pos.left}px`;
        searchUIEl.style.top = `${pos.top}px`;
        searchUIEl.style.right = 'auto';
      }
      setMinBtn(); setMaxBtn();
    };

    maximizeBtn.onclick = () => {
      if (isMaximized) {
        isMaximized = false;
        searchUIEl.classList.remove('maximized');
        const pos = ensureOnScreen(searchUIEl, savedLeft, savedTop);
        searchUIEl.style.left = `${pos.left}px`;
        searchUIEl.style.top = `${pos.top}px`;
        searchUIEl.style.right = 'auto';
      } else {
        savedLeft = searchUIEl.style.left; savedTop = searchUIEl.style.top;
        searchUIEl.style.left = ''; searchUIEl.style.top = ''; searchUIEl.style.right = '';
        isMinimized = false;
        searchUIEl.classList.remove('minimized');
        isMaximized = true;
        searchUIEl.classList.add('maximized');
      }
      setMinBtn(); setMaxBtn();
    };

    [minimizeBtn, maximizeBtn, $('close')].forEach(btn => {
      if (!btn) return;
      btn.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); btn.click(); }
      });
    });

    function minimizeUI() {
      isMinimized = true; isMaximized = false;
      searchUIEl.classList.remove('maximized');
      searchUIEl.classList.add('minimized');
      setMinBtn(); setMaxBtn();
    }

    // ── Tab content HTML ──────────────────────────────────────────────────────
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
        <option value="5">Depth 5</option>
        <option value="10" selected>Depth 10</option>
        <option value="20">Depth 20</option>
      </select>
      <button type="submit">Search</button>
      <button type="button" id="ds-stop" class="danger" style="display:none;">Stop</button>
      <button type="button" id="ds-export-json" class="export" disabled>Export JSON</button>
      <button type="button" id="ds-export-csv" class="export" disabled>Export CSV</button>
    </form>
    <div class="history-bar" id="deep-history"></div>
    <div id="ds-context" style="display:none;background:#f0f8ff;border:1px solid #007bff;border-radius:4px;padding:8px;margin:4px 0;font-size:13px;">
      <strong>Exploring:</strong> <span id="ds-context-path"></span>
      <button type="button" id="ds-reset" style="background:#6c757d;color:white;border:none;padding:4px 8px;margin-left:10px;border-radius:3px;font-size:12px;cursor:pointer;">Back to Search</button>
    </div>
    <div class="filter-bar" id="ds-filter-bar">
      <input type="text" id="ds-filter" placeholder="Filter results..." />
      <button class="filter-clear" title="Clear filter">×</button>
      <span class="filter-count" id="ds-filter-count"></span>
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
    <div class="history-bar" id="storage-history"></div>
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
      <button type="button" id="dom-stop" class="danger" style="display:none;">Stop</button>
      <button type="button" id="dom-export-json" class="export" disabled>Export JSON</button>
      <button type="button" id="dom-export-csv" class="export" disabled>Export CSV</button>
    </form>
    <div class="history-bar" id="dom-history"></div>
    <div class="filter-bar" id="dom-filter-bar">
      <input type="text" id="dom-filter" placeholder="Filter results..." />
      <button class="filter-clear" title="Clear filter">×</button>
      <span class="filter-count" id="dom-filter-count"></span>
    </div>
    <div class="loader" id="dom-loader"></div>
    <div id="dom-status" class="search-status"></div>
    <div id="dom-results" class="search-results"></div>
    `;

    $('monitor').innerHTML = `
    <div class="monitor-controls">
      <button id="mon-start" type="button">▶ Start Monitoring</button>
      <button id="mon-stop" type="button" class="danger" disabled>■ Stop</button>
      <button id="mon-clear" type="button" style="background:#6c757d;" disabled>Clear</button>
      <span class="monitor-status-text" id="mon-status">Idle — click Start to capture dataLayer.push() events in real time</span>
    </div>
    <div class="monitor-log" id="monitor-log">
      <div id="monitor-placeholder" style="padding:12px;color:#6a9955;font-family:sans-serif;font-size:13px;">No events yet. Start monitoring, then interact with the page.</div>
    </div>
    `;

    // ── Initialize history chips and filters ──────────────────────────────────
    renderHistoryChips('deep');
    renderHistoryChips('storage');
    renderHistoryChips('dom');
    setupFilter('ds-filter', 'ds-filter-count', 'ds-results');
    setupFilter('dom-filter', 'dom-filter-count', 'dom-results');
    setTimeout(() => $('ds-term')?.focus(), 0);

    // ── Storage Search ────────────────────────────────────────────────────────
    function storageSearch(term, mode, matchType) {
      const results = [];
      const isMatch = s => s != null && (matchType === 'full'
        ? s.toLowerCase() === term.toLowerCase()
        : s.toLowerCase().includes(term.toLowerCase()));

      document.cookie.split(';').forEach(c => {
        const [k, ...rest] = c.split('=');
        const key = k.trim(), val = rest.join('=').trim();
        if ((mode === 'both' && (isMatch(key) || isMatch(val))) || (mode === 'key' && isMatch(key)) || (mode === 'value' && isMatch(val)))
          results.push({ location: 'Cookie', key, value: val });
      });
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i), val = localStorage.getItem(key);
        if ((mode === 'both' && (isMatch(key) || isMatch(val))) || (mode === 'key' && isMatch(key)) || (mode === 'value' && isMatch(val)))
          results.push({ location: 'localStorage', key, value: val });
      }
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i), val = sessionStorage.getItem(key);
        if ((mode === 'both' && (isMatch(key) || isMatch(val))) || (mode === 'key' && isMatch(key)) || (mode === 'value' && isMatch(val)))
          results.push({ location: 'sessionStorage', key, value: val });
      }
      return results;
    }

    function decodeStorageValue(raw) {
      try { return { type: 'json', content: safeStringify(JSON.parse(raw), 2) }; } catch (e) {}
      try {
        const decoded = atob(raw.replace(/\s/g, ''));
        if (!/[\x00-\x08\x0e-\x1f\x7f]/.test(decoded)) return { type: 'base64', content: decoded };
      } catch (e) {}
      return null;
    }

    function toggleSubRow(row, colSpan, contentFn) {
      if (row._subRow) { row._subRow.remove(); delete row._subRow; return; }
      const subRow = document.createElement('tr');
      subRow.className = 'sub-row';
      const td = document.createElement('td');
      td.colSpan = colSpan;
      td.innerHTML = contentFn();
      subRow.appendChild(td);
      row.after(subRow);
      row._subRow = subRow;
    }

    function renderStorageResults(results) {
      const container = $('ss-results');
      if (!results.length) { container.innerHTML = '<p style="padding:10px;color:#666;">No matches found.</p>'; return; }
      const table = document.createElement('table');
      table.innerHTML = createTableHeader(['Location', 'Key', 'Value', 'Actions']);
      const tbody = document.createElement('tbody');
      results.forEach(r => {
        const truncKey = r.key.length > 30 ? '...' + r.key.slice(-27) : r.key;
        const truncVal = r.value.length > 60 ? '...' + r.value.slice(-57) : r.value;
        const meta = r.location === 'Cookie' ? cookieMetadata[r.key] : null;
        const row = document.createElement('tr');
        row.innerHTML = `
          <td class="truncate-short" title="${escapeHTML(r.location)}">${escapeHTML(r.location)}</td>
          <td class="truncate" title="${escapeHTML(r.key)}">${escapeHTML(truncKey)}</td>
          <td class="truncate-long" title="${escapeHTML(r.value)}">${escapeHTML(truncVal)}</td>
          <td>
            <span class="action-icon copy-key" title="Copy Key">🔑</span>
            <span class="action-icon copy-val" title="Copy Value">📄</span>
            <span class="action-icon copy-code" title="Copy Code">💻</span>
            <span class="action-icon decode-val" title="Decode Value (JSON / Base64)">🔓</span>
            ${meta ? '<span class="action-icon show-meta" title="Cookie Details">🍪</span>' : ''}
          </td>`;
        row.querySelector('.copy-key').onclick = () => copyText(r.key);
        row.querySelector('.copy-val').onclick = () => copyText(r.value);
        row.querySelector('.copy-code').onclick = () => copyText(makeCodeSnippet(r));
        row.querySelector('.decode-val').onclick = () => toggleSubRow(row, 4, () => {
          const d = decodeStorageValue(r.value);
          if (!d) return '<div class="sub-detail"><em style="color:#666;">Value is not JSON or Base64-encoded.</em></div>';
          return `<div class="sub-detail"><strong>${d.type === 'json' ? 'Decoded JSON' : 'Base64 Decoded'}:</strong><pre>${escapeHTML(d.content)}</pre></div>`;
        });
        if (meta) {
          row.querySelector('.show-meta').onclick = () => toggleSubRow(row, 4, () => {
            const exp = meta.expirationDate
              ? new Date(meta.expirationDate * 1000).toLocaleString()
              : 'Session (no expiry)';
            const flags = [
              meta.httpOnly  && '<span class="meta-flag">HttpOnly</span>',
              meta.secure    && '<span class="meta-flag">Secure</span>',
              meta.sameSite  && `<span class="meta-flag">SameSite=${meta.sameSite}</span>`
            ].filter(Boolean).join('');
            return `<div class="sub-detail"><div class="meta-grid">
              <span class="meta-label">Domain</span><span>${escapeHTML(meta.domain || '')}</span>
              <span class="meta-label">Path</span><span>${escapeHTML(meta.path || '/')}</span>
              <span class="meta-label">Expires</span><span>${escapeHTML(exp)}</span>
              <span class="meta-label">Flags</span><span>${flags || '<em>none</em>'}</span>
            </div></div>`;
          });
        }
        tbody.appendChild(row);
      });
      table.appendChild(tbody);
      container.innerHTML = '';
      container.appendChild(table);
    }

    // ── Data Layer Search ─────────────────────────────────────────────────────
    let cancelSearch = false;
    let currentResults = [];
    let resultsTable = null;
    let lastRenderedIndex = 0;
    let originalResults = [];
    let isExploring = false;

    if (!window.__deepSearchTimers) window.__deepSearchTimers = [];

    window.__deepSearchCleanup = function () {
      cancelSearch = true;
      currentResults = [];
      resultsTable = null;
      lastRenderedIndex = 0;
      searchUI.removeEventListener('keydown', repairCancelledTextInput);
      searchUI.removeEventListener('paste', repairCancelledPaste);
      shieldedPanelEvents.forEach(type => searchUI.removeEventListener(type, shieldPanelEvent));
      if (window.__deepSearchTimers) {
        window.__deepSearchTimers.forEach(clearTimeout);
        window.__deepSearchTimers = [];
      }
      stopMonitor();
      delete window.__deepSearchCleanup;
      delete window.__deepSearchTimers;
    };

    function validateSearchForm(termId) {
      const term = shadow.getElementById(termId).value.trim();
      if (!term) { updateSearchStatus('ds-status', 'Please enter a search term'); return null; }
      return term;
    }

    async function dataLayerSearch(obj, searchTerm, onPartialUpdate, {
      charLimit = 1e8, maxDepth = 100,
      blacklist = ['constructor','prototype','__proto__','__ds_results',
        'webkitStorageInfo','webkitIndexedDB','webkitRequestFileSystem','webkitResolveLocalFileSystemURL',
        'chrome','safari','opera','moz','webkit','ms',
        'document','frames','parent','top','self','window',
        'HTMLElement','Element','Node','NodeList','HTMLCollection','HTMLDocument','DocumentFragment','Text','Comment',
        'navigator','screen','history','location','localStorage','sessionStorage',
        'performance','console','crypto','indexedDB','caches',
        'CSS2Properties','CSSStyleDeclaration','CSSRule','CSSRuleList',
        'WebGLRenderingContext','WebGL2RenderingContext','CanvasRenderingContext2D',
        'AudioContext','MediaStream','RTCPeerConnection',
        'jQuery','$','angular','React','Vue','Ember','Backbone','_','lodash','moment','Modernizr',
        'addEventListener','removeEventListener','setTimeout','setInterval','requestAnimationFrame','cancelAnimationFrame',
        'clientInformation','external','speechSynthesis','applicationCache'],
      maxResults = 1000, mode = 'both', matchType = 'partial'
    } = {}) {
      const results = [], visited = new Set();
      let totalChars = 0;
      const isMatch = t => typeof t === 'string' && (matchType === 'full'
        ? t.toLowerCase() === searchTerm.toLowerCase()
        : t.toLowerCase().includes(searchTerm.toLowerCase()));

      function stringValue(val) {
        try {
          if (val === null) return 'null';
          if (typeof val === 'string') return val;
          if (typeof val === 'function') return val.toString();
          if (typeof val === 'object') {
            const type = Object.prototype.toString.call(val);
            if (type === '[object Object]') { try { return JSON.stringify(val); } catch (e) {} }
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
            updateSearchStatus('ds-status', `Scanning: ${path} (depth ${depth}, queue ${queue.length})`);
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
              totalChars += valueStr.length;
              const keyMatches = isMatch(key), valMatches = isMatch(valueStr);
              const match = (mode === 'both' && (keyMatches || valMatches)) || (mode === 'key' && keyMatches) || (mode === 'value' && valMatches);
              if (match) results.push({ path: newPath, value, type: typeof value });
              if ((typeof value === 'object' || typeof value === 'function') && value !== null)
                queue.push({ current: value, path: newPath, depth: depth + 1 });
            }
          }
          if (cancelSearch) { updateSearchStatus('ds-status', 'Cancelled'); onPartialUpdate(results, true); resolve(); return; }
          onPartialUpdate(results, false);
          if (queue.length) {
            const timer = setTimeout(processBatch, 0);
            if (window.__deepSearchTimers) window.__deepSearchTimers.push(timer);
          } else { onPartialUpdate(results, true); resolve(); }
        }
        processBatch();
      });
      return results;
    }

    // ── Data Layer UI ─────────────────────────────────────────────────────────
    function initializeResultsTable() {
      const box = $('ds-results');
      box.innerHTML = '';
      resultsTable = document.createElement('table');
      resultsTable.innerHTML = createTableHeader(['Path', 'Type', 'Preview', 'Actions']) + '<tbody></tbody>';
      box.appendChild(resultsTable);
      lastRenderedIndex = 0;
    }

    function createResultRow(r, i) {
      const row = document.createElement('tr');
      const val = r.value, fullPath = r.path;
      const displayPath = fullPath.replace(/^window\.?/, '') || 'window';
      const isObj = typeof val === 'object' && val !== null;
      const preview = isObj ? '[Object]' : escapeHTML(String(val));
      const expandSpan = isObj ? '<span class="ds-expand" tabindex="0"></span>' : '';
      const truncPath = displayPath.length > 50 ? '...' + displayPath.slice(-47) : displayPath;
      const truncPreview = preview.length > 80 ? '...' + preview.slice(-77) : preview;

      // Object type is a clickable "explore" hint — a second entry point alongside 🔍
      const typeCell = isObj
        ? `<span class="type-obj" title="Click to explore this object">${r.type} ▷</span>`
        : r.type;

      row.innerHTML = `
        <td class="truncate-long" title="${escapeHTML(displayPath)}">${expandSpan}${escapeHTML(truncPath)}</td>
        <td class="truncate-short">${typeCell}</td>
        <td class="truncate-long" title="${preview}">${truncPreview}</td>
        <td>
          <span class="action-icon ds-pathcopy" title="Copy Path">📋</span>
          <span class="action-icon ds-copy" title="Copy Value">📄</span>
          <span class="action-icon copy-code" title="Copy Code">💻</span>
          ${isObj ? '<span class="action-icon ds-explore" title="Explore Object — drill into its properties">🔍</span>' : ''}
        </td>`;

      row.querySelector('.ds-copy').onclick = () => copyText(typeof val === 'string' ? val : safeStringify(val));
      row.querySelector('.ds-pathcopy').onclick = () => copyText(fullPath);
      row.querySelector('.copy-code').onclick = () => copyText(makeDataLayerCodeSnippet(fullPath));
      if (isObj) {
        const exploreFn = () => exploreObject(val, fullPath);
        row.querySelector('.ds-explore').onclick = exploreFn;
        row.querySelector('.type-obj').onclick = exploreFn;
        const expand = row.querySelector('.ds-expand');
        expand.addEventListener('click', () => { expand.classList.toggle('expanded'); toggleExpand(row, val, fullPath); });
      }
      return row;
    }

    function toggleExpand(row, obj, basePath) {
      const expand = row.querySelector('.ds-expand');
      if (expand.classList.contains('expanded')) {
        const subRow = document.createElement('tr');
        subRow.className = 'sub-row';
        const subTd = document.createElement('td');
        subTd.colSpan = 4;
        subTd.style.cssText = 'padding-left:20px;background:#f9f9f9;border-left:2px solid #007bff;';
        const subTable = document.createElement('table');
        subTable.style.width = '100%';
        const subTbody = document.createElement('tbody');
        let idx = 1;
        for (const key in obj) {
          if (Object.prototype.hasOwnProperty.call(obj, key)) {
            const subR = { path: `${basePath}.${key}`, value: obj[key], type: typeof obj[key] };
            subTbody.appendChild(createResultRow(subR, idx++));
          }
        }
        subTable.appendChild(subTbody);
        subTd.appendChild(subTable);
        subRow.appendChild(subTd);
        row.after(subRow);
        row.expandedSubRow = subRow;
      } else if (row.expandedSubRow) {
        row.expandedSubRow.remove();
        delete row.expandedSubRow;
      }
    }

    function scoreResult(r, searchTerm) {
      const lterm = searchTerm.toLowerCase();
      // Leaf key: last segment after . or [
      const leafMatch = r.path.match(/[.\[]([^.\[]+?)(?:\])?$/);
      const leafKey = leafMatch ? leafMatch[1].replace(/['"]/g, '').toLowerCase() : '';
      const depth = (r.path.match(/[.\[]/g) || []).length;
      let score = 0;
      if (leafKey === lterm) score += 100;
      else if (leafKey.startsWith(lterm)) score += 70;
      else if (leafKey.includes(lterm)) score += 40;
      const valueStr = typeof r.value === 'string' ? r.value.toLowerCase()
        : (typeof r.value === 'number' || typeof r.value === 'boolean') ? String(r.value) : '';
      if (valueStr) {
        if (valueStr === lterm) score += 60;
        else if (valueStr.startsWith(lterm)) score += 30;
        else if (valueStr.includes(lterm)) score += 15;
      }
      score -= depth * 3;
      return score;
    }

    function appendResults(newResults, isFinal) {
      if (!resultsTable) return;
      if (isFinal && newResults.length) {
        // On completion, sort by relevance and re-render the whole table cleanly
        const term = $('ds-term').value.trim();
        const sorted = [...newResults].sort((a, b) => scoreResult(b, term) - scoreResult(a, term));
        const tbody = resultsTable.querySelector('tbody');
        tbody.innerHTML = '';
        sorted.forEach((r, i) => tbody.appendChild(createResultRow(r, i)));
        lastRenderedIndex = sorted.length;
        // Keep currentResults in sorted order so exports reflect it
        currentResults.length = 0;
        sorted.forEach(r => currentResults.push(r));
        $('ds-export-json').disabled = false;
        $('ds-export-csv').disabled = false;
      } else {
        const tbody = resultsTable.querySelector('tbody');
        newResults.slice(lastRenderedIndex).forEach((r, i) => tbody.appendChild(createResultRow(r, lastRenderedIndex + i)));
        lastRenderedIndex = newResults.length;
        if (isFinal) {
          $('ds-export-json').disabled = !newResults.length;
          $('ds-export-csv').disabled = !newResults.length;
        }
      }
    }

    async function exploreObject(obj, basePath) {
      const loader = $('ds-loader');
      loader.style.display = 'block';
      cancelSearch = false;
      updateSearchStatus('ds-status', 'Exploring...');
      if (!isExploring) { originalResults = [...currentResults]; isExploring = true; }
      $('ds-context').style.display = 'block';
      $('ds-context-path').textContent = basePath.replace(/^window\.?/, '') || 'window';
      try {
        const term = $('ds-term').value.trim();
        const { mode, matchType } = getFormValues('ds');
        const maxDepth = parseInt($('ds-depth').value, 10);
        const res = await dataLayerSearch(obj, term, () => {}, { mode, matchType, maxDepth });
        currentResults = res.map(r => {
          const rel = r.path.replace(/^window\.?/, '');
          return { ...r, path: rel ? basePath + '.' + rel : basePath };
        });
        initializeResultsTable();
        appendResults(currentResults, true);
        updateSearchStatus('ds-status', `Found ${currentResults.length} results`);
      } finally { loader.style.display = 'none'; }
    }

    function resetToMainSearch() {
      if (isExploring && originalResults.length > 0) {
        currentResults = [...originalResults];
        initializeResultsTable();
        appendResults(currentResults, true);
      }
      isExploring = false; originalResults = [];
      $('ds-context').style.display = 'none';
    }

    // ── Export ────────────────────────────────────────────────────────────────
    function exportData(results, jsonMapper, csvHeaders, csvMapper, baseName, format) {
      if (!results.length) return;
      let content, mimeType;
      if (format === 'json') {
        content = JSON.stringify(results.map(jsonMapper), null, 2);
        mimeType = 'application/json';
      } else {
        content = [csvHeaders, ...results.map(csvMapper)]
          .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
          .join('\n');
        mimeType = 'text/csv';
      }
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${baseName}-${format === 'json' ? 'results.json' : 'results.csv'}`;
      a.click();
      URL.revokeObjectURL(url);
    }

    function exportResults(format) {
      exportData(currentResults,
        r => ({ path: r.path, type: r.type, value: typeof r.value === 'object' ? safeStringify(r.value) : r.value }),
        ['Path', 'Type', 'Value'],
        r => [r.path, r.type, typeof r.value === 'object' ? safeStringify(r.value) : String(r.value)],
        'data-layer-search', format);
    }

    // ── Data Layer Event Handlers ─────────────────────────────────────────────
    $('ds-form').onsubmit = async e => {
      e.preventDefault();
      const term = validateSearchForm('ds-term');
      if (!term) return;
      pushHistory('deep', term);
      isExploring = false; originalResults = [];
      $('ds-context').style.display = 'none';
      const loader = $('ds-loader');
      loader.style.display = 'block';
      $('ds-stop').style.display = 'inline-block';
      cancelSearch = false;
      initializeResultsTable();
      try {
        const { mode, matchType } = getFormValues('ds');
        const maxDepth = parseInt($('ds-depth').value, 10);
        currentResults = await dataLayerSearch(window, term, (partial, isFinal) => {
          appendResults(partial, isFinal);
          if (isFinal) {
            updateSearchStatus('ds-status', `Found ${partial.length} results`);
            if (partial.length) showFilterBar('ds');
          }
        }, { mode, matchType, maxDepth });
      } finally {
        loader.style.display = 'none';
        $('ds-stop').style.display = 'none';
      }
    };

    $('ds-stop').onclick = () => { cancelSearch = true; $('ds-stop').style.display = 'none'; };
    $('ds-reset').onclick = resetToMainSearch;
    $('ds-export-json').onclick = () => exportResults('json');
    $('ds-export-csv').onclick = () => exportResults('csv');

    // ── Storage Event Handlers ────────────────────────────────────────────────
    $('ss-form').onsubmit = e => {
      e.preventDefault();
      const term = $('ss-term').value.trim();
      if (!term) return;
      pushHistory('storage', term);
      const { mode, matchType } = getFormValues('ss');
      $('ss-status').textContent = 'Searching storage...';
      const results = storageSearch(term, mode, matchType);
      renderStorageResults(results);
      $('ss-status').textContent = results.length ? `Found ${results.length} matches` : 'No matches found';
    };

    // ── DOM Search ────────────────────────────────────────────────────────────
    let cancelDomSearch = false;
    let domResults = [];

    function getUniqueSelector(el) {
      const path = [];
      while (el && el.nodeType === 1 && el !== document.documentElement) {
        let sel = el.tagName.toLowerCase();
        if (el.id) { sel += '#' + el.id; path.unshift(sel); break; }
        if (el.className) {
          sel += el.className.trim().split(/\s+/).filter(c => c).map(c => '.' + CSS.escape(c)).join('');
        }
        let nth = 1, sib = el;
        while (sib = sib.previousElementSibling) nth++;
        if (nth !== 1) sel += `:nth-child(${nth})`;
        path.unshift(sel);
        el = el.parentElement;
      }
      return path.join(' > ');
    }

    async function domSearch(searchTerm, onPartialUpdate, { mode = 'both', matchType = 'partial', maxDepth = 5 } = {}) {
      const results = [], seen = new Set();
      const isMatch = t => {
        if (typeof t !== 'string') return false;
        if (matchType === 'full') return t.toLowerCase() === searchTerm.toLowerCase();
        if (matchType === 'word') return new RegExp('\\b' + escapeRegExp(searchTerm) + '\\b', 'i').test(t);
        return t.toLowerCase().includes(searchTerm.toLowerCase());
      };

      async function searchSubtree(root, currentDepth = 0) {
        if (currentDepth > maxDepth || cancelDomSearch) return;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
        let node, batch = 0;
        while ((node = walker.nextNode()) && !cancelDomSearch) {
          if (node.nodeType === Node.TEXT_NODE) {
            const value = node.textContent.trim();
            if ((mode === 'text' || mode === 'both') && isMatch(value)) {
              const parent = node.parentElement;
              if (parent && parent.id !== 'unifiedSearchHost') {
                const selector = getUniqueSelector(parent);
                if (!seen.has(selector)) { seen.add(selector); results.push({ selector, tag: parent.tagName.toLowerCase(), value }); }
              }
            }
          } else if (node.nodeType === Node.ELEMENT_NODE) {
            if (node.id === 'unifiedSearchHost') continue;
            let value = node.value !== undefined ? node.value : '';
            ['aria-label', 'title', 'alt', 'placeholder', 'data-text'].forEach(attr => {
              const v = node.getAttribute(attr);
              if (v) value += ' ' + v.trim();
            });
            try {
              const bc = window.getComputedStyle(node, '::before').getPropertyValue('content');
              if (bc && bc !== 'none') value += ' ' + bc.replace(/['"]/g, '').trim();
              const ac = window.getComputedStyle(node, '::after').getPropertyValue('content');
              if (ac && ac !== 'none') value += ' ' + ac.replace(/['"]/g, '').trim();
            } catch (e) {}
            const tagMatch = isMatch(node.tagName.toLowerCase());
            const valueMatch = isMatch(value);
            const matches = (mode === 'both' && (tagMatch || valueMatch)) || (mode === 'tag' && tagMatch) || (mode === 'text' && valueMatch);
            if (matches) {
              const selector = getUniqueSelector(node);
              if (!seen.has(selector)) { seen.add(selector); results.push({ selector, tag: node.tagName.toLowerCase(), value }); }
            }
            if (node.shadowRoot) await searchSubtree(node.shadowRoot, currentDepth + 1);
            if (node.tagName === 'IFRAME') {
              try {
                if (node.contentDocument && node.contentDocument.body)
                  await searchSubtree(node.contentDocument.body, currentDepth + 1);
              } catch (e) {}
            }
          }
          if (++batch % 50 === 0) { onPartialUpdate(results, false); await new Promise(r => setTimeout(r, 0)); }
        }
      }

      await searchSubtree(document.body);
      onPartialUpdate(results, true);
      return results;
    }

    function highlightText(el, term, matchType) {
      if (!term) return;
      let regex;
      if (matchType === 'full') regex = new RegExp('^' + escapeRegExp(term) + '$', 'gi');
      else if (matchType === 'word') regex = new RegExp('\\b' + escapeRegExp(term) + '\\b', 'gi');
      else regex = new RegExp(escapeRegExp(term), 'gi');

      function traverse(node) {
        if (node.nodeType === 3) {
          const text = node.textContent;
          let match, lastIdx = 0;
          const fragments = [];
          while ((match = regex.exec(text)) !== null) {
            fragments.push(document.createTextNode(text.slice(lastIdx, match.index)));
            const span = document.createElement('span');
            span.textContent = match[0];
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
            fragments.filter(f => f.tagName === 'SPAN').forEach(span => {
              setTimeout(() => { span.style.backgroundColor = 'transparent'; }, 0);
              setTimeout(() => { span.replaceWith(...span.childNodes); }, 5000);
            });
          }
          return;
        }
        if (node.nodeType === 1 && !['SCRIPT', 'STYLE'].includes(node.tagName))
          Array.from(node.childNodes).forEach(traverse);
      }
      traverse(el);
    }

    function renderDomResults(results) {
      const container = $('dom-results');
      if (!results.length) { container.innerHTML = '<p style="padding:10px;color:#666;">No matches found.</p>'; return; }
      const table = document.createElement('table');
      table.innerHTML = createTableHeader(['Tag', 'Selector', 'Value', 'Actions']);
      const tbody = document.createElement('tbody');
      results.forEach(r => {
        const truncSel = r.selector.length > 50 ? '...' + r.selector.slice(-47) : r.selector;
        const truncVal = r.value.length > 60 ? '...' + r.value.slice(-57) : r.value;
        const row = document.createElement('tr');
        row.innerHTML = `
          <td class="truncate-short" title="${escapeHTML(r.tag)}">${escapeHTML(r.tag)}</td>
          <td class="truncate-long" title="${escapeHTML(r.selector)}">${escapeHTML(truncSel)}</td>
          <td class="truncate-long" title="${escapeHTML(r.value)}">${escapeHTML(truncVal)}</td>
          <td>
            <span class="action-icon copy-selector" title="Copy Selector">📋</span>
            <span class="action-icon copy-value" title="Copy Value">📄</span>
            <span class="action-icon highlight-el" title="Highlight Element on Page">🔦</span>
          </td>`;
        row.querySelector('.copy-selector').onclick = () => copyText(r.selector);
        row.querySelector('.copy-value').onclick = () => copyText(r.value);
        row.querySelector('.highlight-el').onclick = () => {
          const el = document.querySelector(r.selector);
          if (!el) return;
          const mode = $('dom-mode').value;
          const matchType = $('dom-match').value;
          const term = $('dom-term').value.trim();
          let shouldHighlight = false;
          if (mode !== 'tag' && term) {
            const lv = r.value.toLowerCase(), lt = term.toLowerCase();
            if (matchType === 'partial') shouldHighlight = lv.includes(lt);
            else if (matchType === 'full') shouldHighlight = lv === lt;
            else shouldHighlight = new RegExp('\\b' + escapeRegExp(lt) + '\\b', 'i').test(r.value);
          }
          if (shouldHighlight) highlightText(el, term, matchType);
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          const origOutline = el.style.outline;
          el.style.transition = 'outline-color 5s ease-out';
          el.style.outline = '3px solid red';
          setTimeout(() => { el.style.outline = '3px solid rgba(255,0,0,0)'; }, 0);
          setTimeout(() => { el.style.outline = origOutline; el.style.transition = ''; }, 5000);
          minimizeUI();
          if (row.classList.contains('highlighted')) {
            row.classList.remove('highlighted');
          } else {
            shadow.querySelectorAll('#dom-results tr.highlighted').forEach(tr => tr.classList.remove('highlighted'));
            row.classList.add('highlighted');
          }
        };
        tbody.appendChild(row);
      });
      table.appendChild(tbody);
      container.innerHTML = '';
      container.appendChild(table);
    }

    $('dom-form').onsubmit = async e => {
      e.preventDefault();
      const term = $('dom-term').value.trim();
      if (!term) { updateSearchStatus('dom-status', 'Please enter a search term'); return; }
      pushHistory('dom', term);
      const loader = $('dom-loader');
      loader.style.display = 'block';
      $('dom-stop').style.display = 'inline-block';
      cancelDomSearch = false;
      domResults = [];
      updateSearchStatus('dom-status', 'Searching DOM...');
      try {
        const options = {
          mode: $('dom-mode').value,
          matchType: $('dom-match').value,
          maxDepth: parseInt($('dom-depth').value, 10)
        };
        domResults = await domSearch(term, (partial, isFinal) => {
          renderDomResults(partial);
          if (isFinal) {
            updateSearchStatus('dom-status', `Found ${partial.length} results`);
            if (partial.length) showFilterBar('dom');
          }
        }, options);
        $('dom-export-json').disabled = !domResults.length;
        $('dom-export-csv').disabled = !domResults.length;
      } finally {
        loader.style.display = 'none';
        $('dom-stop').style.display = 'none';
      }
    };

    $('dom-stop').onclick = () => { cancelDomSearch = true; $('dom-stop').style.display = 'none'; updateSearchStatus('dom-status', 'Search cancelled'); };

    function exportDomResults(format) {
      exportData(domResults, r => r, ['Tag', 'Selector', 'Value'], r => [r.tag, r.selector, r.value], 'dom-search', format);
    }
    $('dom-export-json').onclick = () => exportDomResults('json');
    $('dom-export-csv').onclick = () => exportDomResults('csv');

    // ── Monitor Tab ───────────────────────────────────────────────────────────
    let monitorActive = false;
    let monitorEventCount = 0;
    const monitorCleanups = [];

    function updateMonitorBadge() {
      const activeTab = shadow.querySelector('.tab.active');
      if (activeTab && activeTab.dataset.tab === 'monitor') return;
      const badge = $('monitor-badge');
      if (badge) { badge.style.display = 'inline-block'; badge.textContent = monitorEventCount; }
    }

    function monitorSeparator(label) {
      const sep = document.createElement('div');
      sep.style.cssText = 'padding:4px 10px;font-size:11px;color:#888;background:#2a2a2a;border-bottom:1px solid #444;font-family:sans-serif;letter-spacing:0.05em;text-transform:uppercase;';
      sep.textContent = label;
      return sep;
    }

    function renderMonitorEvent(event, isSnapshot) {
      const log = $('monitor-log');
      if (shadow.getElementById('monitor-placeholder')) log.innerHTML = '';
      const item = document.createElement('div');
      item.className = 'monitor-event';
      if (isSnapshot) item.style.opacity = '0.7';
      const time = new Date().toLocaleTimeString('en-GB', { hour12: false });
      const eventType = (event && event.event) ? String(event.event) : '';
      item.innerHTML = `<span class="monitor-time">${escapeHTML(time)}</span>` +
        (eventType ? `<span class="monitor-event-type">${escapeHTML(eventType)}</span>` : '') +
        `<pre>${escapeHTML(safeStringify(event, 2))}</pre>`;
      log.appendChild(item);
      return item;
    }

    function addMonitorEvent(event) {
      if (!monitorActive) return;
      monitorEventCount++;
      renderMonitorEvent(event, false);
      const log = $('monitor-log');
      log.scrollTop = log.scrollHeight;
      updateMonitorBadge();
    }

    function installDataLayerWatcher(dl) {
      if (!dl || dl.__deepSearchMonitored) return;
      dl.__deepSearchMonitored = true;
      const origPush = dl.push.bind(dl);
      dl.push = function (...args) {
        args.forEach(ev => addMonitorEvent(ev));
        return origPush(...args);
      };
      monitorCleanups.push(() => {
        dl.push = origPush;
        delete dl.__deepSearchMonitored;
      });
    }

    function startMonitor() {
      monitorActive = true;
      monitorEventCount = 0;
      $('mon-start').disabled = true;
      $('mon-stop').disabled = false;
      $('mon-clear').disabled = false;

      const log = $('monitor-log');
      log.innerHTML = '';

      let _dl = window.dataLayer;

      if (Array.isArray(_dl) && _dl.length) {
        // Dump existing events as a snapshot so the user can see what's already there
        log.appendChild(monitorSeparator(`Snapshot — ${_dl.length} existing event${_dl.length !== 1 ? 's' : ''} already in dataLayer`));
        _dl.forEach(ev => renderMonitorEvent(ev, true));
        log.appendChild(monitorSeparator('Live — new events will appear below'));
      } else if (Array.isArray(_dl)) {
        log.appendChild(monitorSeparator('dataLayer exists but is empty — watching for new pushes'));
      } else {
        log.appendChild(monitorSeparator('window.dataLayer not found — watching for creation'));
      }
      log.scrollTop = log.scrollHeight;

      if (Array.isArray(_dl)) {
        installDataLayerWatcher(_dl);
        updateSearchStatus('mon-status', `Watching window.dataLayer — ${_dl.length} existing, capturing new pushes`);
      } else {
        updateSearchStatus('mon-status', 'Watching — will start capturing when dataLayer is created');
      }

      // Watch for dataLayer creation or reassignment
      try {
        Object.defineProperty(window, 'dataLayer', {
          get: () => _dl,
          set: v => {
            _dl = v;
            if (Array.isArray(_dl) && monitorActive) {
              installDataLayerWatcher(_dl);
              updateSearchStatus('mon-status', 'Monitoring window.dataLayer');
            }
          },
          configurable: true
        });
        monitorCleanups.push(() => {
          try { const saved = _dl; delete window.dataLayer; window.dataLayer = saved; } catch (e) {}
        });
      } catch (e) {
        updateSearchStatus('mon-status', 'Monitoring active (could not intercept dataLayer reassignment)');
      }
    }

    function stopMonitor() {
      if (!monitorActive && !monitorCleanups.length) return;
      monitorActive = false;
      monitorCleanups.forEach(fn => { try { fn(); } catch (e) {} });
      monitorCleanups.length = 0;
      $('mon-start').disabled = false;
      $('mon-stop').disabled = true;
      updateSearchStatus('mon-status', `Stopped — ${monitorEventCount} event${monitorEventCount !== 1 ? 's' : ''} captured`);
    }

    $('mon-start').onclick = startMonitor;
    $('mon-stop').onclick = stopMonitor;
    $('mon-clear').onclick = () => {
      $('monitor-log').innerHTML = '<div id="monitor-placeholder" style="padding:12px;color:#6a9955;font-family:sans-serif;font-size:13px;">Cleared. New events will appear here.</div>';
      monitorEventCount = 0;
      const badge = $('monitor-badge');
      if (badge) { badge.style.display = 'none'; badge.textContent = ''; }
    };

  })();
}
