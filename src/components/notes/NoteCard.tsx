import { Pin, CheckCircle2, Circle } from 'lucide-react';
import * as ContextMenu from '@radix-ui/react-context-menu';
import { motion } from 'framer-motion';
import { useNotesStore } from '@/stores/notesStore';
import type { Note } from '@/types';
import { cn } from '@/lib/cn';
import { smartDate } from '@/lib/time';
import { confirmDialog } from '@/lib/dialogs';

interface Props {
  note: Note;
  active: boolean;
  onSelect: () => void;
}

export function NoteCard({ note, active, onSelect }: Props) {
  const togglePin = useNotesStore((s) => s.togglePin);
  const trashNote = useNotesStore((s) => s.trashNote);
  const restoreNote = useNotesStore((s) => s.restoreNote);
  const purgeNote = useNotesStore((s) => s.purgeNote);
  const tags = useNotesStore((s) => s.tags);
  const multiSelectMode = useNotesStore((s) => s.multiSelectMode);
  const selectedIds = useNotesStore((s) => s.selectedIds);
  const toggleSelected = useNotesStore((s) => s.toggleSelected);

  const isSelected = selectedIds.has(note.id);
  const noteTags = tags.filter((t) => note.tagIds.includes(t.id));

  const title = note.title.trim() || 'Untitled';
  const preview = note.contentText.trim() || 'No additional text';

  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild>
        <motion.button
          layout
          onClick={() => (multiSelectMode ? toggleSelected(note.id) : onSelect())}
          whileHover={{ y: -1 }}
          transition={{ type: 'spring', stiffness: 500, damping: 40 }}
          className={cn(
            'group relative flex w-full flex-col gap-1.5 rounded-[var(--radius-md)] p-3 text-left transition',
            active
              ? 'glass-strong shadow-sm ring-1 ring-[var(--color-accent-soft)]/30'
              : 'hover:bg-[var(--hover)]',
          )}
        >
          {multiSelectMode && (
            <div className="absolute right-2 top-2 text-[var(--color-accent-soft)]">
              {isSelected ? <CheckCircle2 size={16} /> : <Circle size={16} className="text-[var(--fg-subtle)]" />}
            </div>
          )}

          <div className="flex items-center gap-1.5">
            {note.pinned && (
              <Pin size={11} className="shrink-0 text-[var(--color-accent-soft)]" />
            )}
            <span className="flex-1 truncate text-sm font-semibold text-[var(--fg)]">
              {title}
            </span>
          </div>

          <p className="line-clamp-2 text-xs leading-relaxed text-[var(--fg-muted)]">
            {preview}
          </p>

          <div className="mt-0.5 flex items-center justify-between gap-2">
            <span className="text-[10.5px] text-[var(--fg-subtle)] tabular-nums">
              {smartDate(note.updatedAt)}
            </span>
            {noteTags.length > 0 && (
              <div className="flex gap-1">
                {noteTags.slice(0, 3).map((t) => (
                  <span
                    key={t.id}
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: `oklch(0.72 0.16 ${t.color})` }}
                    title={t.name}
                  />
                ))}
              </div>
            )}
          </div>
        </motion.button>
      </ContextMenu.Trigger>

      <ContextMenu.Portal>
        <ContextMenu.Content className="glass-strong z-50 min-w-[180px] rounded-[var(--radius-md)] p-1 text-sm">
          {note.trashed ? (
            <>
              <MenuItem onSelect={() => restoreNote(note.id)}>Restore</MenuItem>
              <Sep />
              <MenuItem
                onSelect={async () => {
                  const ok = await confirmDialog({
                    title: 'Delete forever?',
                    description: 'This note will be permanently removed and cannot be restored.',
                    okLabel: 'Delete forever',
                    danger: true,
                  });
                  if (ok) purgeNote(note.id);
                }}
                danger
              >
                Delete forever
              </MenuItem>
            </>
          ) : (
            <>
              <MenuItem onSelect={() => togglePin(note.id)}>
                {note.pinned ? 'Unpin' : 'Pin to top'}
              </MenuItem>
              <Sep />
              <MenuItem onSelect={() => trashNote(note.id)} danger>
                Move to trash
              </MenuItem>
            </>
          )}
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}

function MenuItem({
  children,
  onSelect,
  danger,
}: {
  children: React.ReactNode;
  onSelect: () => void;
  danger?: boolean;
}) {
  return (
    <ContextMenu.Item
      onSelect={onSelect}
      className={cn(
        'flex h-8 cursor-pointer items-center rounded-[var(--radius-xs)] px-2 outline-none transition',
        danger
          ? 'text-[oklch(0.65_0.2_25)] focus:bg-[oklch(0.65_0.2_25)]/14'
          : 'text-[var(--fg)] focus:bg-[var(--hover)]',
      )}
    >
      {children}
    </ContextMenu.Item>
  );
}

function Sep() {
  return <ContextMenu.Separator className="my-1 h-px bg-[var(--glass-border)]" />;
}
