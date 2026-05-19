import { useEffect, useRef } from 'react';
import { Toaster } from 'sonner';
import { MeshBackground } from '@/components/layout/MeshBackground';
import { Shell } from '@/components/layout/Shell';
import { CommandPalette } from '@/components/command/CommandPalette';
import { SettingsDialog } from '@/components/settings/SettingsDialog';
import { ShortcutsDialog } from '@/components/settings/ShortcutsDialog';
import { HistoryDrawer } from '@/components/history/HistoryDrawer';
import { DialogHost } from '@/lib/dialogs';
import { useUIStore } from '@/stores/uiStore';
import { useNotesStore } from '@/stores/notesStore';
import { useShortcuts } from '@/hooks/useShortcuts';
import { seedIfEmpty } from '@/db/seed';
import { rebuildIndex, updateNoteInIndex, removeNoteFromIndex } from '@/lib/search';
import type { Note } from '@/types';

export function App() {
  const hydrate = useUIStore((s) => s.hydrate);
  const load = useNotesStore((s) => s.load);
  const loaded = useNotesStore((s) => s.loaded);
  const notes = useNotesStore((s) => s.notes);
  const resolvedTheme = useUIStore((s) => s.resolvedTheme);

  useShortcuts();

  // Bootstrap: hydrate UI from meta, seed if empty, load notes/folders/tags.
  useEffect(() => {
    (async () => {
      await hydrate();
      await seedIfEmpty();
      await load();
    })();
  }, [hydrate, load]);

  // Keep MiniSearch index in sync with notes.
  const lastSnapshot = useRef<Map<string, Note>>(new Map());
  useEffect(() => {
    if (!loaded) return;
    const prev = lastSnapshot.current;
    if (prev.size === 0) {
      rebuildIndex(notes);
    } else {
      const next = new Map(notes.map((n) => [n.id, n]));
      // Find changes.
      for (const [id, n] of next) {
        const old = prev.get(id);
        if (!old || old.updatedAt !== n.updatedAt || old.trashed !== n.trashed) {
          updateNoteInIndex(n);
        }
      }
      for (const id of prev.keys()) {
        if (!next.has(id)) removeNoteFromIndex(id);
      }
    }
    lastSnapshot.current = new Map(notes.map((n) => [n.id, n]));
  }, [notes, loaded]);

  return (
    <>
      <MeshBackground />
      {loaded ? (
        <Shell />
      ) : (
        <div className="flex h-full items-center justify-center">
          <div className="flex items-center gap-2 text-sm text-[var(--fg-muted)]">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[var(--color-accent-soft)]" />
            Loading…
          </div>
        </div>
      )}
      <CommandPalette />
      <SettingsDialog />
      <ShortcutsDialog />
      <HistoryDrawer />
      <DialogHost />
      <Toaster
        position="bottom-right"
        theme={resolvedTheme}
        toastOptions={{
          className: 'glass-strong',
          style: {
            background: 'var(--glass-bg-strong)',
            color: 'var(--fg)',
            border: '1px solid var(--glass-border)',
            boxShadow: 'var(--glass-shadow)',
            backdropFilter: 'blur(20px) saturate(180%)',
          },
        }}
      />
    </>
  );
}
