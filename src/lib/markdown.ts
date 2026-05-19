import type { JSONContent } from '@tiptap/react';
import { marked } from 'marked';
import TurndownService from 'turndown';

// Lightweight HTML ↔ markdown. Used only for import/export; editor stores JSON.

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
  emDelimiter: '_',
});

turndown.addRule('taskItem', {
  filter: (node) => node.nodeName === 'LI' && (node as Element).getAttribute('data-type') === 'taskItem',
  replacement: (content, node) => {
    const checked = (node as Element).getAttribute('data-checked') === 'true';
    const trimmed = content.replace(/^\s+/, '').replace(/\s+$/, '');
    return `- [${checked ? 'x' : ' '}] ${trimmed}\n`;
  },
});

export function jsonToHtml(json: JSONContent): string {
  return renderNode(json);
}

function renderNode(node: JSONContent): string {
  if (!node) return '';
  const { type } = node;
  const children = (node.content ?? []).map(renderNode).join('');

  if (type === 'doc') return children;

  if (type === 'text') {
    let text = escapeHtml(node.text ?? '');
    for (const mark of node.marks ?? []) {
      switch (mark.type) {
        case 'bold':
          text = `<strong>${text}</strong>`;
          break;
        case 'italic':
          text = `<em>${text}</em>`;
          break;
        case 'underline':
          text = `<u>${text}</u>`;
          break;
        case 'strike':
          text = `<s>${text}</s>`;
          break;
        case 'code':
          text = `<code>${text}</code>`;
          break;
        case 'link': {
          const href = (mark.attrs?.href as string) ?? '#';
          text = `<a href="${escapeAttr(href)}">${text}</a>`;
          break;
        }
      }
    }
    return text;
  }

  switch (type) {
    case 'paragraph':
      return `<p>${children}</p>`;
    case 'heading': {
      const level = Math.min(6, Math.max(1, (node.attrs?.level as number) ?? 1));
      return `<h${level}>${children}</h${level}>`;
    }
    case 'bulletList':
      return `<ul>${children}</ul>`;
    case 'orderedList':
      return `<ol>${children}</ol>`;
    case 'listItem':
      return `<li>${children}</li>`;
    case 'taskList':
      return `<ul data-type="taskList">${children}</ul>`;
    case 'taskItem':
      return `<li data-type="taskItem" data-checked="${node.attrs?.checked ? 'true' : 'false'}">${children}</li>`;
    case 'blockquote':
      return `<blockquote>${children}</blockquote>`;
    case 'codeBlock': {
      const lang = (node.attrs?.language as string) ?? '';
      return `<pre><code class="language-${lang}">${children}</code></pre>`;
    }
    case 'horizontalRule':
      return '<hr />';
    case 'hardBreak':
      return '<br />';
    case 'image': {
      const src = (node.attrs?.src as string) ?? '';
      const alt = (node.attrs?.alt as string) ?? '';
      return `<img src="${escapeAttr(src)}" alt="${escapeAttr(alt)}" />`;
    }
    default:
      return children;
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
function escapeAttr(s: string): string {
  return s.replace(/"/g, '&quot;');
}

export function jsonToMarkdown(json: JSONContent): string {
  return turndown.turndown(jsonToHtml(json));
}

export function markdownToHtml(md: string): string {
  return marked.parse(md, { async: false, breaks: false, gfm: true }) as string;
}

// Extract plaintext for search/preview from TipTap JSON.
export function jsonToPlainText(json: JSONContent): string {
  if (!json) return '';
  if (json.type === 'text') return json.text ?? '';
  const parts: string[] = [];
  for (const child of json.content ?? []) {
    parts.push(jsonToPlainText(child));
  }
  // Insert separator between block nodes.
  const isBlock = json.type && !['text', 'doc'].includes(json.type);
  return parts.join('') + (isBlock ? ' ' : '');
}
