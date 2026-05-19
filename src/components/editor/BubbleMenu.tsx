import { BubbleMenu as TipTapBubbleMenu, type Editor } from '@tiptap/react';
import { Bold, Italic, Underline, Strikethrough, Code, Link as LinkIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { promptDialog } from '@/lib/dialogs';

interface Props {
  editor: Editor;
}

export function BubbleMenu({ editor }: Props) {
  const button = (
    isActive: boolean,
    onClick: () => void,
    label: string,
    icon: React.ReactNode,
  ) => (
    <button
      onClick={onClick}
      title={label}
      className={cn(
        'flex h-7 w-7 items-center justify-center rounded-[var(--radius-xs)] transition',
        isActive
          ? 'bg-[var(--selected)] text-[var(--color-accent-soft)]'
          : 'text-[var(--fg-muted)] hover:bg-[var(--hover)] hover:text-[var(--fg)]',
      )}
    >
      {icon}
    </button>
  );

  return (
    <TipTapBubbleMenu
      editor={editor}
      tippyOptions={{ duration: 120, animation: 'shift-away' }}
      shouldShow={({ editor, from, to }) => {
        if (from === to) return false;
        if (editor.isActive('codeBlock')) return false;
        return true;
      }}
      className="glass-strong flex items-center gap-0.5 rounded-[var(--radius-sm)] p-1 shadow-lg"
    >
      {button(editor.isActive('bold'), () => editor.chain().focus().toggleBold().run(), 'Bold', <Bold size={13} />)}
      {button(editor.isActive('italic'), () => editor.chain().focus().toggleItalic().run(), 'Italic', <Italic size={13} />)}
      {button(editor.isActive('underline'), () => editor.chain().focus().toggleUnderline().run(), 'Underline', <Underline size={13} />)}
      {button(editor.isActive('strike'), () => editor.chain().focus().toggleStrike().run(), 'Strike', <Strikethrough size={13} />)}
      {button(editor.isActive('code'), () => editor.chain().focus().toggleCode().run(), 'Code', <Code size={13} />)}
      <div className="mx-1 h-4 w-px bg-[var(--glass-border)]" />
      {button(
        editor.isActive('link'),
        async () => {
          // Capture the selection now; the dialog will steal focus from the editor.
          const { from, to } = editor.state.selection;
          const prev = editor.getAttributes('link').href as string | undefined;
          const url = await promptDialog({
            title: editor.isActive('link') ? 'Edit link' : 'Add link',
            placeholder: 'https://example.com',
            defaultValue: prev ?? '',
            okLabel: 'Apply',
            description: 'Leave empty to remove the link.',
          });
          if (url === null) return;
          const chain = editor.chain().focus().setTextSelection({ from, to });
          if (url.trim() === '') {
            chain.extendMarkRange('link').unsetLink().run();
            return;
          }
          chain.extendMarkRange('link').setLink({ href: url.trim() }).run();
        },
        'Link',
        <LinkIcon size={13} />,
      )}
    </TipTapBubbleMenu>
  );
}
