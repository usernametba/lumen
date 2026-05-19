import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Keyboard } from 'lucide-react';
import { useMemo } from 'react';
import { useUIStore } from '@/stores/uiStore';
import { SHORTCUTS } from '@/lib/shortcuts';
import { KeyHint } from '@/components/ui/KeyHint';

export function ShortcutsDialog() {
  const open = useUIStore((s) => s.shortcutsOpen);
  const setOpen = useUIStore((s) => s.setShortcutsOpen);

  const grouped = useMemo(() => {
    const g: Record<string, typeof SHORTCUTS> = {};
    for (const s of SHORTCUTS) {
      (g[s.group] ??= []).push(s);
    }
    return g;
  }, []);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm"
              />
            </Dialog.Overlay>
            <Dialog.Content asChild>
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                className="glass-strong fixed left-1/2 top-1/2 z-50 w-[min(640px,calc(100vw-2rem))] max-h-[80vh] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[var(--radius-lg)] shadow-2xl"
              >
                <header className="flex items-center justify-between border-b border-[var(--glass-border)] px-5 py-3">
                  <Dialog.Title className="flex items-center gap-2 text-sm font-semibold">
                    <Keyboard size={14} /> Keyboard shortcuts
                  </Dialog.Title>
                  <button
                    onClick={() => setOpen(false)}
                    className="rounded p-1 text-[var(--fg-subtle)] hover:bg-[var(--hover)] hover:text-[var(--fg)]"
                  >
                    <X size={14} />
                  </button>
                </header>
                <div className="max-h-[calc(80vh-3rem)] overflow-y-auto p-5">
                  <div className="grid grid-cols-2 gap-x-8 gap-y-6">
                    {Object.entries(grouped).map(([group, items]) => (
                      <div key={group} className="space-y-2">
                        <h3 className="text-[10px] font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                          {group}
                        </h3>
                        <ul className="space-y-1.5">
                          {items.map((s) => (
                            <li
                              key={s.combo + s.description}
                              className="flex items-center justify-between gap-3 text-[13px] text-[var(--fg-muted)]"
                            >
                              <span>{s.description}</span>
                              <KeyHint combo={s.combo} />
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
