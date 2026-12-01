const preloadedUrls = new Set();

/**
 * Quietly warms the browser cache for an image URL once per session.
 */
export function preloadImage(url) {
  if (!url || typeof window === 'undefined' || preloadedUrls.has(url)) return;
  preloadedUrls.add(url);
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
}
