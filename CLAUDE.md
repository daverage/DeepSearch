# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

A Chrome extension (Manifest V3) called **Deep Search** — a developer tool for inspecting JavaScript data layers, browser storage, and DOM elements on any web page. There is no build system, no package manager, and no test suite. All source files are plain HTML, CSS, and vanilla JavaScript.

## Loading and Testing

There is no build step. To load the extension:

1. Open `chrome://extensions/`
2. Enable **Developer Mode**
3. Click **Load unpacked** and select this folder

After any change to `popup.js`, `manifest.json`, or `popup.html`, click the reload icon on the extension card in `chrome://extensions/` to pick up changes.

To publish: create a ZIP of the root folder and submit to the Chrome Web Store, or repack `DeepSearch.crx` using Chrome's "Pack extension" feature.

## Architecture

The extension has an unusual dual-role design:

- **`popup.html` + `popup.js`** — `popup.html` is a minimal launcher popup that just loads `popup.js`. When the user clicks the toolbar icon, `popup.js` runs in the popup context and sends a `launchSearchTool` message to the active tab.
- **`popup.js` as content script** — `manifest.json` also registers `popup.js` as a content script injected into every page (`"matches": ["<all_urls>"]`). In this context it listens for the `launchSearchTool` message and injects the full search UI into the page.
- **Shadow DOM isolation** — The injected UI lives inside a Shadow DOM host attached to `document.body`, preventing style leakage between the extension UI and the host page.
- **`content.js`** — This file is a binary (compiled/packed) artifact, not editable source. The actual content script logic lives in `popup.js`.

The UI has three tabs, each implemented entirely within `popup.js`:
- **Data Layer Search** — deep traversal of `window` object properties
- **Storage Search** — searches cookies, `localStorage`, and `sessionStorage`
- **DOM Search** — CSS selector queries with element highlighting and DevTools inspection

## Key Implementation Details

- All UI markup, styles, and logic are generated as template literal strings inside `popup.js` and inserted via `innerHTML` / `shadow.appendChild`.
- The draggable window, minimize/maximize state, and window bounds checking are managed via mouse event listeners on the Shadow DOM host.
- `window.cancelSearch`, `window.__deepSearchCleanup`, `window.minimizeUI`, `window.foundElements`, `window.highlightElement`, and `window.inspectElement` are global state slots used for cross-function coordination within the injected context.
- `chrome.runtime.onMessage` in `popup.js` bridges the popup click → content script injection flow.
