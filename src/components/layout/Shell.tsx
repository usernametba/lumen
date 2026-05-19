import { useCallback } from 'react';
import { Sidebar } from './Sidebar';
import { NoteList } from './NoteList';
import { EditorPane } from './EditorPane';
import { ResizeHandle } from './ResizeHandle';
import { useUIStore } from '@/stores/uiStore';
import { AnimatePresence, motion } from 'framer-motion';

const SIDEBAR_MIN = 200;
const SIDEBAR_MAX = 360;
const LIST_MIN = 240;
const LIST_MAX = 480;

export function Shell() {
  const sidebarWidth = useUIStore((s) => s.sidebarWidth);
  const listWidth = useUIStore((s) => s.listWidth);
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);
  const setSidebarWidth = useUIStore((s) => s.setSidebarWidth);
  const setListWidth = useUIStore((s) => s.setListWidth);

  const resizeSidebar = useCallback(
    (dx: number) => {
      const next = Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, sidebarWidth + dx));
      setSidebarWidth(next);
    },
    [sidebarWidth, setSidebarWidth],
  );
  const resizeList = useCallback(
    (dx: number) => {
      const next = Math.min(LIST_MAX, Math.max(LIST_MIN, listWidth + dx));
      setListWidth(next);
    },
    [listWidth, setListWidth],
  );

  return (
    <div className="flex h-full w-full gap-3 p-3">
      <AnimatePresence initial={false} mode="popLayout">
        {!sidebarCollapsed && (
          <motion.aside
            key="sidebar"
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: sidebarWidth }}
            exit={{ opacity: 0, width: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            style={{ width: sidebarWidth }}
            className="h-full shrink-0"
          >
            <Sidebar />
          </motion.aside>
        )}
      </AnimatePresence>

      {!sidebarCollapsed && <ResizeHandle onResize={resizeSidebar} />}

      <section style={{ width: listWidth }} className="h-full shrink-0">
        <NoteList />
      </section>

      <ResizeHandle onResize={resizeList} />

      <main className="h-full flex-1 min-w-0">
        <EditorPane />
      </main>
    </div>
  );
}
