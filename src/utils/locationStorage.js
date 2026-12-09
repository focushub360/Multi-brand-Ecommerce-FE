const LOCATION_STORAGE_KEY = 'grove_user_location';
const PROMPT_DISMISSED_KEY = 'grove_location_prompt_dismissed';

export function getStoredUserLocation() {
  try {
    const raw = localStorage.getItem(LOCATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Number.isFinite(Number(parsed.lat)) && Number.isFinite(Number(parsed.lng))) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveUserLocation(locationData) {
  if (!locationData || !Number.isFinite(Number(locationData.lat)) || !Number.isFinite(Number(locationData.lng))) {
    return null;
  }
  const normalized = {
    lat: Number(locationData.lat),
    lng: Number(locationData.lng),
    house: locationData.house || '',
    street: locationData.street || '',
    landmark: locationData.landmark || '',
    city: locationData.city || '',
    state: locationData.state || '',
    pincode: locationData.pincode || '',
    label: locationData.label || `${Number(locationData.lat).toFixed(4)}, ${Number(locationData.lng).toFixed(4)}`,
    updatedAt: new Date().toISOString()
  };
  try {
    localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(normalized));
    sessionStorage.removeItem(PROMPT_DISMISSED_KEY);
    window.dispatchEvent(new CustomEvent('grove:location-updated', { detail: normalized }));
  } catch (err) {
    console.warn('Failed to store user location in localStorage:', err.message);
  }
  return normalized;
}

export function clearUserLocation() {
  try {
    localStorage.removeItem(LOCATION_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('grove:location-updated', { detail: null }));
  } catch {
    // Ignore storage cleanup errors
  }
}

export function hasDismissedLocationPrompt() {
  try {
    return sessionStorage.getItem(PROMPT_DISMISSED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function dismissLocationPrompt() {
  try {
    sessionStorage.setItem(PROMPT_DISMISSED_KEY, 'true');
  } catch {
    // Ignore sessionStorage errors
  }
}
