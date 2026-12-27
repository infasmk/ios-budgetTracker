export type HapticStyle = 'selection' | 'light' | 'medium' | 'success' | 'warning';

export function triggerHaptic(
  style: HapticStyle = 'light',
  enabled: boolean = true
): void {
  if (!enabled || typeof navigator === 'undefined') {
    return;
  }
  if (typeof navigator.vibrate !== 'function') {
    return;
  }

  try {
    switch (style) {
      case 'selection':
        navigator.vibrate(6);
        break;
      case 'light':
        navigator.vibrate(10);
        break;
      case 'medium':
        navigator.vibrate(16);
        break;
      case 'success':
        navigator.vibrate([10, 40, 14]);
        break;
      case 'warning':
        navigator.vibrate([18, 40, 18]);
        break;
    }
  } catch {
    // Vibration API may throw in restricted browser contexts
  }
}
