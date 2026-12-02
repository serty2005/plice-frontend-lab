const android = 'PliceEdgeAndroid';

/** Reproduces the browser-visible host signal used by POS keyboard policy. */
export function nativeHostScript(area, profile) {
  if (area !== 'edge' || profile !== 'android-webview') return '';
  return `try {
    const ua = navigator.userAgent;
    if (!ua.includes(${JSON.stringify(android)})) {
      Object.defineProperty(navigator, 'userAgent', {
        configurable: true, get: () => ua + ' ' + ${JSON.stringify(android)},
      });
    }
  } catch {}`;
}
