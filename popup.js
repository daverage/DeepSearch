// Popup script for Deep Search Chrome Extension

document.addEventListener('DOMContentLoaded', async function() {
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

    // Inject and execute the search tool in the main world to access page context
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: launchSearchTool,
      world: 'MAIN'
    });
    
    // Close popup immediately after launching
    window.close();
    
  } catch (error) {
    console.error('Error launching search tool:', error);
  }
});

// Function to be injected into the page
function launchSearchTool() {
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
  style.textContent =`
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
      font-size: 16px;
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
      padding: 16px;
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
    }
    .truncate-short {
      max-width: 150px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .truncate-long {
      max-width: 300px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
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
      z-index: 1000;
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
      z-index: 1000;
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
  `;
  shadow.appendChild(style);

  const wrapper = document.createElement('div');
  wrapper.innerHTML = `
    <div id="searchUI">
      <header>
        <div>
          <span>🔍 Data Layer + Storage Search</span>
          <div style="font-size: 10px; opacity: 0.8; margin-top: 2px;">© Andrzej Marczewski 2025 | <a href="https://marczewski.me.uk/deepsearch" target="_blank" style="color: #ccc; text-decoration: none;">marczewski.me.uk/deepsearch</a></div>
        </div>
        <span id="close" role="button" tabindex="0">✖</span>
      </header>
      <div class="tabs">
        <div class="tab active" data-tab="deep">Data Layer Search</div>
        <div class="tab" data-tab="storage">Storage Search</div>
      </div>
      <div id="deep" class="tab-content active"></div>
      <div id="storage" class="tab-content"></div>
    </div>
  `;
  shadow.appendChild(wrapper);

  const $ = id => shadow.getElementById(id);
  function escapeHTML(str) {
    return str ? str.replace(/[&<>'"]/g, c =>
      ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c])
    ) : '';
  }
  function safeStringify(obj, space=2) {
    const seen=new WeakSet();
    return JSON.stringify(obj,(k,v)=>{
      if(typeof v==='object'&&v!==null){ if(seen.has(v)) return "[Circular]"; seen.add(v);}
      return v;
    },space);
  }
  function copyText(t){navigator.clipboard.writeText(t);}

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
  shadow.querySelectorAll('.tab').forEach(tab=>{
    tab.addEventListener('click',()=>{
      shadow.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
      shadow.querySelectorAll('.tab-content').forEach(c=>c.classList.remove('active'));
      tab.classList.add('active');
      $(tab.dataset.tab).classList.add('active');
    });
  });
  shadow.getElementById('close').onclick=()=>{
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

  // Storage Search Implementation
  function storageSearch(term, mode, matchType) {
    const results = [];
    const isMatch = s => s && (matchType==='full'?s.toLowerCase()===term.toLowerCase():s.toLowerCase().includes(term.toLowerCase()));

    // Cookies
    document.cookie.split(';').forEach(c=>{
      const [k,...rest]=c.split('=');
      const key=k.trim(); const val=rest.join('=').trim();
      if ((mode==='both'&&(isMatch(key)||isMatch(val)))||(mode==='key'&&isMatch(key))||(mode==='value'&&isMatch(val))) {
        results.push({location:'Cookie',key,value:val});
      }
    });

    // localStorage
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i); const val=localStorage.getItem(key);
      if ((mode==='both'&&(isMatch(key)||isMatch(val)))||(mode==='key'&&isMatch(key))||(mode==='value'&&isMatch(val))) {
        results.push({location:'localStorage',key,value:val});
      }
    }

    // sessionStorage
    for(let i=0;i<sessionStorage.length;i++){
      const key=sessionStorage.key(i); const val=sessionStorage.getItem(key);
      if ((mode==='both'&&(isMatch(key)||isMatch(val)))||(mode==='key'&&isMatch(key))||(mode==='value'&&isMatch(val))) {
        results.push({location:'sessionStorage',key,value:val});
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
      const truncatedKey = r.key.length > 30 ? r.key.substring(0, 27) + '...' : r.key;
      const truncatedValue = r.value.length > 60 ? r.value.substring(0, 57) + '...' : r.value;
      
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
  window.__deepSearchCleanup = function() {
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
  'constructor','prototype','__proto__','__ds_results',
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
  ], maxResults = 1000, mode='both', matchType='partial'}={}) {
    const results=[], visited=new Set();
    let totalChars=0;
    const isMatch=t=>typeof t==='string'&&(matchType==='full'?t.toLowerCase()===searchTerm.toLowerCase():t.toLowerCase().includes(searchTerm.toLowerCase()));
    function stringValue(val){
      try{
        if(val===null) return 'null';
        if(typeof val==='string') return val;
        if(typeof val==='function') return val.toString();
        if(typeof val==='object'){
          let type=Object.prototype.toString.call(val);
          if(type==='[object Object]'){
            try{return JSON.stringify(val);}catch(e){}
          }
          return type;
        }
        return String(val);
      }catch(e){return '[unintelligible]';}
    }
    const queue=[{current:obj,path:'window',depth:0}];
    await new Promise(resolve=>{
      function processBatch(){
        for(let i=0;i<50&&queue.length;i++){
          const {current,path,depth}=queue.shift();
          updateSearchStatus('ds-status', `Scanning: ${path} (Depth ${depth}, Queue ${queue.length})`);
          if(depth>maxDepth||totalChars>=charLimit||results.length>=maxResults) continue;
          if(current===null||(typeof current!=='object'&&typeof current!=='function')) continue;
          if(visited.has(current)) continue;
          visited.add(current);
          let keys;
          try{keys=Object.getOwnPropertyNames(current);}catch(e){continue;}
          for(const key of keys){
            if(blacklist.includes(key)) continue;
            let newPath;
            if(hasNonVarChars(key)) newPath=`${path}[${JSON.stringify(key)}]`;
            else if(!isNaN(key)&&key.trim()!=='') newPath=`${path}[${key}]`;
            else newPath=path?`${path}.${key}`:key;
            let value;
            try{value=current[key];}catch(e){continue;}
            const valueStr=stringValue(value);
            const keyMatches=isMatch(key), valMatches=isMatch(valueStr);
            const match=(mode==='both'&&(keyMatches||valMatches))||(mode==='key'&&keyMatches)||(mode==='value'&&valMatches);
            if(match){results.push({path:newPath,value,type:typeof value});}
            if((typeof value==='object'||typeof value==='function')&&value!==null){
              queue.push({current:value,path:newPath,depth:depth+1});
            }
          }
        }
        if(cancelSearch){updateSearchStatus('ds-status', 'Cancelled'); onPartialUpdate(results,true);resolve();return;}
        onPartialUpdate(results,false);
        if(queue.length) {
          const timer = setTimeout(processBatch,0);
          if (window.__deepSearchTimers) {
            window.__deepSearchTimers.push(timer);
          }
        } else {
          onPartialUpdate(results,true);
          resolve();
        }
      }
      processBatch();
    });
    return results;
  }

  // === Data Layer Search UI Functions ===
  function initializeResultsTable(){
    const box=shadow.getElementById('ds-results');
    box.innerHTML='';
    resultsTable=document.createElement('table');
    resultsTable.innerHTML=createTableHeader(['Path', 'Type', 'Preview', 'Actions']) + '<tbody></tbody>';
    box.appendChild(resultsTable);
    lastRenderedIndex=0;
  }

  function createResultRow(r,i,results){
    const row=document.createElement('tr');
    const val=r.value, fullPath=r.path, displayPath=fullPath.replace(/^window\.?/,'') || 'window';
    const isObj=typeof val==='object'&&val!==null;
    const preview=isObj?'[Object]':escapeHTML(String(val));
    const expandSpan=isObj?'<span class="ds-expand" tabindex="0"></span>':'';
    // Truncate long paths and values for better display
    const truncatedPath = displayPath.length > 50 ? displayPath.substring(0, 47) + '...' : displayPath;
    const truncatedPreview = preview.length > 80 ? preview.substring(0, 77) + '...' : preview;
    
    row.innerHTML=`
      <td class="truncate-long" title="${escapeHTML(displayPath)}">${expandSpan}${escapeHTML(truncatedPath)}</td>
      <td class="truncate-short">${r.type}</td>
      <td class="truncate-long" title="${preview}">${truncatedPreview}</td>
      <td>
        <span class="action-icon ds-pathcopy" data-path="${escapeHTML(fullPath)}" title="Copy Path">📋</span>
        <span class="action-icon ds-copy" data-idx="${i}" title="Copy Value">📄</span>
        <span class="action-icon copy-code" data-path="${escapeHTML(fullPath)}" title="Copy Code">💻</span>
        ${isObj?'<span class="action-icon ds-explore" data-idx="'+i+'" title="Explore Object">🔍</span>':''}
      </td>`;
    // Copy listeners
    row.querySelector('.ds-copy').onclick=()=>copyText(typeof val==='string'?val:safeStringify(val));
    row.querySelector('.ds-pathcopy').onclick=()=>copyText(fullPath);
    row.querySelector('.copy-code').onclick=()=>copyText(makeDataLayerCodeSnippet(fullPath));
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

  function appendResults(newResults, isFinal){
    if(!resultsTable) return;
    const tbody=resultsTable.querySelector('tbody');
    newResults.slice(lastRenderedIndex).forEach((r,i)=>{
      const row=createResultRow(r,lastRenderedIndex+i,newResults);
      tbody.appendChild(row);
    });
    lastRenderedIndex=newResults.length;
    if(isFinal){
      shadow.getElementById('ds-export-json').disabled=!newResults.length;
      shadow.getElementById('ds-export-csv').disabled=!newResults.length;
    }
  }

  // === Data Layer Search Exploration ===
  async function exploreObject(obj, basePath){
    const loader=shadow.getElementById('ds-loader'); loader.style.display='block';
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
    contextPath.textContent = basePath.replace(/^window\.?/,'') || 'window';
    
    try{
      const term=shadow.getElementById('ds-term').value.trim();
      const formValues = getFormValues('ds');
      const maxDepth=parseInt(shadow.getElementById('ds-depth').value,10);
      const res=await dataLayerSearch(obj,term,()=>{}, {mode:formValues.mode,matchType:formValues.matchType,maxDepth});
      currentResults=res.map(r=>({...r,path:basePath+r.path.replace(/^window\.?/,'')}));
      initializeResultsTable();
      appendResults(currentResults,true);
    }finally{
      loader.style.display='none';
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
  shadow.getElementById('ds-form').onsubmit=async e=>{
    e.preventDefault();
    const term = validateSearchForm('ds-term');
    if(!term) return;
    
    // Reset exploration context when doing new search
    isExploring = false;
    originalResults = [];
    shadow.getElementById('ds-context').style.display = 'none';
    
    const loader=shadow.getElementById('ds-loader'); loader.style.display='block';
    shadow.getElementById('ds-stop').style.display='inline-block';
    cancelSearch=false;
    initializeResultsTable();
    try{
      const formValues = getFormValues('ds');
      const maxDepth=parseInt(shadow.getElementById('ds-depth').value,10);
      currentResults=await dataLayerSearch(window,term,(partial,isFinal)=>{
        appendResults(partial,isFinal);
        if(isFinal) updateSearchStatus('ds-status',`Found ${partial.length} results`);
      },{mode:formValues.mode,matchType:formValues.matchType,maxDepth});
    }finally{
      loader.style.display='none';
      shadow.getElementById('ds-stop').style.display='none';
    }
  };

  shadow.getElementById('ds-stop').onclick=()=>{
    cancelSearch=true;
    shadow.getElementById('ds-stop').style.display='none';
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

})();
}