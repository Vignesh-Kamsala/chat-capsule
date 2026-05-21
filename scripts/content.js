/**
 * Content Script for Chat Capsule Extension
 * Matches chatgpt.com, claude.ai, gemini.google.com
 */

{
// Site Configuration Mapping
const SITE_CONFIGS = {
  chatgpt: {
    messageSelector: 'article, [data-testid^="conversation-turn-"]',
    userSelector: '[data-message-author-role="user"]',
    assistantSelector: '[data-message-author-role="assistant"]',
    userContentSelector: '[data-message-author-role="user"]',
    assistantContentSelector: '.markdown, [data-message-author-role="assistant"]',
    inputSelector: 'textarea#prompt-textarea, textarea[placeholder*="ChatGPT"], textarea'
  },
  claude: {
    messageSelector: '[data-testid="user-message"], .font-user-message, div[class*="UserMessage"], [data-testid="assistant-message"], [data-testid="bot-message"], .font-claude-message, div[class*="ClaudeMessage"]',
    userSelector: '[data-testid="user-message"], .font-user-message, div[class*="UserMessage"]',
    assistantSelector: '[data-testid="assistant-message"], [data-testid="bot-message"], .font-claude-message, div[class*="ClaudeMessage"]',
    userContentSelector: null,
    assistantContentSelector: '.prose, .markdown',
    inputSelector: 'div[contenteditable="true"], .ProseMirror, textarea'
  },
  gemini: {
    messageSelector: 'user-query, .query-content, .user-query, message-content, .message-content, model-response, .model-response',
    userSelector: 'user-query, .query-content, .user-query',
    assistantSelector: 'message-content, .message-content, model-response, .model-response',
    userContentSelector: null,
    assistantContentSelector: 'message-content, .message-content',
    inputSelector: 'div[contenteditable="true"], .ql-editor, textarea'
  }
};

/**
 * Detect the current website domain
 * @returns {string|null}
 */
function detectSite() {
  const host = window.location.hostname;
  if (host.includes('chatgpt.com') || host.includes('openai.com')) return 'chatgpt';
  if (host.includes('claude.ai')) return 'claude';
  if (host.includes('gemini.google.com')) return 'gemini';
  return null;
}

/**
 * Normalize and clean innerText from elements
 * @param {string} text 
 * @returns {string}
 */
function cleanText(text) {
  if (!text) return '';
  return text.trim();
}

/**
 * Helper to ensure an image is fully loaded before drawing it
 * @param {HTMLImageElement} img 
 * @returns {Promise<void>}
 */
function waitImageLoaded(img) {
  if (img.complete && img.naturalWidth !== 0) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    img.addEventListener('load', () => resolve(), { once: true });
    img.addEventListener('error', () => resolve(), { once: true });
    setTimeout(resolve, 2000); // 2 seconds safety timeout
  });
}

/**
 * Convert a blob object to a base64 Data URL
 * @param {Blob} blob 
 * @returns {Promise<string>}
 */
function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Convert image element to base64 Data URL using multiple fallbacks
 * @param {HTMLImageElement} imgEl 
 * @returns {Promise<string|null>}
 */
async function imageToDataURL(imgEl) {
  const src = imgEl.src;
  if (!src) return null;

  if (src.startsWith('data:')) {
    return src;
  }

  // 1. If it's a blob URL, fetch it locally in the content script
  if (src.startsWith('blob:')) {
    try {
      const res = await fetch(src);
      const blob = await res.blob();
      return await blobToDataURL(blob);
    } catch (err) {
      console.warn('Fetch blob in content script failed:', err);
      return null;
    }
  }

  // 2. For all remote/same-origin HTTP(S) URLs, let the background service worker fetch it
  // This bypasses CORS and page CSP, and uses credentials/cookies
  try {
    const response = await new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ action: 'fetchImageBase64', url: src }, (res) => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
        } else if (res && res.success) {
          resolve(res.dataUrl);
        } else {
          reject(new Error(res ? res.error : 'Unknown background fetch error'));
        }
      });
    });
    return response;
  } catch (err) {
    console.error('Background fetch failed for:', src, err);
    return null;
  }
}

async function extractImages(containerEl) {
  const images = [];
  const imgEls = containerEl.querySelectorAll('img');
  
  for (const img of imgEls) {
    const src = img.src;
    if (!src) continue;

    // First wait for the image to load to populate naturalWidth / naturalHeight
    await waitImageLoaded(img);

    // Filter out typical UI icons, avatars, and tiny graphics
    const width = img.naturalWidth || img.clientWidth || 0;
    const height = img.naturalHeight || img.clientHeight || 0;
    const isAvatarOrIcon = 
      img.classList.contains('avatar') || 
      src.includes('avatar') || 
      img.alt === 'User' || 
      img.alt === 'ChatGPT' || 
      img.alt === 'Claude' || 
      img.alt === 'Gemini' ||
      (width > 0 && width < 20) || 
      (height > 0 && height < 20);

    if (isAvatarOrIcon) {
      continue;
    }

    const dataUrl = await imageToDataURL(img);
    if (dataUrl) {
      images.push(dataUrl);
    }
  }
  return images;
}

/**
 * Filter list of elements to keep only the top-most containers (excluding nested matches)
 * @param {string} selector 
 * @returns {HTMLElement[]}
 */
function getUniqueElements(selector) {
  const elements = document.querySelectorAll(selector);
  const elementsArray = Array.from(elements);
  return elementsArray.filter(el => {
    let parent = el.parentElement;
    while (parent) {
      if (elementsArray.includes(parent)) {
        return false;
      }
      parent = parent.parentElement;
    }
    return true;
  });
}

/**
 * Scrapes the conversation text and images from the page
 * @returns {Promise<Array<{role: string, text: string, images?: string[]}>>}
 */
async function captureChatContext() {
  const site = detectSite();
  if (!site) {
    throw new Error('Unsupported website domain');
  }

  const config = SITE_CONFIGS[site];
  const turns = [];

  const messageElements = getUniqueElements(config.messageSelector);

  for (const el of messageElements) {
    const isUser = el.matches(config.userSelector) || el.querySelector(config.userSelector);
    const isAssistant = el.matches(config.assistantSelector) || el.querySelector(config.assistantSelector);

    if (isUser) {
      const contentEl = config.userContentSelector ? (el.querySelector(config.userContentSelector) || el) : el;
      const text = cleanText(contentEl.innerText);
      const images = await extractImages(el);
      turns.push({ role: 'user', text, images });
    } else if (isAssistant) {
      const contentEl = config.assistantContentSelector ? (el.querySelector(config.assistantContentSelector) || el) : el;
      const text = cleanText(contentEl.innerText);
      const images = await extractImages(el);
      turns.push({ role: 'assistant', text, images });
    }
  }

  return turns;
}

// Runtime Message Listener
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'ping') {
    sendResponse({ success: true });
    return;
  }

  if (message.action === 'captureChatContext') {
    (async () => {
      try {
        const turns = await captureChatContext();
        sendResponse({ success: true, turns });
      } catch (err) {
        console.error('Error capturing chat context:', err);
        sendResponse({ success: false, error: err.message });
      }
    })();
    return true; // Keep the message channel open for async response
  }
});
}
