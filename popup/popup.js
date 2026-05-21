/**
 * Popup script for Chat Capsule Extension
 */

let currentCapsule = { text: '', images: [] };

const INPUT_SELECTORS = {
  chatgpt: 'textarea#prompt-textarea, textarea[placeholder*="ChatGPT"], textarea',
  claude: 'div[contenteditable="true"], .ProseMirror, textarea',
  gemini: 'div[contenteditable="true"], .ql-editor, textarea'
};

// DOM Elements
const statusPill = document.getElementById('status-pill');
const statusText = document.getElementById('status-text');
const captureModeSelect = document.getElementById('capture-mode');
const btnCapture = document.getElementById('btn-capture');
const capsuleTextarea = document.getElementById('capsule-text');
const btnClear = document.getElementById('btn-clear');
const imagesContainer = document.getElementById('images-container');
const imagesGallery = document.getElementById('images-gallery');
const imageCountSpan = document.getElementById('image-count');
const btnDragCapsule = document.getElementById('btn-drag-capsule');
const capsuleDragText = document.getElementById('capsule-drag-text');
const toastEl = document.getElementById('toast');
const toastMessageEl = document.getElementById('toast-message');

/**
 * Toast Notification Helper
 * @param {string} message 
 */
function showToast(message) {
  toastMessageEl.textContent = message;
  toastEl.classList.remove('hidden');
  
  // Force reflow to restart animation transition
  void toastEl.offsetWidth;
  
  // Clear any existing timeout
  if (window.toastTimeout) {
    clearTimeout(window.toastTimeout);
  }
  
  window.toastTimeout = setTimeout(() => {
    toastEl.classList.add('hidden');
  }, 2500);
}

/**
 * Helper to identify chat platform from URL
 * @param {string} url 
 * @returns {string|null}
 */
function getChatPlatform(url) {
  if (!url) return null;
  if (url.includes('chatgpt.com') || url.includes('openai.com')) return 'chatgpt';
  if (url.includes('claude.ai')) return 'claude';
  if (url.includes('gemini.google.com')) return 'gemini';
  return null;
}

/**
 * Save the current capsule to chrome.storage.local with error catching
 */
async function saveCapsule() {
  try {
    await chrome.storage.local.set({ currentCapsule });
    console.log('Capsule successfully saved. Images:', currentCapsule.images ? currentCapsule.images.length : 0);
  } catch (err) {
    console.error('Error saving capsule to storage:', err);
    showToast('Storage failed: ' + err.message);
  }
}

/**
 * Render base64 image gallery thumbnails
 * @param {string[]} images 
 */
function renderImages(images) {
  imagesGallery.innerHTML = '';
  
  if (!images || images.length === 0) {
    imagesContainer.classList.add('hidden');
    return;
  }
  
  imagesContainer.classList.remove('hidden');
  imageCountSpan.textContent = images.length;
  
  images.forEach((imgUrl, index) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'image-thumb-wrapper';
    
    const img = document.createElement('img');
    img.src = imgUrl;
    img.className = 'image-thumb';
    img.alt = `Payload Image ${index + 1}`;
    
    const removeBtn = document.createElement('button');
    removeBtn.className = 'image-remove-btn';
    removeBtn.setAttribute('type', 'button');
    removeBtn.innerHTML = `
      <svg viewBox="0 0 24 24" width="16" height="16">
        <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `;
    
    removeBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      images.splice(index, 1);
      currentCapsule.images = images;
      await saveCapsule();
      renderImages(images);
      updateDragButtonState();
      showToast('Image removed from payload');
    });
    
    wrapper.appendChild(img);
    wrapper.appendChild(removeBtn);
    imagesGallery.appendChild(wrapper);
  });
}

/**
 * Update the visual and interactive state of the draggable capsule pill
 */
function updateDragButtonState() {
  const hasText = currentCapsule && currentCapsule.text && currentCapsule.text.trim().length > 0;
  const hasImages = currentCapsule && currentCapsule.images && currentCapsule.images.length > 0;
  
  if (hasText || hasImages) {
    btnDragCapsule.classList.remove('empty');
    btnDragCapsule.classList.add('loaded');
    btnDragCapsule.setAttribute('draggable', 'true');
    
    let info = [];
    if (hasText) info.push('Prompt');
    if (hasImages) info.push(`${currentCapsule.images.length} Image(s)`);
    capsuleDragText.textContent = `Capsule Sealed (${info.join(' + ')})`;
    btnClear.disabled = false;
  } else {
    btnDragCapsule.classList.remove('loaded', 'injecting');
    btnDragCapsule.classList.add('empty');
    btnDragCapsule.setAttribute('draggable', 'false');
    capsuleDragText.textContent = 'Capsule Empty';
    btnClear.disabled = true;
  }
}

