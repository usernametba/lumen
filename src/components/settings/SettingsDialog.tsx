import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import { useRef, useState } from 'react';
import { X, Settings, Sun, Moon, Monitor, Download, Upload, Trash2, Keyboard } from 'lucide-react';
import { toast } from 'sonner';
import { useUIStore } from '@/stores/uiStore';
import { useNotesStore } from '@/stores/notesStore';
import { Button } from '@/components/ui/Button';
import { exportAll } from '@/lib/export';
import { importFiles } from '@/lib/import';
import { db } from '@/db/db';
import { cn } from '@/lib/cn';
import { SHORTCUTS } from '@/lib/shortcuts';
import { KeyHint } from '@/components/ui/KeyHint';

type Tab = 'general' | 'data' | 'shortcuts';

export function SettingsDialog() {
  const open = useUIStore((s) => s.settingsOpen);
  const setOpen = useUIStore((s) => s.setSettingsOpen);
  const theme = useUIStore((s) => s.theme);
  const setTheme = useUIStore((s) => s.setTheme);
  const load = useNotesStore((s) => s.load);

  const [tab, setTab] = useState<Tab>('general');
  const fileInput = useRef<HTMLInputElement>(null);
  const [wipeConfirm, setWipeConfirm] = useState('');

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
                className="glass-strong fixed left-1/2 top-1/2 z-50 flex w-[min(720px,calc(100vw-2rem))] max-h-[80vh] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[var(--radius-lg)] shadow-2xl"
              >
                <aside className="w-44 shrink-0 border-r border-[var(--glass-border)] p-3">
                  <Dialog.Title className="flex items-center gap-2 px-2 py-1 text-sm font-semibold">
                    <Settings size={14} /> Settings
                  </Dialog.Title>
                  <nav className="mt-3 flex flex-col gap-0.5">
                    <TabBtn id="general" active={tab === 'general'} onClick={() => setTab('general')}>
                      General
                    </TabBtn>
                    <TabBtn id="data" active={tab === 'data'} onClick={() => setTab('data')}>
                      Data
                    </TabBtn>
                    <TabBtn id="shortcuts" active={tab === 'shortcuts'} onClick={() => setTab('shortcuts')}>
                      Shortcuts
                    </TabBtn>
                  </nav>
                </aside>

                <div className="flex-1 min-w-0 overflow-y-auto p-6">
                  <button
                    onClick={() => setOpen(false)}
                    className="absolute right-3 top-3 rounded p-1 text-[var(--fg-subtle)] hover:bg-[var(--hover)] hover:text-[var(--fg)]"
                  >
                    <X size={14} />
                  </button>

                  {tab === 'general' && (
                    <section className="space-y-6">
                      <div>
                        <h3 className="text-sm font-semibold">Theme</h3>
                        <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                          Choose how Lumen looks. System matches your OS preference.
                        </p>
                        <div className="mt-3 grid grid-cols-3 gap-2">
                          <ThemeChip active={theme === 'light'} onClick={() => setTheme('light')} icon={<Sun size={14} />} label="Light" />
                          <ThemeChip active={theme === 'dark'} onClick={() => setTheme('dark')} icon={<Moon size={14} />} label="Dark" />
                          <ThemeChip active={theme === 'system'} onClick={() => setTheme('system')} icon={<Monitor size={14} />} label="System" />
                        </div>
                      </div>
                      <div className="space-y-1 border-t border-[var(--glass-border)] pt-5 text-xs text-[var(--fg-subtle)]">
                        <p>Lumen v0.1.0 — local-first notes</p>
                        <p>Built with TipTap · Dexie · Tailwind · Framer Motion.</p>
                      </div>
                    </section>
                  )}

                  {tab === 'data' && (
                    <section className="space-y-6">
                      <div>
                        <h3 className="text-sm font-semibold">Export</h3>
                        <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                          Download a zip with all notes as JSON and markdown.
                        </p>
                        <Button
                          variant="subtle"
                          size="sm"
                          className="mt-3"
                          onClick={async () => {
                            await exportAll();
                            toast.success('Exported all notes');
                          }}
                        >
                          <Download size={13} /> Export everything
                        </Button>
                      </div>

                      <div className="border-t border-[var(--glass-border)] pt-5">
                        <h3 className="text-sm font-semibold">Import</h3>
                        <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                          Import markdown files, single note JSON, or a Lumen backup.
                        </p>
                        <input
                          ref={fileInput}
                          type="file"
                          multiple
                          accept=".md,.markdown,.json"
                          className="hidden"
                          onChange={async (e) => {
                            const files = e.target.files;
                            if (!files?.length) return;
                            try {
                              const count = await importFiles(files);
                              await load();
                              toast.success(`Imported ${count} note${count === 1 ? '' : 's'}`);
                            } catch (err) {
                              toast.error('Import failed');
                              console.error(err);
                            } finally {
                              if (fileInput.current) fileInput.current.value = '';
                            }
                          }}
                        />
                        <Button variant="subtle" size="sm" className="mt-3" onClick={() => fileInput.current?.click()}>
                          <Upload size={13} /> Choose files…
                        </Button>
                      </div>

                      <div className="border-t border-[var(--glass-border)] pt-5">
                        <h3 className="text-sm font-semibold text-[oklch(0.65_0.2_25)]">Danger zone</h3>
                        <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                          Permanently delete all notes, folders, tags, and versions on this device.
                          Type <code className="rounded bg-[var(--hover)] px-1">delete everything</code> to confirm.
                        </p>
                        <div className="mt-3 flex gap-2">
                          <input
                            value={wipeConfirm}
                            onChange={(e) => setWipeConfirm(e.target.value)}
                            placeholder="delete everything"
                            className="flex-1 rounded-[var(--radius-sm)] bg-[var(--hover)] px-3 py-1.5 text-sm outline-none ring-0 placeholder:text-[var(--fg-subtle)] focus:bg-[var(--active)]"
                          />
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={wipeConfirm !== 'delete everything'}
                            onClick={async () => {
                              await db.notes.clear();
                              await db.folders.clear();
                              await db.tags.clear();
                              await db.versions.clear();
                              await load();
                              setWipeConfirm('');
                              toast.success('Wiped all data');
                            }}
                          >
                            <Trash2 size={13} /> Wipe all data
                          </Button>
                        </div>
                      </div>
                    </section>
                  )}

                  {tab === 'shortcuts' && (
                    <section>
                      <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold">
                        <Keyboard size={13} /> Keyboard shortcuts
                      </h3>
                      <div className="grid grid-cols-2 gap-x-8 gap-y-6">
                        {Object.entries(groupBy(SHORTCUTS, 'group')).map(([group, items]) => (
                          <div key={group} className="space-y-2">
                            <h4 className="text-[10px] font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                              {group}
                            </h4>
                            <ul className="space-y-1.5">
                              {items.map((s) => (
                                <li
                                  key={s.combo + s.description}
                                  className="flex items-center justify-between gap-3 text-[12.5px] text-[var(--fg-muted)]"
                                >
                                  <span>{s.description}</span>
                                  <KeyHint combo={s.combo} />
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}

function TabBtn({
  id,
  active,
  onClick,
  children,
}: {
  id: string;
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      data-tab={id}
      onClick={onClick}
      className={cn(
        'flex h-8 items-center rounded-[var(--radius-sm)] px-2 text-sm transition',
        active ? 'bg-[var(--selected)] text-[var(--fg)]' : 'text-[var(--fg-muted)] hover:bg-[var(--hover)]',
      )}
    >
      {children}
    </button>
  );
}

function ThemeChip({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex flex-col items-center gap-1 rounded-[var(--radius-md)] border px-2 py-3 text-xs transition',
        active
          ? 'border-[var(--color-accent-soft)]/40 bg-[var(--selected)] text-[var(--fg)]'
          : 'border-[var(--glass-border)] text-[var(--fg-muted)] hover:bg-[var(--hover)]',
      )}
    >
      <span className={cn(active && 'text-[var(--color-accent-soft)]')}>{icon}</span>
      <span>{label}</span>
    </button>
  );
}

function groupBy<T, K extends keyof T>(arr: T[], key: K): Record<string, T[]> {
  const out: Record<string, T[]> = {};
  for (const item of arr) {
    const k = String(item[key]);
    (out[k] ??= []).push(item);
  }
  return out;
}
