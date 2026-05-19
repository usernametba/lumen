import type { JSONContent } from '@tiptap/react';

export interface Note {
  id: string;
  title: string;
  contentJSON: JSONContent;
  contentText: string;
  folderId: string | null;
  tagIds: string[];
  pinned: boolean;
  trashed: boolean;
  trashedAt: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
  emoji: string | null;
  order: number;
  createdAt: number;
}

export interface Tag {
  id: string;
  name: string;
  color: number; // hue 0–360
  createdAt: number;
}

export interface NoteVersion {
  id: string;
  noteId: string;
  title: string;
  contentJSON: JSONContent;
  contentText: string;
  createdAt: number;
}

export interface MetaEntry {
  key: string;
  value: unknown;
}

export type SmartView = 'all' | 'pinned' | 'recent' | 'trash';
export type Selection =
  | { kind: 'smart'; view: SmartView }
  | { kind: 'folder'; id: string }
  | { kind: 'tag'; id: string };

export type SortMode = 'modified' | 'created' | 'title';
export type Theme = 'light' | 'dark' | 'system';
