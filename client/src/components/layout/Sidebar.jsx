import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  CircleDot,
  Kanban,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  Layers,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { useAuth } from '../../context/AuthContext';
import { useSidebar } from '../../context/SidebarContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useToast } from '../../context/ToastContext';
import { Avatar } from '../ui/Avatar';

const PRIMARY_NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/issues', label: 'Issues', icon: CircleDot },
  { to: '/board', label: 'Kanban Board', icon: Kanban },
];

export function SidebarContent({ isMobile = false, onNavigate }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { collapsed, toggleCollapsed } = useSidebar();
  const { projects } = useWorkspace();
  const { addToast } = useToast();
  const isCompact = !isMobile && collapsed;

  const handleLogout = () => {
    logout();
    onNavigate?.();
    addToast({ variant: 'info', title: 'Signed out' });
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex h-full flex-col bg-sidebar text-ink select-none">
      {/* Workspace Brand Header (desktop only; mobile Drawer supplies its own header) */}
      {!isMobile ? (
        <div
          className={cn(
            'flex h-14 items-center border-b border-border px-3 shrink-0',
            isCompact ? 'justify-center' : 'justify-between'
          )}
        >
          <Link
            to="/"
            onClick={onNavigate}
            className="flex items-center gap-2.5 min-w-0 rounded-lg px-1 py-1"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-white shadow-[var(--shadow-card)] shrink-0">
              <Layers className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </span>
            {!isCompact ? (
              <div className="min-w-0">
                <span className="block text-sm font-semibold tracking-[-0.02em] text-ink leading-tight">
                  TrackForge
                </span>
                <span className="block text-[11px] text-ink-muted leading-tight">
                  Engineering Workspace
                </span>
              </div>
            ) : null}
          </Link>

          {!isCompact ? (
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="Collapse sidebar"
              className="flex h-7 w-7 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle hover:text-ink transition-colors"
            >
              <PanelLeftClose className="h-4 w-4" strokeWidth={1.6} />
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto thin-scrollbar px-2.5 py-3 space-y-5">
        <nav aria-label="Primary navigation" className="space-y-0.5">
          {!isCompact ? (
            <p className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              Workspace
            </p>
          ) : null}
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                title={isCompact ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition-colors duration-150',
                    isCompact && 'justify-center px-0',
                    isActive
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0',
                        isActive ? 'text-primary' : 'text-ink-muted'
                      )}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    {!isCompact ? <span className="truncate">{item.label}</span> : null}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Pinned / Active Projects Quick Access */}
        {!isCompact ? (
          <div className="space-y-0.5">
            <div className="flex items-center justify-between px-2.5 pb-1.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                Projects
              </p>
              <Link
                to="/projects"
                onClick={onNavigate}
                className="text-[11px] font-medium text-ink-muted hover:text-primary transition-colors"
              >
                All
              </Link>
            </div>
            {projects.length === 0 ? (
              <p className="px-2.5 py-1 text-xs text-ink-muted">No projects yet</p>
            ) : (
              projects.slice(0, 5).map((project) => (
                <NavLink
                  key={project.id}
                  to={`/projects/${project.id}`}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors duration-150',
                      isActive
                        ? 'bg-primary-50 text-primary-700 font-medium'
                        : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink'
                    )
                  }
                >
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: project.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate flex-1">{project.name}</span>
                  <span className="font-mono text-[11px] text-ink-muted">{project.key}</span>
                </NavLink>
              ))
            )}
          </div>
        ) : null}
      </div>

      {/* Footer — Expand Toggle / User Card & Sign Out */}
      <div className="border-t border-border p-2.5 space-y-1.5 shrink-0">
        {isCompact ? (
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label="Expand sidebar"
            className="flex h-8 w-full items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle hover:text-ink transition-colors"
          >
            <PanelLeftOpen className="h-4 w-4" strokeWidth={1.6} />
          </button>
        ) : null}

        {user ? (
          <div
            className={cn(
              'flex items-center gap-2 rounded-lg px-2 py-1.5',
              isCompact ? 'flex-col justify-center px-0' : 'justify-between'
            )}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar name={user.name} colorClass={user.avatarColor} size="md" />
              {!isCompact ? (
                <div className="min-w-0">
                  <p className="text-xs font-medium text-ink truncate">{user.name}</p>
                  <p className="text-[11px] text-ink-muted truncate">{user.email}</p>
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className={cn(
                'flex items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle hover:text-rose-600 transition-colors shrink-0',
                isCompact ? 'h-8 w-full' : 'h-7 w-7'
              )}
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function Sidebar() {
  const { collapsed } = useSidebar();

  return (
    <aside
      aria-label="Workspace sidebar"
      className={cn(
        'hidden lg:block shrink-0 border-r border-border transition-[width] duration-200',
        collapsed ? 'w-16' : 'w-60'
      )}
    >
      <div className="sticky top-0 h-dvh">
        <SidebarContent />
      </div>
    </aside>
  );
}
