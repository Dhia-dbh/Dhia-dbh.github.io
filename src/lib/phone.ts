import { phone } from '../config/theme';
import { useApp } from './store';

/**
 * Opens an island from the phone map. An expanded sheet shrinks first, then the camera
 * flies, so the move is never hidden behind the sheet.
 */
export function goToIsland(id: string) {
  const s = useApp.getState();
  if (s.mode === 'focused' && s.sheetFull) {
    s.setSheetFull(false);
    window.setTimeout(() => useApp.getState().focus(id), phone.collapseMs);
  } else {
    s.focus(id);
  }
}
