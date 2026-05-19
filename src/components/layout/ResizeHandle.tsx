import { useCallback, useRef } from 'react';

interface Props {
  onResize: (delta: number) => void;
  onCommit?: () => void;
}

export function ResizeHandle({ onResize, onCommit }: Props) {
  const startX = useRef(0);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      (e.target as HTMLDivElement).setPointerCapture(e.pointerId);
      startX.current = e.clientX;
    },
    [],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!(e.target as HTMLDivElement).hasPointerCapture(e.pointerId)) return;
      const dx = e.clientX - startX.current;
      if (dx !== 0) {
        onResize(dx);
        startX.current = e.clientX;
      }
    },
    [onResize],
  );

  const onPointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      (e.target as HTMLDivElement).releasePointerCapture(e.pointerId);
      onCommit?.();
    },
    [onCommit],
  );

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      className="group relative h-full w-2 shrink-0 cursor-col-resize select-none"
    >
      <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-transparent transition group-hover:bg-[var(--glass-border)]" />
      <div className="absolute inset-y-1/2 left-1/2 h-8 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-transparent transition group-hover:bg-[var(--color-accent-soft)]/40" />
    </div>
  );
}
