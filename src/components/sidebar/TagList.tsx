import { Hash, Plus } from 'lucide-react';
import * as ContextMenu from '@radix-ui/react-context-menu';
import { useNotesStore } from '@/stores/notesStore';
import { cn } from '@/lib/cn';
import { promptDialog, confirmDialog } from '@/lib/dialogs';
import type { Tag } from '@/types';

export function TagList() {
  const tags = useNotesStore((s) => s.tags);
  const notes = useNotesStore((s) => s.notes);
  const selection = useNotesStore((s) => s.selection);
  const setSelection = useNotesStore((s) => s.setSelection);
  const createTag = useNotesStore((s) => s.createTag);

  const onNew = async () => {
    const name = await promptDialog({
      title: 'New tag',
      placeholder: 'Tag name',
      okLabel: 'Create',
    });
    if (name?.trim()) await createTag(name.trim());
  };

  const sorted = [...tags].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="flex flex-col gap-1 px-2">
      <div className="flex items-center justify-between px-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
          Tags
        </span>
        <button
          onClick={onNew}
          className="rounded p-0.5 text-[var(--fg-subtle)] transition hover:bg-[var(--hover)] hover:text-[var(--fg)]"
          title="New tag"
        >
          <Plus size={13} />
        </button>
      </div>
      <div className="flex flex-col gap-0.5">
        {sorted.map((t) => {
          const count = notes.filter((n) => !n.trashed && n.tagIds.includes(t.id)).length;
          const active = selection.kind === 'tag' && selection.id === t.id;
          return (
            <TagRow
              key={t.id}
              tag={t}
              active={active}
              count={count}
              onSelect={() => setSelection({ kind: 'tag', id: t.id })}
            />
          );
        })}
        {sorted.length === 0 && (
          <div className="px-2 py-1 text-xs text-[var(--fg-subtle)]">No tags yet</div>
        )}
      </div>
    </div>
  );
}

function TagRow({
  tag,
  active,
  count,
  onSelect,
}: {
  tag: Tag;
  active: boolean;
  count: number;
  onSelect: () => void;
}) {
  const renameTag = useNotesStore((s) => s.renameTag);
  const deleteTag = useNotesStore((s) => s.deleteTag);

  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild>
        <button
          onClick={onSelect}
          className={cn(
            'flex h-8 items-center gap-2 rounded-[var(--radius-sm)] px-2 text-sm transition',
            active
              ? 'bg-[var(--selected)] text-[var(--fg)]'
              : 'text-[var(--fg-muted)] hover:bg-[var(--hover)] hover:text-[var(--fg)]',
          )}
        >
          <span
            className="inline-block h-2 w-2 shrink-0 rounded-full"
            style={{ background: `oklch(0.7 0.16 ${tag.color})` }}
          />
          <Hash size={12} className="shrink-0 text-[var(--fg-subtle)]" />
          <span className="flex-1 truncate text-left">{tag.name}</span>
          {count > 0 && (
            <span className="text-[11px] text-[var(--fg-subtle)] tabular-nums">{count}</span>
          )}
        </button>
      </ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Content className="glass-strong z-50 min-w-[160px] rounded-[var(--radius-md)] p-1 text-sm">
          <ContextMenu.Item
            onSelect={async () => {
              const name = await promptDialog({
                title: 'Rename tag',
                defaultValue: tag.name,
                okLabel: 'Rename',
              });
              if (name?.trim()) renameTag(tag.id, name.trim());
            }}
            className="flex h-8 cursor-pointer items-center rounded-[var(--radius-xs)] px-2 outline-none focus:bg-[var(--hover)]"
          >
            Rename…
          </ContextMenu.Item>
          <ContextMenu.Separator className="my-1 h-px bg-[var(--glass-border)]" />
          <ContextMenu.Item
            onSelect={async () => {
              const ok = await confirmDialog({
                title: `Delete tag "${tag.name}"?`,
                description: 'This will remove the tag from every note that uses it.',
                okLabel: 'Delete tag',
                danger: true,
              });
              if (ok) deleteTag(tag.id);
            }}
            className="flex h-8 cursor-pointer items-center rounded-[var(--radius-xs)] px-2 text-[oklch(0.65_0.2_25)] outline-none focus:bg-[oklch(0.65_0.2_25)]/14"
          >
            Delete tag
          </ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}
