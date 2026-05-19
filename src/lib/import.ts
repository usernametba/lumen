import { generateJSON } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Image from '@tiptap/extension-image';
import { db } from '@/db/db';
import { newId } from '@/lib/id';
import { markdownToHtml, jsonToPlainText } from './markdown';
import type { Folder, Note, Tag } from '@/types';

const extensions = [
  StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
  Underline,
  Link,
  TaskList,
  TaskItem.configure({ nested: true }),
  Image,
];

/** Parse a markdown string into a Note. Pulls title from first H1 if present. */
export async function importMarkdownText(md: string, filename?: string): Promise<Note> {
  let title = '';
  let body = md;
  const firstLine = md.split('\n')[0];
  if (firstLine?.startsWith('# ')) {
    title = firstLine.slice(2).trim();
    body = md.slice(firstLine.length).replace(/^\n+/, '');
  } else if (filename) {
    title = filename.replace(/\.md$/i, '');
  }

  const html = markdownToHtml(body);
  const json = generateJSON(html, extensions);
  const text = jsonToPlainText(json);
  const now = Date.now();
  const note: Note = {
    id: newId('note'),
    title,
    contentJSON: json,
    contentText: text,
    folderId: null,
    tagIds: [],
    pinned: false,
    trashed: false,
    trashedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  await db.notes.add(note);
  return note;
}

/** Import a full lumen-export.json payload (merge by id, dedup). */
export async function importBackupJson(text: string): Promise<{ notes: number; folders: number; tags: number }> {
  const payload = JSON.parse(text) as { notes?: Note[]; folders?: Folder[]; tags?: Tag[] };
  let n = 0, f = 0, t = 0;
  if (payload.notes?.length) {
    await db.notes.bulkPut(payload.notes);
    n = payload.notes.length;
  }
  if (payload.folders?.length) {
    await db.folders.bulkPut(payload.folders);
    f = payload.folders.length;
  }
  if (payload.tags?.length) {
    await db.tags.bulkPut(payload.tags);
    t = payload.tags.length;
  }
  return { notes: n, folders: f, tags: t };
}

/** User-facing entry: handle a list of File objects. */
export async function importFiles(files: FileList | File[]): Promise<number> {
  const arr = Array.from(files);
  let count = 0;
  for (const file of arr) {
    const text = await file.text();
    if (file.name.endsWith('.json')) {
      try {
        const parsed = JSON.parse(text);
        if (parsed.notes || parsed.folders || parsed.tags) {
          const r = await importBackupJson(text);
          count += r.notes;
        } else if (parsed.contentJSON) {
          // Single-note JSON export.
          const note: Note = { ...(parsed as Note), id: newId('note') };
          await db.notes.add(note);
          count += 1;
        }
      } catch {
        // skip
      }
    } else if (file.name.endsWith('.md') || file.name.endsWith('.markdown')) {
      await importMarkdownText(text, file.name);
      count += 1;
    }
  }
  return count;
}
