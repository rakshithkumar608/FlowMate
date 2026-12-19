export function getCsrfTokenFromCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const pairs = document.cookie ? document.cookie.split(';') : [];
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx);
    if (key === 'fm_csrf') {
      return decodeURIComponent(pair.slice(idx + 1));
    }
  }
  return null;
}
