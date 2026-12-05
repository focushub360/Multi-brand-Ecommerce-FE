/**
 * Lightweight sessionStorage draft persistence helpers for multi-page navigation
 * (e.g. preserving form inputs when visiting legal pages and returning via Back).
 */

export function loadFormDraft(storageKey, defaultValues) {
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (!raw) return { ...defaultValues };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...defaultValues };
    }
    return { ...defaultValues, ...parsed };
  } catch {
    return { ...defaultValues };
  }
}

export function saveFormDraft(storageKey, data, excludedKeys = []) {
  try {
    const payload = { ...data };
    for (const key of excludedKeys) {
      delete payload[key];
    }
    sessionStorage.setItem(storageKey, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

export function clearFormDraft(storageKey) {
  try {
    sessionStorage.removeItem(storageKey);
  } catch {
    // Ignore storage access errors
  }
}