/**
 * Formats captured conversation turns based on selected mode
 * @param {Array} turns 
 * @param {string} mode 
 * @returns {object}
 */
function compileTurns(turns, mode) {
  let filteredTurns = [];
  
  if (mode === 'last') {
    // Get the last user turn and subsequent assistant turns
    const userIndices = [];
    turns.forEach((turn, idx) => {
      if (turn.role === 'user') {
        userIndices.push(idx);
      }
    });
    
    if (userIndices.length > 0) {
      const lastUserIdx = userIndices[userIndices.length - 1];
      filteredTurns = turns.slice(lastUserIdx);
    } else {
      filteredTurns = turns;
    }
  } else if (mode === 'prompts') {
    // Only capture user prompts
    filteredTurns = turns.filter(turn => turn.role === 'user');
  } else {
    // Capture full chat history
    filteredTurns = turns;
  }
  
  let text = '';
  let images = [];
  
  filteredTurns.forEach(turn => {
    const roleName = turn.role === 'user' ? 'User' : 'Assistant';
    text += `### ${roleName}\n${turn.text}\n\n`;
    
    if (turn.images && turn.images.length > 0) {
      images.push(...turn.images);
    }
  });
  
  return {
    text: text.trim(),
    images: images
  };
}

/**
 * Ensures the content script is active on the tab, injecting it dynamically if missing.
 * @param {number} tabId 
 * @returns {Promise<boolean>}
 */
async function ensureContentScript(tabId) {
  try {
    // Send a ping to check if the content script is already listening
    await new Promise((resolve, reject) => {
      chrome.tabs.sendMessage(tabId, { action: 'ping' }, (res) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message || 'Connection ping failed'));
        } else {
          resolve(res);
        }
      });
    });
    return true;
  } catch (err) {
    if (err.message && (err.message.includes('Could not establish connection') || err.message.includes('Receiving end does not exist'))) {
      console.log('Content script not active. Dynamically injecting content.js...');
      // Programmatically inject the content script
      await chrome.scripting.executeScript({
        target: { tabId: tabId },
        files: ['scripts/content.js']
      });
      // Short delay for the script to initialize listeners
      await new Promise(resolve => setTimeout(resolve, 150));
      return true;
    }
    throw err;
  }
}

/**
 * Injection function that executes directly in the page's Main World context.
 * Targets the native hidden file input element for a robust file upload.
 */
