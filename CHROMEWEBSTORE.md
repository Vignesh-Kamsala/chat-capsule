# Chrome Web Store Listing — Chat Capsule

> Last Updated: 2026-05-21

## Store Listing

**Extension Name**  
Chat Capsule

**Short Description**  
Encapsulate and transfer chat history and prompts across AI chat interfaces.

**Detailed Description**  
Chat Capsule lets you capture, package, and paste your conversations across different AI providers. Easily migrate your active prompts, full histories, or selected turns from one model to another.

Key Features:
- Multi-Platform Support: Seamlessly capture and inject chats on ChatGPT, Claude, and Gemini.
- Flexible Capture Modes: Extract the full chat history, the last turn only, or user prompts only.
- Media Support: Capture images and paste them automatically into target composer inputs.
- Safe local storage: All data is kept 100% on your local machine.

How to Use:
1. Open any active chat on ChatGPT, Claude, or Gemini.
2. Click the Chat Capsule extension icon in the toolbar.
3. Select your desired capture mode (Full History, Last Turn, or User Prompts) and click "Capture".
4. The conversation text and any associated images will be sealed inside your local capsule.
5. Navigate to another AI platform, open the popup, and drag the "Capsule Sealed" pill directly into the chat composer, or click "Inject into Chat" to auto-paste the text and images.

**Category**  
Productivity

**Single Purpose**  
Encapsulate and transfer chat history and prompts across ChatGPT, Claude, and Gemini.

**Primary Language**  
English


## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon | 128×128 PNG | ⬜ Not created | |
| Screenshot 1 | 1280×800 or 640×400 | ⬜ Not created | |
| Screenshot 2 | 1280×800 or 640×400 | ⬜ Not created | |
| Screenshot 3 | 1280×800 or 640×400 | ⬜ Not created | |

### Screenshot Notes
- **Screenshot 1**: The active popup interface showing a captured capsule with formatted text markdown and thumbnail images ready for transfer.
- **Screenshot 2**: Action shot showing a user dragging the sealed capsule pill into a destination chat composer (e.g., Gemini) with text auto-pasted and images uploaded.
- **Screenshot 3**: A view of the captured image gallery in the popup showing the user removing unwanted assets before injection.


## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `storage` | permissions | Used to save the captured chat history and configuration locally so they persist between extension popups. |
| `activeTab` | permissions | Used to securely access the current active page structure to run the selector query when the user clicks "Capture" or "Inject". |
| `scripting` | permissions | Used to inject the `content.js` and `mainWorldInject` scripts to scrape the chat logs and fill/upload composer elements in the destination tab. |
| `tabs` | permissions | Used to read the active tab URL to identify whether the current site is ChatGPT, Claude, or Gemini, applying the correct parser rules. |
| `unlimitedStorage` | permissions | Used to allow local base64 caching of large image attachments in `chrome.storage.local` without hitting the default browser storage quota. |
| `https://*.chatgpt.com/*` | host_permissions | Allows extraction and injection of conversational text and image files on ChatGPT. |
| `https://*.claude.ai/*` | host_permissions | Allows extraction and injection of conversational text and image files on Claude. |
| `https://*.gemini.google.com/*` | host_permissions | Allows extraction and injection of conversational text and image files on Gemini. |
| `https://*.oaiusercontent.com/*` | host_permissions | Permits the background worker to fetch user-uploaded image attachments on ChatGPT's CDN to bypass CORS restrictions. |
| `https://*.googleusercontent.com/*` | host_permissions | Permits the background worker to fetch user-uploaded image attachments on Gemini's CDN to bypass CORS restrictions. |
| `https://*.anthropic.com/*` | host_permissions | Permits the background worker to fetch user-uploaded image attachments on Claude's CDN to bypass CORS restrictions. |


## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** No

All operations are performed entirely on the client-side. The extension reads chat structures inside active tabs and stores them strictly in the browser's local sandbox memory (`chrome.storage.local`). No analytics, telemetry, or user data is transmitted to external servers or third parties.

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes


## Privacy Policy

**Privacy Policy URL**  
`[REQUIRED to host on GitHub Pages or Gist, e.g., https://github.com/username/chat-capsule/blob/main/PRIVACY.md]`

### Privacy Policy Draft (Copy-Paste)
```markdown
# Privacy Policy for Chat Capsule

Last updated: 2026-05-21

Chat Capsule ("we", "our", or "the extension") is committed to protecting your privacy. This privacy policy describes what information the extension handles and our data protection principles.

## 1. Information Handled by the Extension
Chat Capsule allows you to capture conversations (text and images) from AI platforms (ChatGPT, Claude, Gemini) and transfer them locally to other AI platforms. 
- **No Remote Storage**: All conversational texts and images captured by the extension are stored locally on your device within the browser's private extension storage (`chrome.storage.local`).
- **No Analytics / Telemetry**: We do not collect, monitor, track, or audit any metrics, user IDs, page visits, or usage patterns.
- **No External Communication**: The extension does not communicate with any external servers. All network requests (fetches to CDN image attachments) are performed strictly to fetch the image data for local caching.

## 2. Third-Party Services
This extension interacts directly with third-party website DOMs (chatgpt.com, claude.ai, gemini.google.com) as requested by the user. These third-party sites maintain their own privacy policies. Chat Capsule does not share any data with these services beyond what you manually select to inject into their composer boxes.

## 3. Data Retention and Deletion
All captured conversational items remain on your machine. You can clear the cached capsule data at any time by opening the extension popup and clicking the "Clear" button, or by uninstalling the extension.

## 4. Contact Us
If you have any questions or feedback regarding this policy, please contact [Your Support Email/GitHub URL].
```


## Distribution

**Visibility**: Public (or Unlisted if only sharing via direct link)  
**Regions**: All regions  
**Pricing**: Free  


## Developer Info

**Publisher Name**  
`[Your Name / Organization Name]`

**Contact Email**  
`[Your Developer Account Email]`

**Support URL / Email**  
`[e.g., https://github.com/username/chat-capsule/issues]`

**Homepage URL**  
`[e.g., https://github.com/username/chat-capsule]`


## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.0.0 | 2026-05-21 | Initial release with full-history, last-turn, and prompt-only modes including base64 image capture/injection support. | Draft |
