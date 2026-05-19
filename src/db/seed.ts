import { db } from './db';
import { newId } from '@/lib/id';
import type { Note } from '@/types';

const welcomeContent = {
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Welcome to ' },
        { type: 'text', marks: [{ type: 'bold' }], text: 'Lumen' },
        { type: 'text', text: ' — a quiet place to think.' },
      ],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Everything you write is saved locally on this device. No accounts, no servers, no waiting.',
        },
      ],
    },
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Get started' }] },
    {
      type: 'taskList',
      content: [
        {
          type: 'taskItem',
          attrs: { checked: false },
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Press ⌘N (Ctrl+N on Windows) to create a new note' }] }],
        },
        {
          type: 'taskItem',
          attrs: { checked: false },
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Press ⌘K (Ctrl+K) for the command palette' }] }],
        },
        {
          type: 'taskItem',
          attrs: { checked: false },
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Type "/" on a new line to insert blocks' }] }],
        },
        {
          type: 'taskItem',
          attrs: { checked: false },
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Drag notes between folders in the sidebar' }] }],
        },
      ],
    },
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Try a few blocks' }] },
    { type: 'blockquote', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.' }] }] },
    {
      type: 'codeBlock',
      attrs: { language: 'js' },
      content: [{ type: 'text', text: "// auto-saved, syntax-highlighted\nconst note = { title: 'idea', body: 'a small spark' };" }],
    },
  ],
};

const welcomeText =
  'Welcome to Lumen — a quiet place to think. Everything you write is saved locally on this device. No accounts, no servers, no waiting. Get started. Press Cmd-N to create a new note. Press Cmd-K for the command palette. Type slash on a new line to insert blocks. Drag notes between folders.';

export async function seedIfEmpty(): Promise<void> {
  const count = await db.notes.count();
  if (count > 0) return;

  const now = Date.now();
  const note: Note = {
    id: newId('note'),
    title: 'Welcome to Lumen',
    contentJSON: welcomeContent,
    contentText: welcomeText,
    folderId: null,
    tagIds: [],
    pinned: true,
    trashed: false,
    trashedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  await db.notes.add(note);
}
