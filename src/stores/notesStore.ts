import { create } from 'zustand';
import type { JSONContent } from '@tiptap/react';
import { db } from '@/db/db';
import { newId } from '@/lib/id';
import { jsonToPlainText } from '@/lib/markdown';
import type { Folder, Note, NoteVersion, Selection, SortMode, Tag } from '@/types';

interface NotesState {
  notes: Note[];
  folders: Folder[];
  tags: Tag[];
  activeNoteId: string | null;
  selection: Selection;
  sort: SortMode;
  selectedIds: Set<string>;
  multiSelectMode: boolean;
  loaded: boolean;

  // lifecycle
  load: () => Promise<void>;

  // selection
  setSelection: (sel: Selection) => void;
  setSort: (s: SortMode) => void;
  setActiveNote: (id: string | null) => void;
  toggleMultiSelect: () => void;
  toggleSelected: (id: string) => void;
  clearSelected: () => void;

  // notes
  createNote: (overrides?: Partial<Note>) => Promise<string>;
  updateNote: (id: string, patch: Partial<Note>, opts?: { snapshot?: boolean }) => Promise<void>;
  setNoteContent: (id: string, json: JSONContent) => Promise<void>;
  setNoteTitle: (id: string, title: string) => Promise<void>;
  trashNote: (id: string) => Promise<void>;
  trashMany: (ids: string[]) => Promise<void>;
  restoreNote: (id: string) => Promise<void>;
  purgeNote: (id: string) => Promise<void>;
  emptyTrash: () => Promise<void>;
  togglePin: (id: string) => Promise<void>;
  setNoteFolder: (id: string, folderId: string | null) => Promise<void>;
  addTagToNote: (noteId: string, tagId: string) => Promise<void>;
  removeTagFromNote: (noteId: string, tagId: string) => Promise<void>;

  // folders
  createFolder: (name: string, parentId?: string | null, emoji?: string | null) => Promise<string>;
  renameFolder: (id: string, name: string) => Promise<void>;
  setFolderEmoji: (id: string, emoji: string | null) => Promise<void>;
  deleteFolder: (id: string) => Promise<void>;
  reorderFolders: (orderedIds: string[]) => Promise<void>;

  // tags
  createTag: (name: string, color?: number) => Promise<string>;
  renameTag: (id: string, name: string) => Promise<void>;
  deleteTag: (id: string) => Promise<void>;

  // versions
  listVersions: (noteId: string) => Promise<NoteVersion[]>;
  restoreVersion: (versionId: string) => Promise<void>;
  snapshotNote: (id: string) => Promise<void>;
}

const VERSION_CAP = 50;

