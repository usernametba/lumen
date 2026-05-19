import Dexie, { type Table } from 'dexie';
import type { Folder, MetaEntry, Note, NoteVersion, Tag } from '@/types';

export class LumenDB extends Dexie {
  notes!: Table<Note, string>;
  folders!: Table<Folder, string>;
  tags!: Table<Tag, string>;
  versions!: Table<NoteVersion, string>;
  meta!: Table<MetaEntry, string>;

  constructor() {
    super('lumen');
    this.version(1).stores({
      notes: 'id, updatedAt, folderId, pinned, trashed, [folderId+updatedAt], [trashed+updatedAt]',
      folders: 'id, parentId, order',
      tags: 'id, name',
      versions: 'id, noteId, createdAt, [noteId+createdAt]',
      meta: 'key',
    });
  }
}

export const db = new LumenDB();

// Meta helpers (typed key/value)
export async function getMeta<T>(key: string, fallback: T): Promise<T> {
  const row = await db.meta.get(key);
  return row ? (row.value as T) : fallback;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await db.meta.put({ key, value });
}
