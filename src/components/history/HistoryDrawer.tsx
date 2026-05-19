import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { X, RotateCcw, Clock } from 'lucide-react';
import { useUIStore } from '@/stores/uiStore';
import { useNotesStore } from '@/stores/notesStore';
import { Button } from '@/components/ui/Button';
import { fullDate, relative } from '@/lib/time';
import { jsonToHtml } from '@/lib/markdown';
import { confirmDialog } from '@/lib/dialogs';
import type { NoteVersion } from '@/types';
import { cn } from '@/lib/cn';

export function HistoryDrawer() {
  const open = useUIStore((s) => s.historyOpen);
  const setOpen = useUIStore((s) => s.setHistoryOpen);
  const activeNoteId = useNotesStore((s) => s.activeNoteId);
  const listVersions = useNotesStore((s) => s.listVersions);
  const restoreVersion = useNotesStore((s) => s.restoreVersion);

  const [versions, setVersions] = useState<NoteVersion[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !activeNoteId) return;
    setLoading(true);
    listVersions(activeNoteId).then((v) => {
      setVersions(v);
      setSelectedId(v[0]?.id ?? null);
      setLoading(false);
    });
  }, [open, activeNoteId, listVersions]);

  const selected = useMemo(
    () => versions.find((v) => v.id === selectedId) ?? null,
    [versions, selectedId],
  );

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
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', stiffness: 320, damping: 34 }}
                className="glass-strong fixed inset-y-3 right-3 z-50 flex w-[min(680px,calc(100vw-1.5rem))] flex-col rounded-[var(--radius-lg)] shadow-2xl"
              >
                <header className="flex items-center justify-between border-b border-[var(--glass-border)] px-5 py-3">
                  <Dialog.Title className="flex items-center gap-2 text-sm font-semibold">
                    <Clock size={14} /> Version history
                  </Dialog.Title>
                  <button
                    onClick={() => setOpen(false)}
                    className="rounded p-1 text-[var(--fg-subtle)] hover:bg-[var(--hover)] hover:text-[var(--fg)]"
                  >
                    <X size={14} />
                  </button>
                </header>

                <div className="flex flex-1 min-h-0">
                  <aside className="w-56 shrink-0 overflow-y-auto border-r border-[var(--glass-border)] p-2">
                    {loading ? (
                      <p className="px-2 py-2 text-xs text-[var(--fg-subtle)]">Loading…</p>
                    ) : versions.length === 0 ? (
                      <p className="px-2 py-2 text-xs text-[var(--fg-subtle)]">
                        No saved versions yet. Versions are captured automatically as you edit.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-0.5">
                        {versions.map((v) => (
                          <button
                            key={v.id}
                            onClick={() => setSelectedId(v.id)}
                            className={cn(
                              'flex flex-col items-start gap-0.5 rounded-[var(--radius-sm)] px-2 py-1.5 text-left transition',
                              v.id === selectedId
                                ? 'bg-[var(--selected)] text-[var(--fg)]'
                                : 'text-[var(--fg-muted)] hover:bg-[var(--hover)]',
                            )}
                          >
                            <span className="text-xs font-medium text-[var(--fg)]">
                              {relative(v.createdAt)}
                            </span>
                            <span className="truncate text-[10.5px] text-[var(--fg-subtle)]">
                              {v.title.trim() || 'Untitled'}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </aside>

                  <section className="flex-1 flex flex-col min-w-0">
                    {selected ? (
                      <>
                        <div className="flex items-center justify-between border-b border-[var(--glass-border)] px-5 py-2.5">
                          <span className="text-xs text-[var(--fg-subtle)]">
                            {fullDate(selected.createdAt)}
                          </span>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={async () => {
                              const ok = await confirmDialog({
                                title: 'Restore this version?',
                                description: 'Your current note will be saved as a new version first, so nothing is lost.',
                                okLabel: 'Restore',
                              });
                              if (ok) {
                                await restoreVersion(selected.id);
                                setOpen(false);
                              }
                            }}
                          >
                            <RotateCcw size={12} /> Restore
                          </Button>
                        </div>
                        <div className="flex-1 overflow-y-auto px-6 py-5">
                          <h1 className="mb-3 text-2xl font-bold tracking-tight">{selected.title || 'Untitled'}</h1>
                          <div
                            className="ProseMirror"
                            dangerouslySetInnerHTML={{ __html: jsonToHtml(selected.contentJSON) }}
                          />
                        </div>
                      </>
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-[var(--fg-muted)]">
                        Pick a version to preview.
                      </div>
                    )}
                  </section>
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
