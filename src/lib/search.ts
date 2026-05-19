import MiniSearch from 'minisearch';
import type { Note } from '@/types';

let index: MiniSearch<Note> | null = null;

function fresh(): MiniSearch<Note> {
  return new MiniSearch<Note>({
    fields: ['title', 'contentText'],
    storeFields: ['id'],
    searchOptions: {
      boost: { title: 3 },
      fuzzy: 0.2,
      prefix: true,
    },
  });
}

export function rebuildIndex(notes: Note[]) {
  index = fresh();
  index.addAll(notes.filter((n) => !n.trashed));
}

export function updateNoteInIndex(note: Note) {
  if (!index) return;
  if (index.has(note.id)) index.discard(note.id);
  if (!note.trashed) index.add(note);
}

export function removeNoteFromIndex(id: string) {
  if (!index) return;
  if (index.has(id)) index.discard(id);
}

export function searchNotes(query: string): string[] {
  if (!index || !query.trim()) return [];
  return index.search(query, { combineWith: 'AND' }).map((r) => r.id as string);
}
