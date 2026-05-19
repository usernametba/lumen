import { Command } from 'cmdk';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FileText,
  Plus,
  Pin,
  PinOff,
  Trash2,
  Sun,
  Moon,
  Settings,
  Folder as FolderIcon,
  Hash,
  Download,
  History,
  Keyboard,
  Inbox,
  Clock,
} from 'lucide-react';
import { useMemo } from 'react';
import { useNotesStore } from '@/stores/notesStore';
import { useUIStore } from '@/stores/uiStore';
import { exportNote, exportAll } from '@/lib/export';
import { promptDialog } from '@/lib/dialogs';
import { KeyHint } from '@/components/ui/KeyHint';

export function CommandPalette() {
  const open = useUIStore((s) => s.paletteOpen);
  const setOpen = useUIStore((s) => s.setPaletteOpen);
  const toggleDark = useUIStore((s) => s.toggleDark);
  const setSettingsOpen = useUIStore((s) => s.setSettingsOpen);
  const setShortcutsOpen = useUIStore((s) => s.setShortcutsOpen);
  const setHistoryOpen = useUIStore((s) => s.setHistoryOpen);

  const notes = useNotesStore((s) => s.notes);
  const folders = useNotesStore((s) => s.folders);
  const tags = useNotesStore((s) => s.tags);
  const activeNoteId = useNotesStore((s) => s.activeNoteId);
  const setActiveNote = useNotesStore((s) => s.setActiveNote);
  const createNote = useNotesStore((s) => s.createNote);
  const createFolder = useNotesStore((s) => s.createFolder);
  const setSelection = useNotesStore((s) => s.setSelection);
  const togglePin = useNotesStore((s) => s.togglePin);
  const trashNote = useNotesStore((s) => s.trashNote);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeNoteId) ?? null,
    [notes, activeNoteId],
  );

  const recent = useMemo(
    () =>
      notes
        .filter((n) => !n.trashed)
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, 8),
    [notes],
  );

  const run = (fn: () => void | Promise<void>) => () => {
    setOpen(false);
    setTimeout(() => fn(), 50);
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
                className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm"
              />
            </Dialog.Overlay>
            <Dialog.Content asChild>
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: -8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -8 }}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                className="fixed left-1/2 top-[15%] z-50 w-[min(560px,calc(100vw-2rem))] -translate-x-1/2"
              >
                <Dialog.Title className="sr-only">Command palette</Dialog.Title>
                <Command
                  className="glass-strong overflow-hidden rounded-[var(--radius-lg)] shadow-2xl"
                  loop
                >
                  <div className="flex items-center gap-2 border-b border-[var(--glass-border)] px-3.5 py-3">
                    <Command.Input
                      placeholder="Search notes or run a command…"
                      className="flex-1 bg-transparent text-sm text-[var(--fg)] outline-none placeholder:text-[var(--fg-subtle)]"
                    />
                    <KeyHint combo="Escape" />
                  </div>

                  <Command.List className="max-h-[420px] overflow-y-auto p-1.5">
                    <Command.Empty className="px-3 py-6 text-center text-sm text-[var(--fg-muted)]">
                      No matches.
                    </Command.Empty>

                    {recent.length > 0 && (
                      <Command.Group heading="Recent" className="cmd-group">
                        {recent.map((n) => (
                          <Command.Item
                            key={n.id}
                            value={`recent ${n.title} ${n.contentText.slice(0, 100)}`}
                            onSelect={run(() => setActiveNote(n.id))}
                            className="cmd-item"
                          >
                            <FileText size={13} className="text-[var(--fg-subtle)]" />
                            <span className="flex-1 truncate">{n.title || 'Untitled'}</span>
                            {n.pinned && <Pin size={11} className="text-[var(--color-accent-soft)]" />}
                          </Command.Item>
                        ))}
                      </Command.Group>
                    )}

                    <Command.Group heading="Actions" className="cmd-group">
                      <Command.Item
                        value="new note create"
                        onSelect={run(() => {
                          createNote();
                        })}
                        className="cmd-item"
                      >
                        <Plus size={13} className="text-[var(--color-accent-soft)]" />
                        <span className="flex-1">New note</span>
                        <KeyHint combo="Mod+N" />
                      </Command.Item>
                      <Command.Item
                        value="new folder"
                        onSelect={run(async () => {
                          const name = await promptDialog({
                            title: 'New folder',
                            placeholder: 'Folder name',
                            okLabel: 'Create',
                          });
                          if (name?.trim()) {
                            const id = await createFolder(name.trim());
                            setSelection({ kind: 'folder', id });
                          }
                        })}
                        className="cmd-item"
                      >
                        <FolderIcon size={13} className="text-[var(--fg-muted)]" />
                        <span className="flex-1">New folder</span>
                      </Command.Item>

                      {activeNote && !activeNote.trashed && (
                        <>
                          <Command.Item
                            value={activeNote.pinned ? 'unpin note' : 'pin note'}
                            onSelect={run(() => togglePin(activeNote.id))}
                            className="cmd-item"
                          >
                            {activeNote.pinned ? <PinOff size={13} /> : <Pin size={13} />}
                            <span className="flex-1">
                              {activeNote.pinned ? 'Unpin current note' : 'Pin current note'}
                            </span>
                            <KeyHint combo="Mod+P" />
                          </Command.Item>
                          <Command.Item
                            value="trash current note"
                            onSelect={run(() => trashNote(activeNote.id))}
                            className="cmd-item"
                          >
                            <Trash2 size={13} />
                            <span className="flex-1">Move current note to trash</span>
                            <KeyHint combo="Mod+Backspace" />
                          </Command.Item>
                          <Command.Item
                            value="export current note md"
                            onSelect={run(() => exportNote(activeNote, 'md'))}
                            className="cmd-item"
                          >
                            <Download size={13} />
                            <span className="flex-1">Export current note as Markdown</span>
                          </Command.Item>
                          <Command.Item
                            value="version history"
                            onSelect={run(() => setHistoryOpen(true))}
                            className="cmd-item"
                          >
                            <History size={13} />
                            <span className="flex-1">Show version history</span>
                          </Command.Item>
                        </>
                      )}

                      <Command.Item
                        value="toggle dark light theme"
                        onSelect={run(toggleDark)}
                        className="cmd-item"
                      >
                        <Sun size={13} className="text-[var(--fg-muted)]" />
                        <span className="flex-1">Toggle theme</span>
                        <KeyHint combo="Mod+Shift+D" />
                      </Command.Item>

                      <Command.Item
                        value="export all notes backup"
                        onSelect={run(exportAll)}
                        className="cmd-item"
                      >
                        <Download size={13} />
                        <span className="flex-1">Export all notes</span>
                      </Command.Item>

                      <Command.Item
                        value="settings preferences"
                        onSelect={run(() => setSettingsOpen(true))}
                        className="cmd-item"
                      >
                        <Settings size={13} />
                        <span className="flex-1">Open settings</span>
                        <KeyHint combo="Mod+," />
                      </Command.Item>

                      <Command.Item
                        value="keyboard shortcuts cheatsheet"
                        onSelect={run(() => setShortcutsOpen(true))}
                        className="cmd-item"
                      >
                        <Keyboard size={13} />
                        <span className="flex-1">Show shortcuts</span>
                        <KeyHint combo="Mod+/" />
                      </Command.Item>
                    </Command.Group>

                    <Command.Group heading="Navigate" className="cmd-group">
                      <Command.Item
                        value="all notes"
                        onSelect={run(() => setSelection({ kind: 'smart', view: 'all' }))}
                        className="cmd-item"
                      >
                        <Inbox size={13} />
                        <span className="flex-1">Go to All notes</span>
                      </Command.Item>
                      <Command.Item
                        value="pinned"
                        onSelect={run(() => setSelection({ kind: 'smart', view: 'pinned' }))}
                        className="cmd-item"
                      >
                        <Pin size={13} />
                        <span className="flex-1">Go to Pinned</span>
                      </Command.Item>
                      <Command.Item
                        value="recent"
                        onSelect={run(() => setSelection({ kind: 'smart', view: 'recent' }))}
                        className="cmd-item"
                      >
                        <Clock size={13} />
                        <span className="flex-1">Go to Recent</span>
                      </Command.Item>
                      <Command.Item
                        value="trash"
                        onSelect={run(() => setSelection({ kind: 'smart', view: 'trash' }))}
                        className="cmd-item"
                      >
                        <Trash2 size={13} />
                        <span className="flex-1">Go to Trash</span>
                      </Command.Item>

                      {folders.map((f) => (
                        <Command.Item
                          key={f.id}
                          value={`folder ${f.name}`}
                          onSelect={run(() => setSelection({ kind: 'folder', id: f.id }))}
                          className="cmd-item"
                        >
                          <span>{f.emoji ?? <FolderIcon size={13} />}</span>
                          <span className="flex-1 truncate">{f.name}</span>
                        </Command.Item>
                      ))}
                      {tags.map((t) => (
                        <Command.Item
                          key={t.id}
                          value={`tag ${t.name}`}
                          onSelect={run(() => setSelection({ kind: 'tag', id: t.id }))}
                          className="cmd-item"
                        >
                          <span
                            className="inline-block h-2 w-2 rounded-full"
                            style={{ background: `oklch(0.72 0.16 ${t.color})` }}
                          />
                          <Hash size={11} className="text-[var(--fg-subtle)]" />
                          <span className="flex-1 truncate">{t.name}</span>
                        </Command.Item>
                      ))}
                    </Command.Group>
                  </Command.List>

                  <style>{`
                    .cmd-group [cmdk-group-heading] {
                      padding: 0.5rem 0.75rem 0.25rem;
                      font-size: 10px;
                      letter-spacing: 0.08em;
                      text-transform: uppercase;
                      color: var(--fg-subtle);
                      font-weight: 600;
                    }
                    .cmd-item {
                      display: flex;
                      align-items: center;
                      gap: 0.625rem;
                      padding: 0.45rem 0.625rem;
                      border-radius: var(--radius-xs);
                      font-size: 13px;
                      color: var(--fg);
                      cursor: pointer;
                      user-select: none;
                    }
                    .cmd-item[data-selected="true"] {
                      background: var(--selected);
                    }
                  `}</style>
                </Command>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
