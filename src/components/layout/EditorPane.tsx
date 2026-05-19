import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Pin,
  PinOff,
  Trash2,
  MoreHorizontal,
  History,
  Download,
  Tag as TagIcon,
  FolderInput,
  RotateCcw,
  Check,
  PanelLeftOpen,
  Folder as FolderIcon,
} from 'lucide-react';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { GlassPanel } from './GlassPanel';
import { Editor } from '@/components/editor/Editor';
import { Button } from '@/components/ui/Button';
import { Tooltip } from '@/components/ui/Tooltip';
import { useNotesStore } from '@/stores/notesStore';
import { useUIStore } from '@/stores/uiStore';
import { useDebouncedCallback } from '@/hooks/useDebounce';
import { fullDate } from '@/lib/time';
import { exportNote } from '@/lib/export';
import { cn } from '@/lib/cn';
import { promptDialog, confirmDialog } from '@/lib/dialogs';
import type { JSONContent } from '@tiptap/react';

export function EditorPane() {
  const activeNoteId = useNotesStore((s) => s.activeNoteId);
  const notes = useNotesStore((s) => s.notes);
  const folders = useNotesStore((s) => s.folders);
  const tags = useNotesStore((s) => s.tags);
  const setNoteContent = useNotesStore((s) => s.setNoteContent);
  const setNoteTitle = useNotesStore((s) => s.setNoteTitle);
  const togglePin = useNotesStore((s) => s.togglePin);
  const trashNote = useNotesStore((s) => s.trashNote);
  const restoreNote = useNotesStore((s) => s.restoreNote);
  const purgeNote = useNotesStore((s) => s.purgeNote);
  const snapshotNote = useNotesStore((s) => s.snapshotNote);
  const setNoteFolder = useNotesStore((s) => s.setNoteFolder);
  const addTagToNote = useNotesStore((s) => s.addTagToNote);
  const removeTagFromNote = useNotesStore((s) => s.removeTagFromNote);
  const createTag = useNotesStore((s) => s.createTag);

  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const setHistoryOpen = useUIStore((s) => s.setHistoryOpen);

  const note = useMemo(
    () => notes.find((n) => n.id === activeNoteId) ?? null,
    [notes, activeNoteId],
  );

  const [saved, setSaved] = useState(true);
  const [titleDraft, setTitleDraft] = useState(note?.title ?? '');
  const lastSnapshot = useRef<{ noteId: string; at: number } | null>(null);

  useEffect(() => {
    setTitleDraft(note?.title ?? '');
    setSaved(true);
  }, [note?.id]);

  const persist = useDebouncedCallback(async (id: string, json: JSONContent) => {
    // First edit of a new session → snapshot before applying.
    const last = lastSnapshot.current;
    const now = Date.now();
    if (!last || last.noteId !== id || now - last.at > 5 * 60 * 1000) {
      await snapshotNote(id);
      lastSnapshot.current = { noteId: id, at: now };
    }
    await setNoteContent(id, json);
    setSaved(true);
  }, 600);

  const persistTitle = useDebouncedCallback(async (id: string, title: string) => {
    await setNoteTitle(id, title);
    setSaved(true);
  }, 400);

  const onContentChange = useCallback(
    (json: JSONContent) => {
      if (!note) return;
      setSaved(false);
      persist(note.id, json);
    },
    [note, persist],
  );

  const onTitleChange = useCallback(
    (v: string) => {
      if (!note) return;
      setTitleDraft(v);
      setSaved(false);
      persistTitle(note.id, v);
    },
    [note, persistTitle],
  );

  if (!note) {
    return (
      <GlassPanel className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-center">
          {sidebarCollapsed && (
            <Button variant="subtle" size="sm" onClick={toggleSidebar}>
              <PanelLeftOpen size={13} /> Show sidebar
            </Button>
          )}
          <p className="text-sm text-[var(--fg-muted)]">Select a note or create a new one.</p>
        </div>
      </GlassPanel>
    );
  }

  const folder = folders.find((f) => f.id === note.folderId);
  const noteTags = tags.filter((t) => note.tagIds.includes(t.id));
  const availableTags = tags.filter((t) => !note.tagIds.includes(t.id));

  return (
    <GlassPanel className="flex h-full flex-col">
      <header className="flex items-center justify-between gap-2 border-b border-[var(--glass-border)] px-5 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          {sidebarCollapsed && (
            <Tooltip content="Show sidebar">
              <Button variant="ghost" size="icon" onClick={toggleSidebar}>
                <PanelLeftOpen size={13} />
              </Button>
            </Tooltip>
          )}
          {folder && (
            <span className="flex items-center gap-1 text-[11px] text-[var(--fg-subtle)]">
              <FolderIcon size={11} />
              <span className="truncate">{folder.name}</span>
            </span>
          )}
          <AnimatePresence mode="wait">
            {saved ? (
              <motion.span
                key="saved"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-1 text-[11px] text-[var(--fg-subtle)]"
              >
                <Check size={11} className="text-[oklch(0.7_0.16_150)]" /> Saved
              </motion.span>
            ) : (
              <motion.span
                key="saving"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-[11px] text-[var(--fg-subtle)]"
              >
                Saving…
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-0.5">
          {!note.trashed && (
            <Tooltip content={note.pinned ? 'Unpin' : 'Pin to top'}>
              <Button variant="ghost" size="icon" onClick={() => togglePin(note.id)}>
                {note.pinned ? (
                  <PinOff size={13} className="text-[var(--color-accent-soft)]" />
                ) : (
                  <Pin size={13} />
                )}
              </Button>
            </Tooltip>
          )}

          {!note.trashed && (
            <Dropdown.Root>
              <Dropdown.Trigger asChild>
                <Tooltip content="Move to folder">
                  <Button variant="ghost" size="icon">
                    <FolderInput size={13} />
                  </Button>
                </Tooltip>
              </Dropdown.Trigger>
              <Dropdown.Portal>
                <Dropdown.Content
                  align="end"
                  className="glass-strong z-50 mt-1 max-h-72 min-w-[200px] overflow-y-auto rounded-[var(--radius-md)] p-1 text-sm shadow-lg"
                >
                  <Dropdown.Item
                    onSelect={() => setNoteFolder(note.id, null)}
                    className="flex h-8 cursor-pointer items-center gap-2 rounded-[var(--radius-xs)] px-2 outline-none focus:bg-[var(--hover)]"
                  >
                    <span className="text-[var(--fg-subtle)]">—</span>
                    <span>No folder</span>
                  </Dropdown.Item>
                  {folders.map((f) => (
                    <Dropdown.Item
                      key={f.id}
                      onSelect={() => setNoteFolder(note.id, f.id)}
                      className="flex h-8 cursor-pointer items-center gap-2 rounded-[var(--radius-xs)] px-2 outline-none focus:bg-[var(--hover)]"
                    >
                      <span>{f.emoji ?? <FolderIcon size={12} />}</span>
                      <span className="truncate">{f.name}</span>
                    </Dropdown.Item>
                  ))}
                </Dropdown.Content>
              </Dropdown.Portal>
            </Dropdown.Root>
          )}

          {!note.trashed && (
            <Dropdown.Root>
              <Dropdown.Trigger asChild>
                <Tooltip content="Tags">
                  <Button variant="ghost" size="icon">
                    <TagIcon size={13} />
                  </Button>
                </Tooltip>
              </Dropdown.Trigger>
              <Dropdown.Portal>
                <Dropdown.Content
                  align="end"
                  className="glass-strong z-50 mt-1 max-h-72 min-w-[200px] overflow-y-auto rounded-[var(--radius-md)] p-1 text-sm shadow-lg"
                >
                  {noteTags.length > 0 && (
                    <>
                      <div className="px-2 pt-1 pb-1 text-[10px] uppercase tracking-wider text-[var(--fg-subtle)]">
                        Applied
                      </div>
                      {noteTags.map((t) => (
                        <Dropdown.Item
                          key={t.id}
                          onSelect={() => removeTagFromNote(note.id, t.id)}
                          className="flex h-8 cursor-pointer items-center gap-2 rounded-[var(--radius-xs)] px-2 outline-none focus:bg-[var(--hover)]"
                        >
                          <span
                            className="inline-block h-2 w-2 rounded-full"
                            style={{ background: `oklch(0.72 0.16 ${t.color})` }}
                          />
                          <span className="flex-1 truncate">{t.name}</span>
                          <Check size={11} className="text-[var(--color-accent-soft)]" />
                        </Dropdown.Item>
                      ))}
                      {availableTags.length > 0 && <div className="my-1 h-px bg-[var(--glass-border)]" />}
                    </>
                  )}
                  {availableTags.map((t) => (
                    <Dropdown.Item
                      key={t.id}
                      onSelect={() => addTagToNote(note.id, t.id)}
                      className="flex h-8 cursor-pointer items-center gap-2 rounded-[var(--radius-xs)] px-2 outline-none focus:bg-[var(--hover)]"
                    >
                      <span
                        className="inline-block h-2 w-2 rounded-full"
                        style={{ background: `oklch(0.72 0.16 ${t.color})` }}
                      />
                      <span className="flex-1 truncate">{t.name}</span>
                    </Dropdown.Item>
                  ))}
                  <Dropdown.Item
                    onSelect={async () => {
                      const name = await promptDialog({
                        title: 'New tag',
                        placeholder: 'Tag name',
                        okLabel: 'Create',
                      });
                      if (!name?.trim()) return;
                      const id = await createTag(name.trim());
                      await addTagToNote(note.id, id);
                    }}
                    className="flex h-8 cursor-pointer items-center gap-2 rounded-[var(--radius-xs)] px-2 text-[var(--fg-muted)] outline-none focus:bg-[var(--hover)]"
                  >
                    <span className="text-[var(--fg-subtle)]">+</span>
                    Create new tag…
                  </Dropdown.Item>
                </Dropdown.Content>
              </Dropdown.Portal>
            </Dropdown.Root>
          )}

          {!note.trashed && (
            <Tooltip content="Version history">
              <Button variant="ghost" size="icon" onClick={() => setHistoryOpen(true)}>
                <History size={13} />
              </Button>
            </Tooltip>
          )}

          <Dropdown.Root>
            <Dropdown.Trigger asChild>
              <Tooltip content="More">
                <Button variant="ghost" size="icon">
                  <MoreHorizontal size={13} />
                </Button>
              </Tooltip>
            </Dropdown.Trigger>
            <Dropdown.Portal>
              <Dropdown.Content
                align="end"
                className="glass-strong z-50 mt-1 min-w-[180px] rounded-[var(--radius-md)] p-1 text-sm shadow-lg"
              >
                <Dropdown.Sub>
                  <Dropdown.SubTrigger className="flex h-8 cursor-pointer items-center gap-2 rounded-[var(--radius-xs)] px-2 outline-none data-[state=open]:bg-[var(--hover)] focus:bg-[var(--hover)]">
                    <Download size={12} />
                    <span className="flex-1">Export as…</span>
                    <span className="text-[var(--fg-subtle)]">›</span>
                  </Dropdown.SubTrigger>
                  <Dropdown.Portal>
                    <Dropdown.SubContent
                      className="glass-strong z-50 ml-1 min-w-[140px] rounded-[var(--radius-md)] p-1 text-sm shadow-lg"
                    >
                      <Dropdown.Item
                        onSelect={() => exportNote(note, 'md')}
                        className="flex h-8 cursor-pointer items-center rounded-[var(--radius-xs)] px-2 outline-none focus:bg-[var(--hover)]"
                      >
                        Markdown (.md)
                      </Dropdown.Item>
                      <Dropdown.Item
                        onSelect={() => exportNote(note, 'html')}
                        className="flex h-8 cursor-pointer items-center rounded-[var(--radius-xs)] px-2 outline-none focus:bg-[var(--hover)]"
                      >
                        HTML (.html)
                      </Dropdown.Item>
                      <Dropdown.Item
                        onSelect={() => exportNote(note, 'json')}
                        className="flex h-8 cursor-pointer items-center rounded-[var(--radius-xs)] px-2 outline-none focus:bg-[var(--hover)]"
                      >
                        JSON (.json)
                      </Dropdown.Item>
                      <Dropdown.Item
                        onSelect={() => exportNote(note, 'pdf')}
                        className="flex h-8 cursor-pointer items-center rounded-[var(--radius-xs)] px-2 outline-none focus:bg-[var(--hover)]"
                      >
                        PDF (print)
                      </Dropdown.Item>
                    </Dropdown.SubContent>
                  </Dropdown.Portal>
                </Dropdown.Sub>
                <Dropdown.Separator className="my-1 h-px bg-[var(--glass-border)]" />
                {note.trashed ? (
                  <>
                    <Dropdown.Item
                      onSelect={() => restoreNote(note.id)}
                      className="flex h-8 cursor-pointer items-center gap-2 rounded-[var(--radius-xs)] px-2 outline-none focus:bg-[var(--hover)]"
                    >
                      <RotateCcw size={12} /> Restore
                    </Dropdown.Item>
                    <Dropdown.Item
                      onSelect={async () => {
                        const ok = await confirmDialog({
                          title: 'Delete forever?',
                          description: 'This note will be permanently removed and cannot be restored.',
                          okLabel: 'Delete forever',
                          danger: true,
                        });
                        if (ok) purgeNote(note.id);
                      }}
                      className="flex h-8 cursor-pointer items-center gap-2 rounded-[var(--radius-xs)] px-2 text-[oklch(0.65_0.2_25)] outline-none focus:bg-[oklch(0.65_0.2_25)]/14"
                    >
                      <Trash2 size={12} /> Delete forever
                    </Dropdown.Item>
                  </>
                ) : (
                  <Dropdown.Item
                    onSelect={() => trashNote(note.id)}
                    className="flex h-8 cursor-pointer items-center gap-2 rounded-[var(--radius-xs)] px-2 text-[oklch(0.65_0.2_25)] outline-none focus:bg-[oklch(0.65_0.2_25)]/14"
                  >
                    <Trash2 size={12} /> Move to trash
                  </Dropdown.Item>
                )}
              </Dropdown.Content>
            </Dropdown.Portal>
          </Dropdown.Root>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-10 py-10 pb-32">
          <input
            value={titleDraft}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="Untitled"
            disabled={note.trashed}
            className={cn(
              'mb-4 w-full bg-transparent text-[34px] font-bold leading-tight tracking-tight outline-none placeholder:text-[var(--fg-subtle)] text-[var(--fg)]',
              note.trashed && 'opacity-60',
            )}
            spellCheck
          />

          {noteTags.length > 0 && (
            <div className="mb-5 flex flex-wrap gap-1.5">
              {noteTags.map((t) => (
                <span
                  key={t.id}
                  className="inline-flex h-6 items-center gap-1 rounded-full px-2 text-[11px]"
                  style={{
                    background: `oklch(0.72 0.16 ${t.color} / 0.16)`,
                    color: `oklch(0.55 0.16 ${t.color})`,
                  }}
                >
                  #{t.name}
                </span>
              ))}
            </div>
          )}

          <Editor
            noteId={note.id}
            value={note.contentJSON}
            onChange={onContentChange}
            editable={!note.trashed}
          />
        </div>
      </div>

      <footer className="flex items-center justify-between border-t border-[var(--glass-border)] px-5 py-1.5 text-[11px] text-[var(--fg-subtle)]">
        <span>Updated {fullDate(note.updatedAt)}</span>
        <span className="tabular-nums">
          {note.contentText.split(/\s+/).filter(Boolean).length} words
        </span>
      </footer>
    </GlassPanel>
  );
}
