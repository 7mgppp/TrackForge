import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ChevronRight, Menu, Plus, Search } from 'lucide-react';
import { useSidebar } from '../../context/SidebarContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

function useBreadcrumbs() {
  const location = useLocation();
  const { projectId } = useParams();
  const { projectMap } = useWorkspace();

  const segments = location.pathname.split('/').filter(Boolean);
  if (segments.length === 0) {
    return [{ label: 'Dashboard', to: '/' }];
  }

  if (segments[0] === 'projects') {
    const crumbs = [{ label: 'Projects', to: '/projects' }];
    if (projectId) {
      const project = projectMap[projectId] || projectMap[projectId.toUpperCase()];
      crumbs.push({
        label: project ? project.name : projectId,
        to: `/projects/${projectId}`,
      });
      if (segments[2] === 'issues') {
        crumbs.push({ label: 'Issues', to: `/projects/${projectId}/issues` });
      } else if (segments[2] === 'board') {
        crumbs.push({ label: 'Board', to: `/projects/${projectId}/board` });
      }
    }
    return crumbs;
  }

  if (segments[0] === 'issues') {
    return [{ label: 'Issues', to: '/issues' }];
  }

  if (segments[0] === 'board') {
    return [{ label: 'Kanban Board', to: '/board' }];
  }

  return [{ label: 'Workspace', to: '/' }];
}

export function Topbar() {
  const { setMobileOpen } = useSidebar();
  const { openCreateIssue } = useWorkspace();
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const breadcrumbs = useBreadcrumbs();
  const urlQuery = searchParams.get('q') || '';
  const [searchValue, setSearchValue] = useState(urlQuery);

  useEffect(() => {
    setSearchValue(urlQuery);
  }, [urlQuery]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const trimmed = searchValue.trim();
    if (!trimmed) {
      navigate('/issues');
      return;
    }
    navigate(`/issues?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-border bg-surface/95 backdrop-blur-sm px-4 lg:px-6 shrink-0">
      <div className="flex items-center gap-2.5 min-w-0">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Open navigation menu"
          onClick={() => setMobileOpen(true)}
          className="lg:hidden text-ink-secondary"
        >
          <Menu className="h-4 w-4" strokeWidth={1.75} />
        </Button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13.5px] min-w-0">
          {breadcrumbs.map((crumb, index) => {
            const isLast = index === breadcrumbs.length - 1;
            return (
              <div key={crumb.to} className="flex items-center gap-1.5 min-w-0">
                {index > 0 ? (
                  <ChevronRight
                    className="h-3.5 w-3.5 text-ink-subtle shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                ) : null}
                {isLast ? (
                  <span className="font-medium text-ink truncate">{crumb.label}</span>
                ) : (
                  <Link
                    to={crumb.to}
                    className="text-ink-muted hover:text-ink transition-colors truncate"
                  >
                    {crumb.label}
                  </Link>
                )}
              </div>
            );
          })}
        </nav>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <form onSubmit={handleSearchSubmit} className="hidden sm:block w-56 md:w-64">
          <Input
            size="sm"
            type="search"
            enterKeyHint="search"
            leftIcon={Search}
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder="Search issues..."
            aria-label="Search issues"
            className="bg-canvas/70 focus:bg-surface"
          />
        </form>

        <Button
          variant="ghost"
          size="icon"
          aria-label="Search issues"
          onClick={() => navigate('/issues')}
          className="sm:hidden text-ink-secondary"
        >
          <Search className="h-4 w-4" strokeWidth={1.75} />
        </Button>

        <Button
          variant="primary"
          size="sm"
          leftIcon={Plus}
          onClick={() => openCreateIssue({ projectId: projectId || '' })}
        >
          New Issue
        </Button>
      </div>
    </header>
  );
}