async function mainWorldInject(selector, text, images) {
  const input = document.querySelector(selector) ||
                document.querySelector('div[contenteditable="true"]') ||
                document.querySelector('textarea') ||
                document.querySelector('input[type="text"]');
  
  if (!input) {
    throw new Error('Prompt input element not found');
  }

  console.log('mainWorldInject called with selector:', selector, 'text length:', text ? text.length : 0, 'images count:', images ? images.length : 0);

  // 1. Process and Upload Images First
  if (images && images.length > 0) {
    // Reconstruct File objects in the Main World asynchronously using fetch()
    const filesPromises = images.map(async (dataUrl, index) => {
      try {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const mime = blob.type || 'image/png';
        const ext = mime.split('/')[1] || 'png';
        return new File([blob], `image-${index}.${ext}`, { type: mime });
      } catch (err) {
        console.error('Failed to convert dataUrl to File:', err);
        return null;
      }
    });

    const files = (await Promise.all(filesPromises)).filter(file => file !== null);

    if (files.length > 0) {
      // Create DataTransfer to construct a proper FileList
      const dataTransfer = new DataTransfer();
      for (const file of files) {
        dataTransfer.items.add(file);
      }

      // Smart-locate the hidden file input closest to the composer form
      const parentContainer = input.closest('form') || 
                              input.closest('div[class*="composer"]') || 
                              document;
                              
      const fileInput = parentContainer.querySelector('input[type="file"][multiple]') || 
                        parentContainer.querySelector('input[type="file"]') ||
                        document.querySelector('input[type="file"][multiple]') ||
                        document.querySelector('input[type="file"]');

      if (fileInput) {
        try {
          fileInput.files = dataTransfer.files;
          fileInput.dispatchEvent(new Event('input', { bubbles: true }));
          fileInput.dispatchEvent(new Event('change', { bubbles: true }));
          console.log('Images successfully assigned to file input and change event dispatched.');
        } catch (err) {
          console.error('Error dispatching change event on file input:', err);
        }
      } else {
        console.warn('Native file input element not found.');
      }

      // Dispatch Drag/Drop events (very reliable for modern dropzones like ChatGPT/Claude/Gemini)
      try {
        const dropTarget = input.closest('form') || input;
        
        const dragoverEvent = new DragEvent('dragover', {
          bubbles: true,
          cancelable: true,
          dataTransfer: dataTransfer
        });
        dropTarget.dispatchEvent(dragoverEvent);

        const dropEvent = new DragEvent('drop', {
          bubbles: true,
          cancelable: true,
          dataTransfer: dataTransfer
        });
        dropTarget.dispatchEvent(dropEvent);
        console.log('Images successfully dropped via DragEvent drop on:', dropTarget);
      } catch (err) {
        console.error('Error dispatching drag/drop events:', err);
      }
    }
  }

  // 2. Set Text Value
  if (text) {
    input.focus();
    if (input.tagName === 'TEXTAREA' || input.tagName === 'INPUT') {
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      // Contenteditable fallback (Claude/Gemini)
      try {
        input.innerHTML = '';
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(input);
        selection.removeAllRanges();
        selection.addRange(range);
        
        if (!document.execCommand('insertText', false, text)) {
          input.innerText = text;
        }
      } catch (e) {
        input.innerText = text;
      }
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
}

/**
 * Checks connection state to the active tab
 */
async function checkActiveTabStatus() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab) {
      updateStatusUI(null);
      return;
    }
    
    const platform = getChatPlatform(tab.url);
    updateStatusUI(platform);
  } catch (err) {
    console.error('Error checking active tab:', err);
    updateStatusUI(null);
  }
}

/**
 * Updates UI connection status indicators
 * @param {string|null} platform 
 */
function updateStatusUI(platform) {
  // Clear classes
  statusPill.className = 'status-pill';
  
  if (platform === 'chatgpt') {
    statusPill.classList.add('connected-chatgpt');
    statusText.textContent = 'Connected to ChatGPT';
    btnCapture.disabled = false;
  } else if (platform === 'claude') {
    statusPill.classList.add('connected-claude');
    statusText.textContent = 'Connected to Claude';
    btnCapture.disabled = false;
  } else if (platform === 'gemini') {
    statusPill.classList.add('connected-gemini');
    statusText.textContent = 'Connected to Gemini';
    btnCapture.disabled = false;
  } else {
    statusPill.classList.add('disconnected');
    statusText.textContent = 'Not on Chat Page';
    btnCapture.disabled = true;
  }
}

