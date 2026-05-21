# Chat Capsule 🪂

Chat Capsule is a lightweight, secure Chrome extension designed to encapsulate and transfer chat contexts, history, and active prompts seamlessly across different AI chat platforms (ChatGPT, Claude, and Gemini). 

Never lose your context or manually copy-paste prompt structures, system rules, and uploaded images when switching between AI models again!

---

## Features
- **Cross-Platform Compatibility**: Supports scraping and injection on ChatGPT, Claude, and Gemini.
- **Multiple Capture Modes**:
  - **Full History**: Captures the entire conversation context (both user prompts and assistant responses).
  - **Last Turn**: Captures only the last prompt and response block.
  - **Prompts Only**: Captures all user-submitted prompts, ignoring assistant outputs.
- **Dynamic Image Support**: Seamlessly fetches, caches locally, and uploads/drops image attachments into destination composer areas.
- **Sealed Pill UI**: A beautiful, draggable capsule pill in the extension popup that lets you drag-and-drop your conversation directly into any text area.
- **100% Local and Private**: All data is kept in your browser's local sandbox (`chrome.storage.local`). No analytics, external tracking, or telemetry is gathered.

---

## Installation (Developer Mode)

Since this extension is optimized for private sharing, you can install it directly as an unpacked extension:

1. **Clone or Download** this repository.
2. Open Google Chrome and go to `chrome://extensions/`.
3. Enable **Developer mode** using the toggle switch in the top-right corner.
4. Click the **Load unpacked** button in the top-left corner.
5. Select the repository folder (the folder containing `manifest.json`).
6. Pin **Chat Capsule** to your extensions bar and start transferring!

---

## File Structure

```
chat-capsule-extension/
├── manifest.json         # Extension configuration, permissions, and host permissions
├── popup/                # Popup UI elements
│   ├── popup.html        # HTML structure of the extension popup
│   ├── popup.css         # Styling with modern glassmorphic look
│   └── popup.js          # Core logic for capture compilation and injection triggers
├── scripts/              # Content & Background Scripts
│   ├── background.js     # Ephemeral service worker bypassing CORS to fetch image attachments
│   └── content.js        # DOM scraper parsing chat histories and extracting files
└── CHROMEWEBSTORE.md     # Web Store submission metadata and justifications
```

---

## License
MIT License. Feel free to modify and share!
