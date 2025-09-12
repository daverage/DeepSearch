# 🔍 Deep Search Chrome Extension

[![Chrome Web Store](https://img.shields.io/badge/Chrome%20Web%20Store-Available-brightgreen)](https://chrome.google.com/webstore)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue)](https://developer.chrome.com/docs/extensions/mv3/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A powerful Chrome extension that provides advanced search capabilities for web page data layers and browser storage. Perfect for web developers, digital marketers, and QA engineers who need to inspect and debug tracking implementations.

## ✨ Features

### 🎯 Data Layer Search
- **Deep Object Traversal**: Search through JavaScript objects in the global scope (window object)
- **Configurable Depth**: Choose from 2, 5, 10, or 20 levels of object nesting
- **Flexible Search Modes**: Keys only, Values only, or Both
- **Match Types**: Partial or Full match support
- **Smart Filtering**: Enhanced blacklist filters out browser noise and focuses on relevant data
- **Copy Functionality**: 
  - 📋 Copy object paths
  - 📄 Copy values
  - 💻 Copy JavaScript code snippets
- **Object Exploration**: Drill down into nested objects
- **Performance Optimized**: Results limited and batch processed for smooth performance
- **Row Highlighting**: Highlights the selected result row in yellow for better visibility
- **Element Inspection**: Opens the matched element in Chrome DevTools Elements panel for inspection

### 💾 Storage Search
- **Multi-Storage Support**: Search through Cookies, localStorage, and sessionStorage
- **Flexible Search**: Keys only, Values only, or Both
- **Match Types**: Partial or Full match
- **Copy Functionality**:
  - 🔑 Copy storage keys
  - 📄 Copy storage values
  - 💻 Copy ready-to-use JavaScript access code
- **Real-time Results**: Instant search as you type

### 🌐 DOM Search
- **Text Search**: Search for specific text within DOM elements
- **Highlight Matches**: Visually highlight matching elements on the page
- **Unique Selectors**: Generate unique CSS selectors for matched elements
- **Result Navigation**: Easily navigate to and inspect matching elements
- **Export Options**: Export search results in JSON and CSV formats
- **Advanced Filtering**: Case-sensitive search with element type filtering

### 🎨 User Experience
- **Modern UI**: Clean, responsive interface with tabbed layout
- **Shadow DOM Isolation**: No conflicts with existing page styles
- **Draggable Window**: Fully draggable popup with smooth mouse-based dragging and automatic bounds checking to keep it visible
- **Window Controls**: Minimize, maximize, and restore functionality with automatic centering on maximize
- **Keyboard Shortcuts**: Full keyboard navigation support
- **Export Options**: JSON and CSV export capabilities
- **Progress Indicators**: Real-time search status and progress

## 🚀 Installation

### From Chrome Web Store (Recommended)
1. Visit the [Chrome Web Store page](https://chrome.google.com/webstore) *(coming soon)*
2. Click "Add to Chrome"
3. Confirm the installation

### Direct Installation (CRX File)
1. **Download** the `DeepSearch.crx` file from this repository
2. **Open Chrome** and navigate to `chrome://extensions/`
3. **Enable Developer Mode** by toggling the switch in the top right corner
4. **Drag and drop** the `DeepSearch.crx` file onto the extensions page
5. **Click "Add extension"** when prompted
6. The extension icon should appear in your Chrome toolbar

### Manual Installation (Developer Mode)
1. **Download** or clone this repository:
   ```bash
   git clone https://github.com/yourusername/deep-search-extension.git
   ```
2. **Open Chrome** and navigate to `chrome://extensions/`
3. **Enable Developer Mode** by toggling the switch in the top right corner
4. **Click "Load unpacked"** and select the extension folder
5. The extension icon should appear in your Chrome toolbar

## 📖 Usage

### Getting Started
1. **Click the extension icon** 🔍 in your Chrome toolbar
2. The search interface will automatically inject into the current webpage
3. Choose between **Data Layer** or **Storage** search tabs

### Data Layer Search
1. **Enter search term** (e.g., "event", "ecommerce", "user_id")
2. **Configure search options**:
   - **Mode**: Keys, Values, or Both
   - **Match**: Partial or Full
   - **Depth**: 2-20 levels (default: 5)
3. **Click Search** to explore the data layer
4. **Use action buttons**:
   - 📋 Copy full object path
   - 📄 Copy object value
   - 💻 Copy JavaScript code
   - 🔍 Explore nested objects

### Storage Search
1. **Enter search term** to find in storage
2. **Select search mode** and match type
3. **View results** from cookies, localStorage, and sessionStorage
4. **Copy what you need**:
   - 🔑 Copy storage key
   - 📄 Copy storage value
   - 💻 Copy access code (e.g., `localStorage.getItem("key")`)

## 🛠️ Technical Details

### File Structure
```
deep-search-extension/
├── manifest.json          # Extension configuration (Manifest V3)
├── popup.html            # Extension popup interface
├── popup.js              # Main functionality and UI logic
├── icons/
│   ├── icon16.png        # 16x16 icon
│   ├── icon48.png        # 48x48 icon
│   └── icon128.png       # 128x128 icon
└── README.md             # This file
```

### Key Technologies
- **Manifest V3**: Latest Chrome extension standard
- **Shadow DOM**: Isolated UI components
- **Modern JavaScript**: ES6+ features with error handling
- **Responsive CSS**: Mobile-friendly design
- **Performance Optimization**: Batch processing and memory management

### Permissions
- `activeTab`: Access current tab content
- `storage`: Save user preferences
- `scripting`: Inject search functionality

## 🎯 Use Cases

### For Web Developers
- Debug Google Analytics implementations
- Inspect data layer events and variables
- Validate tracking code implementations
- Troubleshoot tag management systems

### For Digital Marketers
- Verify conversion tracking setup
- Audit e-commerce tracking data
- Check campaign parameter passing
- Validate audience and remarketing pixels

### For QA Engineers
- Test tracking implementations
- Verify data layer structure
- Validate storage mechanisms
- Debug cross-domain tracking issues

## 🔧 Development

### Prerequisites
- Chrome browser (latest version)
- Basic understanding of Chrome extensions
- Text editor or IDE

### Local Development
1. Clone the repository
2. Make your changes
3. Load the extension in developer mode
4. Test your changes
5. Submit a pull request

### Building for Production
1. Ensure all files are optimized
2. Test thoroughly across different websites
3. Update version in `manifest.json`
4. Create a ZIP file for Chrome Web Store submission

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request. For major changes, please open an issue first to discuss what you would like to change.

### Development Guidelines
- Follow existing code style
- Add comments for complex logic
- Test on multiple websites
- Ensure no console errors
- Update documentation as needed

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🐛 Bug Reports & Feature Requests

Please use the [GitHub Issues](https://github.com/yourusername/deep-search-extension/issues) page to report bugs or request new features.

## 📞 Support

If you need help using the extension:
1. Check this README for usage instructions
2. Look through existing [GitHub Issues](https://github.com/yourusername/deep-search-extension/issues)
3. Create a new issue with detailed information

## 🙏 Acknowledgments

- Thanks to the Chrome Extensions team for excellent documentation
- Inspired by the need for better data layer debugging tools
- Built with ❤️ for the web development community

## 📄 Copyright

Copyright © [Andrzej Marczewski](https://marczewski.me.uk/deepsearch) 2025. All rights reserved.

For more tools and resources, visit [marczewski.me.uk/deepsearch](https://marczewski.me.uk/deepsearch).

---

**Made with ❤️ for web developers, by web developers**

*Star ⭐ this repository if you find it helpful!*
<a href="https://www.flaticon.com/free-icons/save-file" title="save file icons">Save file icons created by karthiks_18 - Flaticon</a>
<a href="https://www.flaticon.com/free-icons/plus" title="plus icons">Plus icons created by Mayor Icons - Flaticon</a>