export const useNotesStore = create<NotesState>((set, get) => ({
  notes: [],
  folders: [],
  tags: [],
  activeNoteId: null,
  selection: { kind: 'smart', view: 'all' },
  sort: 'modified',
  selectedIds: new Set(),
  multiSelectMode: false,
  loaded: false,

  load: async () => {
    const [notes, folders, tags] = await Promise.all([
      db.notes.toArray(),
      db.folders.toArray(),
      db.tags.toArray(),
    ]);

    // Auto-purge notes trashed > 30 days ago.
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const expired = notes.filter((n) => n.trashed && (n.trashedAt ?? 0) < cutoff);
    if (expired.length) {
      await db.notes.bulkDelete(expired.map((n) => n.id));
      await db.versions.where('noteId').anyOf(expired.map((n) => n.id)).delete();
    }

    set({
      notes: notes.filter((n) => !expired.includes(n)),
      folders,
      tags,
      loaded: true,
    });

    // Auto-select first non-trashed note if any.
    const first = notes
      .filter((n) => !n.trashed)
      .sort((a, b) => b.updatedAt - a.updatedAt)[0];
    if (first) set({ activeNoteId: first.id });
  },

  setSelection: (sel) => {
    set({ selection: sel, multiSelectMode: false, selectedIds: new Set() });
    // Auto-select first note in this view.
    const visible = filteredNotes(get().notes, sel, get().sort);
    const next = visible[0]?.id ?? null;
    set({ activeNoteId: next });
  },

  setSort: (s) => set({ sort: s }),
  setActiveNote: (id) => set({ activeNoteId: id }),

  toggleMultiSelect: () =>
    set((s) => ({
      multiSelectMode: !s.multiSelectMode,
      selectedIds: new Set(),
    })),

  toggleSelected: (id) =>
    set((s) => {
      const next = new Set(s.selectedIds);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { selectedIds: next };
    }),

  clearSelected: () => set({ selectedIds: new Set() }),

  // ── Notes ───────────────────────────────────────────────────────
  createNote: async (overrides) => {
    const now = Date.now();
    const selection = get().selection;
    const folderId =
      overrides?.folderId !== undefined
        ? overrides.folderId
        : selection.kind === 'folder'
          ? selection.id
          : null;
    const tagIds =
      overrides?.tagIds ??
      (selection.kind === 'tag' ? [selection.id] : []);

    const note: Note = {
      id: newId('note'),
      title: '',
      contentJSON: { type: 'doc', content: [{ type: 'paragraph' }] },
      contentText: '',
      folderId,
      tagIds,
      pinned: false,
      trashed: false,
      trashedAt: null,
      createdAt: now,
      updatedAt: now,
      ...overrides,
    };
    await db.notes.add(note);
    set((s) => ({ notes: [...s.notes, note], activeNoteId: note.id }));
    return note.id;
  },

  updateNote: async (id, patch, opts) => {
    const existing = get().notes.find((n) => n.id === id);
    if (!existing) return;
    if (opts?.snapshot) await get().snapshotNote(id);
    const next: Note = { ...existing, ...patch, updatedAt: Date.now() };
    await db.notes.put(next);
    set((s) => ({ notes: s.notes.map((n) => (n.id === id ? next : n)) }));
  },

  setNoteContent: async (id, json) => {
    const text = jsonToPlainText(json).trim();
    await get().updateNote(id, { contentJSON: json, contentText: text });
  },

  setNoteTitle: async (id, title) => {
    await get().updateNote(id, { title });
  },

  trashNote: async (id) => {
    await get().updateNote(id, { trashed: true, trashedAt: Date.now(), pinned: false });
    const remaining = get()
      .notes.filter((n) => !n.trashed && n.id !== id)
      .sort((a, b) => b.updatedAt - a.updatedAt);
    set({ activeNoteId: remaining[0]?.id ?? null });
  },

  trashMany: async (ids) => {
    const now = Date.now();
    const updated = get().notes.map((n) =>
      ids.includes(n.id)
        ? { ...n, trashed: true, trashedAt: now, pinned: false, updatedAt: now }
        : n,
    );
    await db.notes.bulkPut(updated.filter((n) => ids.includes(n.id)));
    set({ notes: updated, multiSelectMode: false, selectedIds: new Set() });
  },

  restoreNote: async (id) => {
    await get().updateNote(id, { trashed: false, trashedAt: null });
  },

  purgeNote: async (id) => {
    await db.notes.delete(id);
    await db.versions.where('noteId').equals(id).delete();
    set((s) => ({
      notes: s.notes.filter((n) => n.id !== id),
      activeNoteId: s.activeNoteId === id ? null : s.activeNoteId,
    }));
  },

  emptyTrash: async () => {
    const ids = get().notes.filter((n) => n.trashed).map((n) => n.id);
    if (!ids.length) return;
    await db.notes.bulkDelete(ids);
    await db.versions.where('noteId').anyOf(ids).delete();
    set((s) => ({ notes: s.notes.filter((n) => !ids.includes(n.id)) }));
  },

  togglePin: async (id) => {
    const n = get().notes.find((x) => x.id === id);
    if (!n) return;
    await get().updateNote(id, { pinned: !n.pinned });
  },

  setNoteFolder: async (id, folderId) => {
    await get().updateNote(id, { folderId });
  },

  addTagToNote: async (noteId, tagId) => {
    const n = get().notes.find((x) => x.id === noteId);
    if (!n || n.tagIds.includes(tagId)) return;
    await get().updateNote(noteId, { tagIds: [...n.tagIds, tagId] });
  },

  removeTagFromNote: async (noteId, tagId) => {
    const n = get().notes.find((x) => x.id === noteId);
    if (!n) return;
    await get().updateNote(noteId, { tagIds: n.tagIds.filter((t) => t !== tagId) });
  },

  // ── Folders ─────────────────────────────────────────────────────
  createFolder: async (name, parentId = null, emoji = null) => {
    const folders = get().folders;
    const order = folders.length;
    const folder: Folder = {
      id: newId('fld'),
      name,
      parentId,
      emoji,
      order,
      createdAt: Date.now(),
    };
    await db.folders.add(folder);
    set((s) => ({ folders: [...s.folders, folder] }));
    return folder.id;
  },

  renameFolder: async (id, name) => {
    const f = get().folders.find((x) => x.id === id);
    if (!f) return;
    const next = { ...f, name };
    await db.folders.put(next);
    set((s) => ({ folders: s.folders.map((x) => (x.id === id ? next : x)) }));
  },

  setFolderEmoji: async (id, emoji) => {
    const f = get().folders.find((x) => x.id === id);
    if (!f) return;
    const next = { ...f, emoji };
    await db.folders.put(next);
    set((s) => ({ folders: s.folders.map((x) => (x.id === id ? next : x)) }));
  },

  deleteFolder: async (id) => {
    // Move notes from this folder to root, then delete the folder.
    const moved = get().notes.map((n) => (n.folderId === id ? { ...n, folderId: null, updatedAt: Date.now() } : n));
    await db.notes.bulkPut(moved.filter((n) => n.folderId === null && get().notes.find((o) => o.id === n.id)?.folderId === id));
    await db.folders.delete(id);
    set((s) => ({
      folders: s.folders.filter((f) => f.id !== id),
      notes: moved,
      selection: s.selection.kind === 'folder' && s.selection.id === id ? { kind: 'smart', view: 'all' } : s.selection,
    }));
  },

  reorderFolders: async (orderedIds) => {
    const map = new Map(orderedIds.map((id, i) => [id, i]));
    const next = get().folders.map((f) =>
      map.has(f.id) ? { ...f, order: map.get(f.id)! } : f,
    );
    await db.folders.bulkPut(next);
    set({ folders: next });
  },

  // ── Tags ────────────────────────────────────────────────────────
  createTag: async (name, color) => {
    const t: Tag = {
      id: newId('tag'),
      name,
      color: color ?? Math.floor(Math.random() * 360),
      createdAt: Date.now(),
    };
    await db.tags.add(t);
    set((s) => ({ tags: [...s.tags, t] }));
    return t.id;
  },

  renameTag: async (id, name) => {
    const t = get().tags.find((x) => x.id === id);
    if (!t) return;
    const next = { ...t, name };
    await db.tags.put(next);
    set((s) => ({ tags: s.tags.map((x) => (x.id === id ? next : x)) }));
  },

  deleteTag: async (id) => {
    const updatedNotes = get().notes.map((n) =>
      n.tagIds.includes(id) ? { ...n, tagIds: n.tagIds.filter((t) => t !== id), updatedAt: Date.now() } : n,
    );
    const changed = updatedNotes.filter((n, i) => n !== get().notes[i]);
    await db.notes.bulkPut(changed);
    await db.tags.delete(id);
    set((s) => ({
      tags: s.tags.filter((t) => t.id !== id),
      notes: updatedNotes,
      selection: s.selection.kind === 'tag' && s.selection.id === id ? { kind: 'smart', view: 'all' } : s.selection,
    }));
  },

  // ── Versions ────────────────────────────────────────────────────
  listVersions: async (noteId) => {
    return db.versions.where('noteId').equals(noteId).reverse().sortBy('createdAt');
  },

  snapshotNote: async (id) => {
    const n = get().notes.find((x) => x.id === id);
    if (!n) return;
    const version: NoteVersion = {
      id: newId('ver'),
      noteId: id,
      title: n.title,
      contentJSON: n.contentJSON,
      contentText: n.contentText,
      createdAt: Date.now(),
    };
    await db.versions.add(version);
    // Prune oldest above the cap.
    const all = await db.versions.where('noteId').equals(id).sortBy('createdAt');
    if (all.length > VERSION_CAP) {
      const excess = all.slice(0, all.length - VERSION_CAP).map((v) => v.id);
      await db.versions.bulkDelete(excess);
    }
  },

  restoreVersion: async (versionId) => {
    const v = await db.versions.get(versionId);
    if (!v) return;
    await get().updateNote(v.noteId, {
      title: v.title,
      contentJSON: v.contentJSON,
      contentText: v.contentText,
    }, { snapshot: true });
  },
}));

