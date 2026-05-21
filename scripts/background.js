/**
 * Background Service Worker for Chat Capsule Extension
 */

// Event listener for incoming runtime messages
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'fetchImageBase64') {
    (async () => {
      try {
        const dataUrl = await fetchImageAsBase64(message.url);
        sendResponse({ success: true, dataUrl });
      } catch (err) {
        console.error('Error fetching image in service worker:', err);
        sendResponse({ success: false, error: err.message });
      }
    })();
    return true; // Keep the message channel open for the asynchronous response
  }
});

/**
 * Fetch a remote image URL and convert it to a base64 Data URL
 * Bypasses page CSP and CORS when matched in host_permissions
 * @param {string} url 
 * @returns {Promise<string>}
 */
async function fetchImageAsBase64(url) {
  const response = await fetch(url, { credentials: 'include' });
  if (!response.ok) {
    throw new Error(`Failed to fetch image from URL: ${response.statusText}`);
  }
  const arrayBuffer = await response.arrayBuffer();
  const contentType = response.headers.get('content-type') || 'image/png';
  if (!contentType.startsWith('image/')) {
    throw new Error(`Fetched content is not an image: ${contentType}`);
  }
  
  // Convert ArrayBuffer to Base64 safely and rapidly in chunks
  const bytes = new Uint8Array(arrayBuffer);
  let binary = '';
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  
  const base64 = btoa(binary);
  return `data:${contentType};base64,${base64}`;
}
