import JSZip from 'jszip';
import { toast } from 'sonner';
import { jsonToHtml, jsonToMarkdown } from './markdown';
import type { Folder, Note, Tag } from '@/types';
import { db } from '@/db/db';

type Format = 'md' | 'html' | 'json' | 'pdf';

export async function exportNote(note: Note, format: Format) {
  const safeName = (note.title.trim() || 'Untitled').replace(/[\\/:*?"<>|]/g, '_');

  switch (format) {
    case 'md': {
      const md = `# ${note.title || 'Untitled'}\n\n${jsonToMarkdown(note.contentJSON)}\n`;
      downloadBlob(new Blob([md], { type: 'text/markdown' }), `${safeName}.md`);
      return;
    }
    case 'html': {
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(note.title)}</title></head><body><h1>${escapeHtml(note.title || 'Untitled')}</h1>${jsonToHtml(note.contentJSON)}</body></html>`;
      downloadBlob(new Blob([html], { type: 'text/html' }), `${safeName}.html`);
      return;
    }
    case 'json': {
      const json = JSON.stringify(note, null, 2);
      downloadBlob(new Blob([json], { type: 'application/json' }), `${safeName}.json`);
      return;
    }
    case 'pdf': {
      printNote(note);
      return;
    }
  }
}

function printNote(note: Note) {
  const w = window.open('', '_blank', 'width=800,height=900');
  if (!w) {
    toast.error('Allow pop-ups to export as PDF.');
    return;
  }
  const html = jsonToHtml(note.contentJSON);
  w.document.write(`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(note.title || 'Untitled')}</title>
        <style>
          @page { margin: 0.75in; }
          html, body { margin: 0; padding: 0; font-family: 'Inter', -apple-system, system-ui, sans-serif; color: #1a1a1f; }
          body { padding: 1rem; font-size: 12pt; line-height: 1.65; }
          h1, h2, h3 { letter-spacing: -0.01em; line-height: 1.25; }
          h1 { font-size: 28pt; margin: 0 0 0.5em 0; }
          h2 { font-size: 20pt; margin-top: 1em; }
          h3 { font-size: 16pt; }
          p, ul, ol, blockquote, pre { margin: 0 0 0.75em 0; }
          ul, ol { padding-left: 1.5em; }
          blockquote { border-left: 3px solid #888; padding-left: 1em; color: #555; font-style: italic; }
          code { font-family: ui-monospace, 'Geist Mono', Consolas, monospace; background: #f3f3f5; padding: 0.1em 0.3em; border-radius: 4px; font-size: 90%; }
          pre { background: #1e1e23; color: #f3f3f5; padding: 1em; border-radius: 8px; overflow-x: auto; }
          pre code { background: transparent; color: inherit; padding: 0; }
          a { color: #5a5ad1; }
          hr { border: none; border-top: 1px solid #ccc; }
          img { max-width: 100%; }
          ul[data-type="taskList"] { list-style: none; padding-left: 0; }
          ul[data-type="taskList"] li { display: flex; gap: 0.5em; }
        </style>
      </head>
      <body>
        <h1>${escapeHtml(note.title || 'Untitled')}</h1>
        ${html}
        <script>setTimeout(function(){ window.print(); }, 50);</script>
      </body>
    </html>
  `);
  w.document.close();
}

export async function exportAll(): Promise<void> {
  const [notes, folders, tags] = await Promise.all([
    db.notes.toArray(),
    db.folders.toArray(),
    db.tags.toArray(),
  ]);
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    notes,
    folders,
    tags,
  };
  const zip = new JSZip();
  zip.file('lumen-export.json', JSON.stringify(payload, null, 2));
  // Also add individual md files for grep-ability.
  const mdFolder = zip.folder('markdown');
  for (const n of notes.filter((n) => !n.trashed)) {
    const safe = (n.title.trim() || 'Untitled').replace(/[\\/:*?"<>|]/g, '_');
    const md = `# ${n.title || 'Untitled'}\n\n${jsonToMarkdown(n.contentJSON)}\n`;
    mdFolder?.file(`${safe}-${n.id}.md`, md);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(blob, `lumen-export-${todayISO()}.zip`);
}

export interface ImportPayload {
  notes: Note[];
  folders: Folder[];
  tags: Tag[];
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
}