// Event Listeners initialization
document.addEventListener('DOMContentLoaded', async () => {
  // 1. Check Active Tab Status
  await checkActiveTabStatus();
  
  // 2. Load stored settings and capsule
  try {
    const data = await chrome.storage.local.get(['currentCapsule', 'captureMode']);
    
    if (data.captureMode) {
      captureModeSelect.value = data.captureMode;
    }
    
    if (data.currentCapsule) {
      currentCapsule = data.currentCapsule;
      capsuleTextarea.value = currentCapsule.text || '';
      renderImages(currentCapsule.images || []);
    }
    
    updateDragButtonState();
  } catch (err) {
    console.error('Error loading stored configuration:', err);
  }
  
  // 3. Bind Change listeners
  captureModeSelect.addEventListener('change', async (e) => {
    try {
      await chrome.storage.local.set({ captureMode: e.target.value });
    } catch (err) {
      console.error('Failed to save capture mode preference:', err);
    }
  });
  
  capsuleTextarea.addEventListener('input', async (e) => {
    currentCapsule.text = e.target.value;
    await saveCapsule();
    updateDragButtonState();
  });
  
  // 4. Bind Capture Action
  btnCapture.addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) {
      showToast('No active tab found.');
      return;
    }
    
    // Disable capture button & show loading state
    btnCapture.disabled = true;
    const originalContent = btnCapture.innerHTML;
    btnCapture.innerHTML = `
      <svg class="button-icon spinner" viewBox="0 0 24 24" width="16" height="16" fill="none">
        <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" stroke-dasharray="32" opacity="0.25"/>
        <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" stroke-dasharray="32" stroke-dashoffset="16"/>
      </svg>
      <span>Capturing...</span>
    `;
    
    try {
      // Ensure content script is active
      await ensureContentScript(tab.id);
      
      // Send capture request message to Content Script
      const response = await new Promise((resolve, reject) => {
        chrome.tabs.sendMessage(tab.id, { action: 'captureChatContext' }, (res) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message || 'Capture failed'));
          } else {
            resolve(res);
          }
        });
      });
      
      if (response && response.success && response.turns) {
        const mode = captureModeSelect.value;
        const compiled = compileTurns(response.turns, mode);
        
        currentCapsule = compiled;
        await saveCapsule();
        
        capsuleTextarea.value = currentCapsule.text;
        renderImages(currentCapsule.images);
        updateDragButtonState();
        showToast('Context Sealed in Capsule!');
      } else {
        showToast('Capture failed: ' + (response ? response.error : 'Invalid response'));
      }
    } catch (err) {
      console.error('Error capturing chat turns:', err);
      showToast('Capture failed. Refresh your chat page and try again.');
    } finally {
      // Restore button state
      btnCapture.disabled = false;
      btnCapture.innerHTML = originalContent;
    }
  });
  
  // 5. Clear Capsule action
  btnClear.addEventListener('click', async () => {
    currentCapsule = { text: '', images: [] };
    try {
      await saveCapsule();
      capsuleTextarea.value = '';
      renderImages([]);
      updateDragButtonState();
      showToast('Capsule cleared');
    } catch (err) {
      console.error('Error clearing capsule:', err);
    }
  });
  
  // 6. Drag and Drop events
  btnDragCapsule.addEventListener('dragstart', (e) => {
    const hasText = currentCapsule && currentCapsule.text && currentCapsule.text.trim().length > 0;
    const hasImages = currentCapsule && currentCapsule.images && currentCapsule.images.length > 0;
    
    if (!hasText && !hasImages) {
      e.preventDefault();
      return;
    }
    
    // Attach capsule text as plain text inside dataTransfer
    e.dataTransfer.setData('text/plain', currentCapsule.text || '');
    e.dataTransfer.effectAllowed = 'copy';
    btnDragCapsule.classList.add('dragging');
  });
  
  btnDragCapsule.addEventListener('dragend', () => {
    btnDragCapsule.classList.remove('dragging');
  });
  
  // 7. Click-to-drop fallback (Direct Page Injection)
  btnDragCapsule.addEventListener('click', async () => {
    const hasText = currentCapsule && currentCapsule.text && currentCapsule.text.trim().length > 0;
    const hasImages = currentCapsule && currentCapsule.images && currentCapsule.images.length > 0;
    
    if (!hasText && !hasImages) {
      showToast('Capsule is empty. Capture context first.');
      return;
    }
    
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) {
      showToast('No active tab found.');
      return;
    }
    
    const platform = getChatPlatform(tab.url);
    if (!platform) {
      showToast('Select a chat page (ChatGPT, Claude, Gemini) to inject context.');
      return;
    }
    
    // Set UI progress state
    btnDragCapsule.classList.add('injecting');
    btnDragCapsule.setAttribute('draggable', 'false');
    const originalText = capsuleDragText.textContent;
    capsuleDragText.textContent = 'Injecting Payload...';
    
    try {
      // Select appropriate input selector
      const selector = INPUT_SELECTORS[platform] || 'textarea';

      // Inject directly into the Main World context of the active tab
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        world: 'MAIN',
        func: mainWorldInject,
        args: [selector, currentCapsule.text, currentCapsule.images]
      });
      
      showToast('Capsule content injected!');
    } catch (err) {
      console.error('Error executing capsule injection:', err);
      showToast('Injection failed: ' + err.message);
    } finally {
      // Revert loading states
      btnDragCapsule.classList.remove('injecting');
      updateDragButtonState();
    }
  });
});
