import { cn } from '@/lib/cn';

const IS_MAC =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

const map: Record<string, { mac: string; pc: string }> = {
  Mod: { mac: '⌘', pc: 'Ctrl' },
  Cmd: { mac: '⌘', pc: 'Ctrl' },
  Alt: { mac: '⌥', pc: 'Alt' },
  Shift: { mac: '⇧', pc: 'Shift' },
  Enter: { mac: '↵', pc: 'Enter' },
  Backspace: { mac: '⌫', pc: 'Bksp' },
  Escape: { mac: 'Esc', pc: 'Esc' },
  Up: { mac: '↑', pc: '↑' },
  Down: { mac: '↓', pc: '↓' },
  Left: { mac: '←', pc: '←' },
  Right: { mac: '→', pc: '→' },
};

interface Props {
  combo: string; // e.g. "Mod+K"
  className?: string;
}

export function KeyHint({ combo, className }: Props) {
  const parts = combo.split('+');
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)}>
      {parts.map((p, i) => {
        const label = map[p] ? (IS_MAC ? map[p].mac : map[p].pc) : p;
        return (
          <kbd
            key={`${p}-${i}`}
            className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-md border border-[var(--glass-border)] bg-[var(--hover)] px-1.5 font-mono text-[10px] font-medium text-[var(--fg-muted)]"
          >
            {label}
          </kbd>
        );
      })}
    </span>
  );
}
