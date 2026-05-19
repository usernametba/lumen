// Single source of truth for global keyboard shortcuts.
// Both the `useShortcuts` hook and the cheatsheet UI consume this list.

export interface ShortcutDef {
  combo: string;        // e.g. "Mod+K"
  description: string;
  group: 'Navigation' | 'Notes' | 'Editor' | 'View';
}

export const SHORTCUTS: ShortcutDef[] = [
  { combo: 'Mod+K', description: 'Open command palette', group: 'Navigation' },
  { combo: 'Mod+F', description: 'Focus search', group: 'Navigation' },
  { combo: 'Mod+,', description: 'Open settings', group: 'Navigation' },
  { combo: 'Mod+/', description: 'Show shortcuts', group: 'Navigation' },

  { combo: 'Mod+N', description: 'New note', group: 'Notes' },
  { combo: 'Mod+Shift+N', description: 'New folder', group: 'Notes' },
  { combo: 'Mod+P', description: 'Pin / unpin current note', group: 'Notes' },
  { combo: 'Mod+Backspace', description: 'Move current note to trash', group: 'Notes' },

  { combo: 'Mod+B', description: 'Bold', group: 'Editor' },
  { combo: 'Mod+I', description: 'Italic', group: 'Editor' },
  { combo: 'Mod+U', description: 'Underline', group: 'Editor' },
  { combo: '/', description: 'Open block menu on a new line', group: 'Editor' },

  { combo: 'Mod+Shift+D', description: 'Toggle dark mode', group: 'View' },
  { combo: 'Mod+\\', description: 'Toggle sidebar', group: 'View' },
  { combo: 'Escape', description: 'Close palette / drawer / menu', group: 'View' },
];

const IS_MAC =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

export function matchesCombo(e: KeyboardEvent, combo: string): boolean {
  const parts = combo.split('+');
  const key = parts[parts.length - 1].toLowerCase();
  const need = {
    mod: parts.includes('Mod'),
    shift: parts.includes('Shift'),
    alt: parts.includes('Alt'),
  };
  const mod = IS_MAC ? e.metaKey : e.ctrlKey;
  if (need.mod !== mod) return false;
  if (need.shift !== e.shiftKey) return false;
  if (need.alt !== e.altKey) return false;
  const eventKey = e.key.toLowerCase();
  // Normalize a few special keys.
  if (key === 'backspace') return eventKey === 'backspace';
  if (key === 'escape') return eventKey === 'escape';
  return eventKey === key;
}
