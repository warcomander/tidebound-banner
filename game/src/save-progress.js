// Campaign progress + best grade, kept locally. Storage may be denied
// (file://, private mode) — the game must never depend on it.
const KEY = 'tidebound-banner-progress-v1';
export function saveProgress(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* offline play continues */ }
}
export function loadProgress() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