// Pure filter — exported so other modules (search, palette) can mirror logic.
export function filteredNotes(notes: Note[], sel: Selection, sort: SortMode): Note[] {
  let list = notes;

  if (sel.kind === 'smart') {
    switch (sel.view) {
      case 'all':
        list = list.filter((n) => !n.trashed);
        break;
      case 'pinned':
        list = list.filter((n) => !n.trashed && n.pinned);
        break;
      case 'recent': {
        const week = Date.now() - 7 * 24 * 60 * 60 * 1000;
        list = list.filter((n) => !n.trashed && n.updatedAt > week);
        break;
      }
      case 'trash':
        list = list.filter((n) => n.trashed);
        break;
    }
  } else if (sel.kind === 'folder') {
    list = list.filter((n) => !n.trashed && n.folderId === sel.id);
  } else if (sel.kind === 'tag') {
    list = list.filter((n) => !n.trashed && n.tagIds.includes(sel.id));
  }

  const cmp =
    sort === 'title'
      ? (a: Note, b: Note) => (a.title || 'Untitled').localeCompare(b.title || 'Untitled')
      : sort === 'created'
        ? (a: Note, b: Note) => b.createdAt - a.createdAt
        : (a: Note, b: Note) => b.updatedAt - a.updatedAt;

  return [...list].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return cmp(a, b);
  });
}
