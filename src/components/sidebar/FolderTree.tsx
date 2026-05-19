import { useState } from 'react';
import { Folder as FolderIcon, Plus } from 'lucide-react';
import { Reorder } from 'framer-motion';
import * as ContextMenu from '@radix-ui/react-context-menu';
import { useNotesStore } from '@/stores/notesStore';
import { cn } from '@/lib/cn';
import { promptDialog, confirmDialog } from '@/lib/dialogs';
import type { Folder } from '@/types';

export function FolderTree() {
  const folders = useNotesStore((s) => s.folders);
  const selection = useNotesStore((s) => s.selection);
  const setSelection = useNotesStore((s) => s.setSelection);
  const reorderFolders = useNotesStore((s) => s.reorderFolders);
  const createFolder = useNotesStore((s) => s.createFolder);
  const notes = useNotesStore((s) => s.notes);

  const ordered = [...folders].sort((a, b) => a.order - b.order);

  const onNewFolder = async () => {
    const name = await promptDialog({
      title: 'New folder',
      placeholder: 'Folder name',
      defaultValue: 'Untitled folder',
      okLabel: 'Create',
    });
    if (!name?.trim()) return;
    const id = await createFolder(name.trim());
    setSelection({ kind: 'folder', id });
  };

  return (
    <div className="flex flex-col gap-1 px-2">
      <div className="flex items-center justify-between px-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
          Folders
        </span>
        <button
          onClick={onNewFolder}
          className="rounded p-0.5 text-[var(--fg-subtle)] transition hover:bg-[var(--hover)] hover:text-[var(--fg)]"
          title="New folder"
        >
          <Plus size={13} />
        </button>
      </div>

      <Reorder.Group
        axis="y"
        values={ordered.map((f) => f.id)}
        onReorder={(ids) => reorderFolders(ids as string[])}
        className="flex flex-col gap-0.5"
      >
        {ordered.map((f) => {
          const count = notes.filter((n) => !n.trashed && n.folderId === f.id).length;
          const active = selection.kind === 'folder' && selection.id === f.id;
          return (
            <FolderRow
              key={f.id}
              folder={f}
              active={active}
              count={count}
              onSelect={() => setSelection({ kind: 'folder', id: f.id })}
            />
          );
        })}
      </Reorder.Group>

      {ordered.length === 0 && (
        <div className="px-2 py-1 text-xs text-[var(--fg-subtle)]">
          No folders yet
        </div>
      )}
    </div>
  );
}

function FolderRow({
  folder,
  active,
  count,
  onSelect,
}: {
  folder: Folder;
  active: boolean;
  count: number;
  onSelect: () => void;
}) {
  const renameFolder = useNotesStore((s) => s.renameFolder);
  const deleteFolder = useNotesStore((s) => s.deleteFolder);
  const setFolderEmoji = useNotesStore((s) => s.setFolderEmoji);
  const [dragging, setDragging] = useState(false);

  const onRename = async () => {
    const name = await promptDialog({
      title: 'Rename folder',
      defaultValue: folder.name,
      okLabel: 'Rename',
    });
    if (name?.trim()) renameFolder(folder.id, name.trim());
  };

  const onChangeEmoji = async () => {
    const e = await promptDialog({
      title: 'Folder emoji',
      description: 'One character. Leave blank to remove.',
      defaultValue: folder.emoji ?? '',
      maxLength: 4,
      okLabel: 'Save',
    });
    if (e === null) return;
    setFolderEmoji(folder.id, e.trim() || null);
  };

  const onDelete = async () => {
    const ok = await confirmDialog({
      title: `Delete "${folder.name}"?`,
      description: 'Notes inside this folder will be moved to root, not deleted.',
      okLabel: 'Delete folder',
      danger: true,
    });
    if (ok) deleteFolder(folder.id);
  };

  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild>
        <Reorder.Item
          value={folder.id}
          onDragStart={() => setDragging(true)}
          onDragEnd={() => setDragging(false)}
          whileDrag={{ scale: 1.02, zIndex: 10 }}
          className={cn(
            'group flex h-8 cursor-grab items-center gap-2 rounded-[var(--radius-sm)] px-2 text-sm transition active:cursor-grabbing',
            active
              ? 'bg-[var(--selected)] text-[var(--fg)]'
              : 'text-[var(--fg-muted)] hover:bg-[var(--hover)] hover:text-[var(--fg)]',
            dragging && 'glass-strong',
          )}
          onClick={onSelect}
        >
          <span className="shrink-0 text-[15px] leading-none">
            {folder.emoji ?? <FolderIcon size={14} className={cn(active && 'text-[var(--color-accent-soft)]')} />}
          </span>
          <span className="flex-1 truncate text-left">{folder.name}</span>
          {count > 0 && (
            <span className="text-[11px] text-[var(--fg-subtle)] tabular-nums">{count}</span>
          )}
        </Reorder.Item>
      </ContextMenu.Trigger>

      <ContextMenu.Portal>
        <ContextMenu.Content className="glass-strong z-50 min-w-[180px] rounded-[var(--radius-md)] p-1 text-sm shadow-lg">
          <MenuItem onSelect={onRename}>Rename…</MenuItem>
          <MenuItem onSelect={onChangeEmoji}>Change emoji…</MenuItem>
          <Sep />
          <MenuItem onSelect={onDelete} danger>Delete folder</MenuItem>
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
