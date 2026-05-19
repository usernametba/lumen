import { FileText, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useNotesStore } from '@/stores/notesStore';

interface Props {
  title?: string;
  hint?: string;
  showCreate?: boolean;
}

export function EmptyState({
  title = 'No notes here yet',
  hint = 'Create your first note to get started.',
  showCreate = true,
}: Props) {
  const createNote = useNotesStore((s) => s.createNote);

  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 py-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--hover)] text-[var(--fg-subtle)]">
        <FileText size={20} />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium text-[var(--fg)]">{title}</p>
        <p className="text-xs text-[var(--fg-muted)]">{hint}</p>
      </div>
      {showCreate && (
        <Button variant="primary" size="sm" onClick={() => createNote()}>
          <Plus size={13} /> New note
        </Button>
      )}
    </div>
  );
}
