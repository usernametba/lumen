import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'ghost' | 'subtle' | 'danger';
type Size = 'sm' | 'md' | 'icon';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const base =
  'inline-flex items-center justify-center gap-2 font-medium select-none rounded-[var(--radius-sm)] transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none';

const sizes: Record<Size, string> = {
  sm: 'h-7 px-2.5 text-xs',
  md: 'h-9 px-3.5 text-sm',
  icon: 'h-8 w-8 p-0',
};

const variants: Record<Variant, string> = {
  primary:
    'accent-gradient text-white shadow-md shadow-[var(--color-accent-from)]/20 hover:brightness-110',
  ghost: 'text-[var(--fg-muted)] hover:bg-[var(--hover)] hover:text-[var(--fg)]',
  subtle: 'glass text-[var(--fg)] hover:bg-[var(--glass-bg-strong)]',
  danger:
    'text-[oklch(0.65_0.2_25)] hover:bg-[oklch(0.65_0.2_25)]/12',
};

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'ghost', size = 'md', className, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(base, sizes[size], variants[variant], className)}
      {...rest}
    />
  );
});
