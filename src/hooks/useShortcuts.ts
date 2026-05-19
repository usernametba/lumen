import { useEffect } from 'react';
import { matchesCombo } from '@/lib/shortcuts';
import { useNotesStore } from '@/stores/notesStore';
import { useUIStore } from '@/stores/uiStore';
import { promptDialog } from '@/lib/dialogs';

export function useShortcuts() {
  useEffect(() => {
    function isEditableTarget(t: EventTarget | null): boolean {
      if (!(t instanceof HTMLElement)) return false;
      if (t.isContentEditable) return true;
      const tag = t.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA';
    }

    function handler(e: KeyboardEvent) {
      const ui = useUIStore.getState();
      const notes = useNotesStore.getState();

      // Escape closes open dialogs/drawers/menus.
      if (e.key === 'Escape') {
        if (ui.paletteOpen) ui.setPaletteOpen(false);
        else if (ui.historyOpen) ui.setHistoryOpen(false);
        else if (ui.settingsOpen) ui.setSettingsOpen(false);
        else if (ui.shortcutsOpen) ui.setShortcutsOpen(false);
        return;
      }

      // Mod-K always opens palette, even from inputs.
      if (matchesCombo(e, 'Mod+K')) {
        e.preventDefault();
        ui.setPaletteOpen(!ui.paletteOpen);
        return;
      }

      // The rest should not fire while typing in inputs.
      if (isEditableTarget(e.target)) return;

      if (matchesCombo(e, 'Mod+N')) {
        e.preventDefault();
        notes.createNote();
      } else if (matchesCombo(e, 'Mod+Shift+N')) {
        e.preventDefault();
        promptDialog({
          title: 'New folder',
          placeholder: 'Folder name',
          okLabel: 'Create',
        }).then((name) => {
          if (name?.trim()) {
            notes.createFolder(name.trim()).then((id) => notes.setSelection({ kind: 'folder', id }));
          }
        });
      } else if (matchesCombo(e, 'Mod+F')) {
        e.preventDefault();
        ui.setPaletteOpen(true);
      } else if (matchesCombo(e, 'Mod+P')) {
        e.preventDefault();
        if (notes.activeNoteId) notes.togglePin(notes.activeNoteId);
      } else if (matchesCombo(e, 'Mod+Backspace')) {
        e.preventDefault();
        if (notes.activeNoteId) {
          const note = notes.notes.find((n) => n.id === notes.activeNoteId);
          if (note && !note.trashed) notes.trashNote(note.id);
        }
      } else if (matchesCombo(e, 'Mod+Shift+D')) {
        e.preventDefault();
        ui.toggleDark();
      } else if (matchesCombo(e, 'Mod+,')) {
        e.preventDefault();
        ui.setSettingsOpen(true);
      } else if (matchesCombo(e, 'Mod+/')) {
        e.preventDefault();
        ui.setShortcutsOpen(true);
      } else if (matchesCombo(e, 'Mod+\\')) {
        e.preventDefault();
        ui.toggleSidebar();
      }
    }

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);
}
