import { Inbox, Pin, Clock, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { useNotesStore } from '@/stores/notesStore';
import type { SmartView } from '@/types';
import { cn } from '@/lib/cn';

const views: { key: SmartView; label: string; Icon: typeof Inbox }[] = [
  { key: 'all', label: 'All notes', Icon: Inbox },
  { key: 'pinned', label: 'Pinned', Icon: Pin },
  { key: 'recent', label: 'Recent', Icon: Clock },
  { key: 'trash', label: 'Trash', Icon: Trash2 },
];

export function SmartViews() {
  const notes = useNotesStore((s) => s.notes);
  const selection = useNotesStore((s) => s.selection);
  const setSelection = useNotesStore((s) => s.setSelection);

  const counts = useMemo(() => {
    const week = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return {
      all: notes.filter((n) => !n.trashed).length,
      pinned: notes.filter((n) => !n.trashed && n.pinned).length,
      recent: notes.filter((n) => !n.trashed && n.updatedAt > week).length,
      trash: notes.filter((n) => n.trashed).length,
    };
  }, [notes]);

  return (
    <nav className="flex flex-col gap-0.5 px-2">
      {views.map(({ key, label, Icon }) => {
        const active = selection.kind === 'smart' && selection.view === key;
        return (
          <button
            key={key}
            onClick={() => setSelection({ kind: 'smart', view: key })}
            className={cn(
              'group flex h-8 items-center gap-2 rounded-[var(--radius-sm)] px-2 text-sm transition',
              active
                ? 'bg-[var(--selected)] text-[var(--fg)]'
                : 'text-[var(--fg-muted)] hover:bg-[var(--hover)] hover:text-[var(--fg)]',
            )}
          >
            <Icon size={15} className={cn('shrink-0', active && 'text-[var(--color-accent-soft)]')} />
            <span className="flex-1 text-left">{label}</span>
            {counts[key] > 0 && (
              <span className="text-[11px] text-[var(--fg-subtle)] tabular-nums">
                {counts[key]}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
