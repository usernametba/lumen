import { forwardRef, useEffect, useImperativeHandle, useState } from 'react';
import type { SlashItem } from './extensions/SlashCommand';
import { cn } from '@/lib/cn';

interface Props {
  items: SlashItem[];
  command: (item: SlashItem) => void;
}

export const SlashMenu = forwardRef<unknown, Props>(function SlashMenu({ items, command }, ref) {
  const [selected, setSelected] = useState(0);

  useEffect(() => setSelected(0), [items]);

  useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }: { event: KeyboardEvent }) => {
      if (event.key === 'ArrowUp') {
        setSelected((s) => (s + items.length - 1) % items.length);
        return true;
      }
      if (event.key === 'ArrowDown') {
        setSelected((s) => (s + 1) % items.length);
        return true;
      }
      if (event.key === 'Enter') {
        const it = items[selected];
        if (it) command(it);
        return true;
      }
      return false;
    },
  }));

  if (!items.length) {
    return (
      <div className="glass-strong w-72 rounded-[var(--radius-md)] p-2 text-xs text-[var(--fg-muted)] shadow-lg">
        No matches
      </div>
    );
  }

  return (
    <div className="glass-strong w-72 max-h-80 overflow-y-auto rounded-[var(--radius-md)] p-1 text-sm shadow-lg">
      {items.map((it, i) => {
        const Icon = it.icon;
        const active = i === selected;
        return (
          <button
            key={it.title}
            onMouseEnter={() => setSelected(i)}
            onClick={() => command(it)}
            className={cn(
              'flex w-full items-center gap-2.5 rounded-[var(--radius-xs)] px-2 py-1.5 text-left transition',
              active ? 'bg-[var(--selected)] text-[var(--fg)]' : 'text-[var(--fg-muted)]',
            )}
          >
            <span className={cn(
              'flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-xs)] border border-[var(--glass-border)]',
              active && 'border-[var(--color-accent-soft)]/40 text-[var(--color-accent-soft)]',
            )}>
              <Icon size={14} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block truncate text-[13px] font-medium text-[var(--fg)]">{it.title}</span>
              <span className="block truncate text-[11px] text-[var(--fg-subtle)]">{it.description}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
});
