import { EditorContent, useEditor, type JSONContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Typography from '@tiptap/extension-typography';
import CharacterCount from '@tiptap/extension-character-count';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { common, createLowlight } from 'lowlight';
import { useEffect, useRef } from 'react';
import { BubbleMenu } from './BubbleMenu';
import { SlashCommand } from './extensions/SlashCommand';

const lowlight = createLowlight(common);

interface Props {
  value: JSONContent;
  onChange: (value: JSONContent) => void;
  editable?: boolean;
  noteId: string; // remount when switching notes
}

export function Editor({ value, onChange, editable = true, noteId }: Props) {
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const editor = useEditor(
    {
      editable,
      extensions: [
        StarterKit.configure({
          codeBlock: false, // we use lowlight instead
          heading: { levels: [1, 2, 3] },
        }),
        Placeholder.configure({
          placeholder: ({ node }) => {
            if (node.type.name === 'heading') return 'Heading';
            return 'Press "/" for commands or just start writing…';
          },
          includeChildren: false,
        }),
        Underline,
        Link.configure({
          openOnClick: false,
          autolink: true,
          HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' },
        }),
        Image.configure({ inline: false }),
        TaskList,
        TaskItem.configure({ nested: true }),
        Typography,
        CharacterCount,
        CodeBlockLowlight.configure({ lowlight }),
        SlashCommand,
      ],
      content: value,
      onUpdate: ({ editor }) => {
        onChangeRef.current(editor.getJSON());
      },
      editorProps: {
        attributes: {
          class:
            'prose-none focus:outline-none max-w-none w-full',
          spellcheck: 'true',
        },
      },
    },
    [noteId], // recreate editor when switching notes for a clean state
  );

  // Sync external value changes (e.g. version restore) — only when not actively typing.
  useEffect(() => {
    if (!editor) return;
    const current = editor.getJSON();
    if (JSON.stringify(current) !== JSON.stringify(value)) {
      editor.commands.setContent(value, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noteId]);

  if (!editor) return null;

  return (
    <div className="relative h-full w-full">
      <BubbleMenu editor={editor} />
      <EditorContent editor={editor} className="h-full w-full" />
    </div>
  );
}
