import { Sparkles, Settings, Sun, Moon, PanelLeftClose, Search } from 'lucide-react';
import { GlassPanel } from './GlassPanel';
import { SmartViews } from '@/components/sidebar/SmartViews';
import { FolderTree } from '@/components/sidebar/FolderTree';
import { TagList } from '@/components/sidebar/TagList';
import { Button } from '@/components/ui/Button';
import { Tooltip } from '@/components/ui/Tooltip';
import { KeyHint } from '@/components/ui/KeyHint';
import { useUIStore } from '@/stores/uiStore';

export function Sidebar() {
  const setPaletteOpen = useUIStore((s) => s.setPaletteOpen);
  const setSettingsOpen = useUIStore((s) => s.setSettingsOpen);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const toggleDark = useUIStore((s) => s.toggleDark);
  const resolvedTheme = useUIStore((s) => s.resolvedTheme);

  return (
    <GlassPanel className="flex h-full flex-col">
      <header className="flex items-center justify-between px-3 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] accent-gradient text-white shadow-sm">
            <Sparkles size={14} />
          </div>
          <span className="text-sm font-semibold tracking-tight text-accent-gradient">
            Lumen
          </span>
        </div>
        <Tooltip content="Collapse sidebar">
          <button
            onClick={toggleSidebar}
            className="rounded p-1 text-[var(--fg-subtle)] transition hover:bg-[var(--hover)] hover:text-[var(--fg)]"
          >
            <PanelLeftClose size={14} />
          </button>
        </Tooltip>
      </header>

      <div className="px-3 pb-2">
        <Button
          variant="subtle"
          size="sm"
          onClick={() => setPaletteOpen(true)}
          className="h-8 w-full justify-between px-2 text-[var(--fg-muted)]"
        >
          <span className="flex items-center gap-2">
            <Search size={13} />
            <span className="text-xs">Search…</span>
          </span>
          <KeyHint combo="Mod+K" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto pb-4 pt-2">
        <SmartViews />
        <div className="mt-4">
          <FolderTree />
        </div>
        <div className="mt-4">
          <TagList />
        </div>
      </div>

      <footer className="flex items-center gap-1 border-t border-[var(--glass-border)] px-3 py-2">
        <Tooltip content="Settings">
          <Button variant="ghost" size="icon" onClick={() => setSettingsOpen(true)}>
            <Settings size={14} />
          </Button>
        </Tooltip>
        <Tooltip content={resolvedTheme === 'dark' ? 'Light mode' : 'Dark mode'}>
          <Button variant="ghost" size="icon" onClick={toggleDark}>
            {resolvedTheme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </Button>
        </Tooltip>
      </footer>
    </GlassPanel>
  );
}
