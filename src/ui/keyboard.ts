import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/**
 * Height of the on-screen keyboard (0 when hidden). On phone browsers it is the part of the page the keyboard covers. Editors shown in a Modal
 * add it as bottom padding so the focused field is not hidden behind the keyboard (Android edge-to-edge
 * no longer resizes the window for us).
 */
export function useKeyboardInset(): number {
  const [h, setH] = useState(0);
  useEffect(() => {
    if (Platform.OS === 'web') {
      const vv = window.visualViewport;
      if (!vv) return;
      const measure = () => {
        const covered = Math.round(window.innerHeight - vv.height - vv.offsetTop);
        // Ignore pinch zoom and small changes from the browser's own toolbar.
        setH(vv.scale < 1.05 && covered > 100 ? covered : 0);
      };
      vv.addEventListener('resize', measure);
      vv.addEventListener('scroll', measure);
      return () => {
        vv.removeEventListener('resize', measure);
        vv.removeEventListener('scroll', measure);
      };
    }
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', (e) => setH(e.endCoordinates.height));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setH(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return h;
}
