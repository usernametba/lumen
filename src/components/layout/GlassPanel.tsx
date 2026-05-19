import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

interface Props extends HTMLAttributes<HTMLDivElement> {
  strong?: boolean;
}

export const GlassPanel = forwardRef<HTMLDivElement, Props>(function GlassPanel(
  { strong, className, ...rest },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        strong ? 'glass-strong' : 'glass',
        'rounded-[var(--radius-lg)] overflow-hidden',
        className,
      )}
      {...rest}
    />
  );
});
