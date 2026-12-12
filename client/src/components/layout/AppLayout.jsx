import { Outlet, useLocation, useSearchParams } from 'react-router-dom';
import { Layers, RefreshCw } from 'lucide-react';
import { Sidebar, SidebarContent } from './Sidebar';
import { Topbar } from './Topbar';
import { Button } from '../ui/Button';
import { Drawer } from '../ui/Drawer';
import { useSidebar } from '../../context/SidebarContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { CreateIssueModal } from '../domain/CreateIssueModal';
import { CreateProjectModal } from '../domain/CreateProjectModal';
import { IssueDetailDrawer } from '../domain/IssueDetailDrawer';
import { cn } from '../../utils/cn';

export function AppLayout() {
  const { mobileOpen, setMobileOpen } = useSidebar();
  const { error, refreshWorkspace } = useWorkspace();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeIssueId = searchParams.get('issue');

  const isBoardRoute =
    location.pathname === '/board' || location.pathname.endsWith('/board');

  const closeIssueDrawer = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('issue');
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="min-h-dvh flex bg-canvas text-ink">
      <Sidebar />

      <Drawer
        isOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title="TrackForge"
        headerLeading={
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-white shrink-0">
            <Layers className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          </span>
        }
        side="left"
        widthClass="max-w-[272px]"
      >
        <SidebarContent isMobile onNavigate={() => setMobileOpen(false)} />
      </Drawer>

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar />
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <div
            className={cn(
              'mx-auto w-full',
              isBoardRoute ? 'max-w-[1640px]' : 'max-w-[1440px]'
            )}
          >
            {error ? (
              <div
                role="alert"
                className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
              >
                <span>{error}</span>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={RefreshCw}
                  onClick={refreshWorkspace}
                >
                  Retry
                </Button>
              </div>
            ) : null}

            <Outlet />
          </div>
        </main>
      </div>

      {/* Global Workspace Overlays */}
      <CreateIssueModal />
      <CreateProjectModal />
      <IssueDetailDrawer issueId={activeIssueId} onClose={closeIssueDrawer} />
    </div>
  );
}
