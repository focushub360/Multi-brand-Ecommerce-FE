/**
 * Navigates back to the previous in-app route when history exists,
 * otherwise navigates to the provided fallback path.
 */
export function goBackOrFallback(navigate, fallbackPath = '/') {
  const idx = window.history.state?.idx;
  if (typeof idx === 'number' && idx > 0) {
    navigate(-1);
    return;
  }
  if (
    window.history.length > 1 &&
    typeof document !== 'undefined' &&
    document.referrer &&
    document.referrer.startsWith(window.location.origin)
  ) {
    navigate(-1);
    return;
  }
  navigate(fallbackPath);
}
