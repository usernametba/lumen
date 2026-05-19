import { useMemo, useState } from 'react';
import { ArrowUpDown, CheckSquare, Plus, Search, Trash2, X } from 'lucide-react';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { AnimatePresence, motion } from 'framer-motion';
import { GlassPanel } from './GlassPanel';
import { NoteCard } from '@/components/notes/NoteCard';
import { EmptyState } from '@/components/notes/EmptyState';
import { Button } from '@/components/ui/Button';
import { Tooltip } from '@/components/ui/Tooltip';
import { useNotesStore, filteredNotes } from '@/stores/notesStore';
import { useSearchStore } from '@/stores/searchStore';
import { searchNotes } from '@/lib/search';
import { cn } from '@/lib/cn';
import { confirmDialog } from '@/lib/dialogs';
import type { SortMode } from '@/types';

const sortLabels: Record<SortMode, string> = {
  modified: 'Last modified',
  created: 'Date created',
  title: 'Title',
};

export function NoteList() {
  const selection = useNotesStore((s) => s.selection);
  const sort = useNotesStore((s) => s.sort);
  const setSort = useNotesStore((s) => s.setSort);
  const notes = useNotesStore((s) => s.notes);
  const folders = useNotesStore((s) => s.folders);
  const tags = useNotesStore((s) => s.tags);
  const activeNoteId = useNotesStore((s) => s.activeNoteId);
  const setActiveNote = useNotesStore((s) => s.setActiveNote);
  const createNote = useNotesStore((s) => s.createNote);
  const multiSelectMode = useNotesStore((s) => s.multiSelectMode);
  const toggleMultiSelect = useNotesStore((s) => s.toggleMultiSelect);
  const selectedIds = useNotesStore((s) => s.selectedIds);
  const trashMany = useNotesStore((s) => s.trashMany);
  const emptyTrash = useNotesStore((s) => s.emptyTrash);

  const query = useSearchStore((s) => s.query);
  const setQuery = useSearchStore((s) => s.setQuery);

  const heading = useMemo(() => {
    if (selection.kind === 'smart') {
      return { all: 'All notes', pinned: 'Pinned', recent: 'Recent', trash: 'Trash' }[selection.view];
    }
    if (selection.kind === 'folder') {
      const f = folders.find((x) => x.id === selection.id);
      return f ? `${f.emoji ? `${f.emoji} ` : ''}${f.name}` : 'Folder';
    }
    const t = tags.find((x) => x.id === selection.id);
    return t ? `#${t.name}` : 'Tag';
  }, [selection, folders, tags]);

  const visible = useMemo(() => {
    const base = filteredNotes(notes, selection, sort);
    if (!query.trim()) return base;
    const matched = new Set(searchNotes(query));
    return base.filter((n) => matched.has(n.id));
  }, [notes, selection, sort, query]);

  const isTrash = selection.kind === 'smart' && selection.view === 'trash';

  return (
    <GlassPanel className="flex h-full flex-col">
      <header className="flex items-center justify-between gap-2 px-4 py-3">
        <h2 className="truncate text-sm font-semibold text-[var(--fg)]">{heading}</h2>
        <div className="flex items-center gap-0.5">
          <Dropdown.Root>
            <Dropdown.Trigger asChild>
              <Tooltip content="Sort">
                <Button variant="ghost" size="icon">
                  <ArrowUpDown size={13} />
                </Button>
              </Tooltip>
            </Dropdown.Trigger>
            <Dropdown.Portal>
              <Dropdown.Content
                className="glass-strong z-50 mt-1 min-w-[170px] rounded-[var(--radius-md)] p-1 text-sm shadow-lg"
                align="end"
              >
                {(Object.keys(sortLabels) as SortMode[]).map((s) => (
                  <Dropdown.Item
                    key={s}
                    onSelect={() => setSort(s)}
                    className={cn(
                      'flex h-8 cursor-pointer items-center justify-between rounded-[var(--radius-xs)] px-2 outline-none focus:bg-[var(--hover)]',
                      sort === s && 'text-[var(--color-accent-soft)]',
                    )}
                  >
                    <span>{sortLabels[s]}</span>
                    {sort === s && <span className="text-[10px]">✓</span>}
                  </Dropdown.Item>
                ))}
              </Dropdown.Content>
            </Dropdown.Portal>
          </Dropdown.Root>

          <Tooltip content={multiSelectMode ? 'Exit selection' : 'Select multiple'}>
            <Button variant="ghost" size="icon" onClick={toggleMultiSelect}>
              {multiSelectMode ? <X size={13} /> : <CheckSquare size={13} />}
            </Button>
          </Tooltip>

          {!isTrash && (
            <Tooltip content="New note">
              <Button variant="ghost" size="icon" onClick={() => createNote()}>
                <Plus size={14} />
              </Button>
            </Tooltip>
          )}
        </div>
      </header>

      <div className="px-3 pb-2">
        <div className="flex items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--hover)] px-2.5 py-1.5">
          <Search size={12} className="text-[var(--fg-subtle)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter…"
            className="flex-1 bg-transparent text-xs text-[var(--fg)] outline-none placeholder:text-[var(--fg-subtle)]"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="text-[var(--fg-subtle)] hover:text-[var(--fg)]"
            >
              <X size={11} />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-2">
        {visible.length === 0 ? (
          <EmptyState
            title={query ? 'No matches' : isTrash ? 'Trash is empty' : 'No notes yet'}
            hint={query ? 'Try a different search term.' : isTrash ? 'Deleted notes will appear here.' : 'Create your first note to get started.'}
            showCreate={!query && !isTrash}
          />
        ) : (
          <div className="flex flex-col gap-1">
            {visible.map((n) => (
              <NoteCard
                key={n.id}
                note={n}
                active={n.id === activeNoteId && !multiSelectMode}
                onSelect={() => setActiveNote(n.id)}
              />
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {multiSelectMode && selectedIds.size > 0 && (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            className="glass-strong absolute inset-x-3 bottom-3 flex items-center justify-between rounded-[var(--radius-md)] px-3 py-2 text-sm shadow-lg"
          >
            <span className="text-[var(--fg-muted)]">
              <strong className="text-[var(--fg)]">{selectedIds.size}</strong> selected
            </span>
            <div className="flex gap-1">
              <Button
                variant="danger"
                size="sm"
                onClick={async () => {
                  const n = selectedIds.size;
                  const ok = await confirmDialog({
                    title: `Move ${n} ${n === 1 ? 'note' : 'notes'} to trash?`,
                    description: 'You can restore them from Trash within 30 days.',
                    okLabel: 'Move to trash',
                    danger: true,
                  });
                  if (ok) trashMany([...selectedIds]);
                }}
              >
                <Trash2 size={12} /> Trash
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {isTrash && visible.length > 0 && (
        <div className="border-t border-[var(--glass-border)] px-3 py-2">
          <Button
            variant="danger"
            size="sm"
            className="w-full"
            onClick={async () => {
              const ok = await confirmDialog({
                title: 'Empty trash?',
                description: 'This will permanently delete every note currently in the trash. This cannot be undone.',
                okLabel: 'Empty trash',
                danger: true,
              });
              if (ok) emptyTrash();
            }}
          >
            <Trash2 size={12} /> Empty trash
          </Button>
        </div>
      )}
    </GlassPanel>
  );
}
