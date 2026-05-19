import * as RDialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';

interface BaseOptions {
  title: string;
  description?: string;
  okLabel?: string;
  cancelLabel?: string;
}

export interface PromptOptions extends BaseOptions {
  defaultValue?: string;
  placeholder?: string;
  maxLength?: number;
}

export interface ConfirmOptions extends BaseOptions {
  danger?: boolean;
}

type Active =
  | { kind: 'prompt'; options: PromptOptions; resolve: (v: string | null) => void }
  | { kind: 'confirm'; options: ConfirmOptions; resolve: (v: boolean) => void };

let listeners = new Set<(s: Active | null) => void>();
let current: Active | null = null;

function broadcast(s: Active | null) {
  current = s;
  for (const l of listeners) l(s);
}

function dismissExisting() {
  if (!current) return;
  if (current.kind === 'prompt') current.resolve(null);
  else current.resolve(false);
}

export function promptDialog(options: PromptOptions): Promise<string | null> {
  return new Promise((resolve) => {
    dismissExisting();
    broadcast({ kind: 'prompt', options, resolve });
  });
}

export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    dismissExisting();
    broadcast({ kind: 'confirm', options, resolve });
  });
}

export function DialogHost() {
  const [active, setActive] = useState<Active | null>(current);
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fn = (s: Active | null) => setActive(s);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);

  useEffect(() => {
    if (active?.kind === 'prompt') {
      setValue(active.options.defaultValue ?? '');
      // Focus + select after the mount animation has a chance to start.
      const t = window.setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 60);
      return () => window.clearTimeout(t);
    }
  }, [active]);

  const open = active !== null;

  const close = (result: string | null | boolean) => {
    if (!active) return;
    if (active.kind === 'prompt') active.resolve(result as string | null);
    else active.resolve(result as boolean);
    broadcast(null);
  };

  const onCancel = () => close(active?.kind === 'prompt' ? null : false);
  const onConfirm = () => close(active?.kind === 'prompt' ? value : true);

  return (
    <RDialog.Root
      open={open}
      onOpenChange={(o) => {
        if (!o) onCancel();
      }}
    >
      <AnimatePresence>
        {open && active && (
          <RDialog.Portal forceMount>
            <RDialog.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
                className="fixed inset-0 z-[60] bg-black/30 backdrop-blur-sm"
              />
            </RDialog.Overlay>
            <RDialog.Content asChild>
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -6 }}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                className="glass-strong fixed left-1/2 top-1/2 z-[61] w-[min(440px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[var(--radius-lg)] shadow-2xl"
              >
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onConfirm();
                  }}
                >
                  <div className="px-5 pb-4 pt-5">
                    <RDialog.Title className="text-[15px] font-semibold text-[var(--fg)]">
                      {active.options.title}
                    </RDialog.Title>
                    {active.options.description && (
                      <RDialog.Description className="mt-1 text-[13px] leading-relaxed text-[var(--fg-muted)]">
                        {active.options.description}
                      </RDialog.Description>
                    )}

                    {active.kind === 'prompt' && (
                      <input
                        ref={inputRef}
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        placeholder={active.options.placeholder}
                        maxLength={active.options.maxLength}
                        className="mt-4 w-full rounded-[var(--radius-sm)] bg-[var(--hover)] px-3 py-2 text-sm text-[var(--fg)] outline-none ring-1 ring-transparent transition placeholder:text-[var(--fg-subtle)] focus:bg-[var(--active)] focus:ring-[var(--color-accent-soft)]/40"
                        autoComplete="off"
                        spellCheck={false}
                      />
                    )}
                  </div>

                  <footer className="flex items-center justify-end gap-2 border-t border-[var(--glass-border)] bg-[var(--hover)]/30 px-4 py-3">
                    <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
                      {active.options.cancelLabel ?? 'Cancel'}
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      variant={
                        active.kind === 'confirm' && active.options.danger
                          ? 'danger'
                          : 'primary'
                      }
                    >
                      {active.options.okLabel ?? (active.kind === 'prompt' ? 'OK' : 'Confirm')}
                    </Button>
                  </footer>
                </form>
              </motion.div>
            </RDialog.Content>
          </RDialog.Portal>
        )}
      </AnimatePresence>
    </RDialog.Root>
  );
}
