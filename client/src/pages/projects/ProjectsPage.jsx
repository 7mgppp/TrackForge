import { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Calendar, FolderKanban, LayoutGrid, List, Plus, Search } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import {
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  Card,
  CardBody,
  CardFooter,
  EmptyState,
  Input,
  Select,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  Tabs,
} from '../../components/ui';
import { ProjectStatusBadge } from '../../components/domain/ProjectStatusBadge';
import { useWorkspace } from '../../context/WorkspaceContext';
import { PROJECT_STATUSES } from '../../utils/constants';
import { formatProgress, formatShortDate } from '../../utils/formatters';

export function ProjectsPage() {
  const { projects, issues, memberMap, isLoading, openCreateProject } = useWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const query = searchParams.get('q') || '';
  const statusFilter = searchParams.get('status') || 'all';
  const viewMode = searchParams.get('view') === 'table' ? 'table' : 'grid';

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || (key === 'view' && value === 'grid')) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((project) => {
      if (statusFilter !== 'all' && project.status !== statusFilter) return false;
      if (
        q &&
        !project.name.toLowerCase().includes(q) &&
        !project.key.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [projects, statusFilter, query]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Projects"
        subtitle="Manage engineering initiatives, delivery progress, and scoped issue trackers."
        badge={
          <Badge variant="neutral" pill className="tabular-nums">
            {projects.length}
          </Badge>
        }
        actions={
          <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreateProject}>
            New Project
          </Button>
        }
      />

      {/* Filter & View Switcher Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-full sm:w-64">
            <Input
              size="sm"
              type="search"
              leftIcon={Search}
              placeholder="Search projects..."
              value={query}
              onChange={(e) => setParam('q', e.target.value)}
            />
          </div>
          <div className="flex-1 sm:flex-none sm:w-36">
            <Select
              size="sm"
              aria-label="Filter projects by status"
              value={statusFilter}
              onChange={(e) => setParam('status', e.target.value)}
            >
              <option value="all">All statuses</option>
              {PROJECT_STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <Tabs
          variant="segmented"
          value={viewMode}
          onChange={(next) => setParam('view', next)}
          items={[
            { value: 'grid', label: 'Grid', icon: LayoutGrid },
            { value: 'table', label: 'Table', icon: List },
          ]}
        />
      </div>

      {/* Loading / Empty / Data State */}
      {isLoading && projects.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Card key={idx}>
              <CardBody className="space-y-3.5">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-8 w-8 rounded-lg" />
                  <div className="space-y-1.5 flex-1">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-1.5 w-full rounded-full" />
              </CardBody>
            </Card>
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <Card>
          <EmptyState
            icon={FolderKanban}
            title="No projects found"
            description="Adjust your search or status filter, or create a new project to begin."
            action={
              <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreateProject}>
                New Project
              </Button>
            }
          />
        </Card>
      ) : viewMode === 'grid' ? (
        /* Grid View */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredProjects.map((project) => {
            const projIssues = issues.filter((i) => i.projectId === project.id);
            const totalCount = projIssues.length || project.issueCounts?.total || 0;
            const completedCount =
              projIssues.length > 0
                ? projIssues.filter((i) => i.status === 'done').length
                : project.issueCounts?.done || 0;
            const pct = formatProgress(completedCount, totalCount);
            const projMembers =
              project.members?.length > 0
                ? project.members
                : (project.memberIds || []).map((id) => memberMap[id]).filter(Boolean);

            return (
              <Link key={project.id} to={`/projects/${project.id}`} className="block group">
                <Card interactive className="h-full flex flex-col">
                  <CardBody className="flex-1 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-white font-mono text-xs font-semibold shrink-0"
                          style={{ backgroundColor: project.color }}
                        >
                          {project.key}
                        </span>
                        <div className="min-w-0">
                          <h2 className="text-[14.5px] font-semibold text-ink truncate group-hover:text-primary transition-colors">
                            {project.name}
                          </h2>
                          <span className="text-[11.5px] text-ink-muted inline-flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            Created {formatShortDate(project.createdAt)}
                          </span>
                        </div>
                      </div>
                      <ProjectStatusBadge status={project.status} />
                    </div>

                    <p className="text-xs leading-5 text-ink-secondary line-clamp-2">
                      {project.description || 'No project description provided yet.'}
                    </p>

                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-ink-muted">Progress</span>
                        <span className="font-medium text-ink tabular-nums">
                          {completedCount}/{totalCount} issues ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-surface-subtle overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </CardBody>

                  <CardFooter>
                    <AvatarGroup members={projMembers} size="xs" />
                    <span className="text-[11.5px] text-ink-muted tabular-nums">
                      Updated {formatShortDate(project.updatedAt)}
                    </span>
                  </CardFooter>
                </Card>
              </Link>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <Card>
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Project</TableHeaderCell>
                <TableHeaderCell className="w-24">Key</TableHeaderCell>
                <TableHeaderCell className="w-32">Status</TableHeaderCell>
                <TableHeaderCell className="w-44">Progress</TableHeaderCell>
                <TableHeaderCell className="w-40">Owner</TableHeaderCell>
                <TableHeaderCell className="w-28 text-right">Updated</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {filteredProjects.map((project) => {
                const projIssues = issues.filter((i) => i.projectId === project.id);
                const totalCount = projIssues.length || project.issueCounts?.total || 0;
                const completedCount =
                  projIssues.length > 0
                    ? projIssues.filter((i) => i.status === 'done').length
                    : project.issueCounts?.done || 0;
                const pct = formatProgress(completedCount, totalCount);
                const lead = project.owner || memberMap[project.leadId];

                return (
                  <TableRow
                    key={project.id}
                    interactive
                    onClick={() => navigate(`/projects/${project.id}`)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: project.color }}
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-ink">{project.name}</p>
                          <p className="text-xs text-ink-muted truncate max-w-sm">
                            {project.description || 'No description'}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-ink-muted">
                      {project.key}
                    </TableCell>
                    <TableCell>
                      <ProjectStatusBadge status={project.status} />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <div className="h-1.5 flex-1 rounded-full bg-surface-subtle overflow-hidden">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs text-ink-muted tabular-nums w-9 text-right">
                          {pct}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {lead ? (
                        <div className="inline-flex items-center gap-2">
                          <Avatar name={lead.name} colorClass={lead.avatarColor} size="xs" />
                          <span className="text-xs text-ink-secondary">{lead.name}</span>
                        </div>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell className="text-right text-xs text-ink-muted tabular-nums">
                      {formatShortDate(project.updatedAt)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
