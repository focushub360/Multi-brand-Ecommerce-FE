/**
 * Extracts a direct image URL if the user pasted a Google Images / Bing search redirect link.
 */
export function resolveDirectImageUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') || trimmed.startsWith('data:image/')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const imgUrlParam =
      parsed.searchParams.get('imgurl') ||
      parsed.searchParams.get('mediaurl') ||
      (parsed.pathname === '/url' ? parsed.searchParams.get('url') || parsed.searchParams.get('q') : null);
    if (imgUrlParam && /^https?:\/\//i.test(imgUrlParam)) {
      return imgUrlParam;
    }
  } catch {
    // Return raw input so validation below handles invalid URLs
  }
  return trimmed;
}

/**
 * Verifies that an image URL actually loads in the browser before adding it to product media.
 */
export function verifyImageLoadable(url, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    if (!url) {
      reject(new Error('Please enter an image link.'));
      return;
    }
    if (!/^https?:\/\/.+/i.test(url) && !url.startsWith('/') && !url.startsWith('data:image/')) {
      reject(new Error('Enter a valid image link starting with https:// or http://'));
      return;
    }

    const tester = new Image();
    tester.referrerPolicy = 'no-referrer';
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error('Image link timed out. Please right-click the photo and choose "Copy image address".'));
    }, timeoutMs);

    tester.onload = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(url);
    };

    tester.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error('This link could not be loaded as an image. Right-click the photo and choose "Copy image address".'));
    };

    tester.src = url;
  });
}
