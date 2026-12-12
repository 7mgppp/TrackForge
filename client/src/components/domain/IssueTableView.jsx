import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CircleDot, Plus, RotateCcw, Search } from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardBody,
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
} from '../ui';
import { IssueKeyBadge } from './IssueKeyBadge';
import { IssuePriorityBadge } from './IssuePriorityBadge';
import { IssueStatusBadge } from './IssueStatusBadge';
import { useWorkspace } from '../../context/WorkspaceContext';
import { ISSUE_PRIORITIES, ISSUE_STATUSES } from '../../utils/constants';
import { formatShortDate } from '../../utils/formatters';

export function IssueTableView({ scopedProjectId = '' }) {
  const { issues, projects, projectMap, memberMap, members, isLoading, openCreateIssue } =
    useWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get('q') || '';
  const statusFilter = searchParams.get('status') || 'all';
  const priorityFilter = searchParams.get('priority') || 'all';
  const assigneeFilter = searchParams.get('assignee') || 'all';
  const projectFilter = scopedProjectId || searchParams.get('project') || 'all';

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('q');
    next.delete('status');
    next.delete('priority');
    next.delete('assignee');
    next.delete('project');
    setSearchParams(next, { replace: true });
  };

  const openIssue = (issue) => {
    const next = new URLSearchParams(searchParams);
    next.set('issue', issue.key);
    setSearchParams(next);
  };

  const hasActiveFilters =
    Boolean(query) ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    assigneeFilter !== 'all' ||
    (!scopedProjectId && projectFilter !== 'all');

  const filteredIssues = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return issues.filter((issue) => {
      if (projectFilter !== 'all' && issue.projectId !== projectFilter) return false;
      if (statusFilter !== 'all' && issue.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && issue.priority !== priorityFilter) return false;
      if (assigneeFilter === 'unassigned') {
        if (issue.assigneeId) return false;
      } else if (assigneeFilter !== 'all' && issue.assigneeId !== assigneeFilter) {
        return false;
      }
      if (normalizedQuery) {
        const matchesTitle = issue.title.toLowerCase().includes(normalizedQuery);
        const matchesKey = issue.key.toLowerCase().includes(normalizedQuery);
        if (!matchesTitle && !matchesKey) return false;
      }
      return true;
    });
  }, [issues, projectFilter, statusFilter, priorityFilter, assigneeFilter, query]);

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-full sm:w-64">
            <Input
              size="sm"
              type="search"
              leftIcon={Search}
              placeholder="Filter by key or title..."
              value={query}
              onChange={(e) => setParam('q', e.target.value)}
            />
          </div>

          {!scopedProjectId ? (
            <div className="flex-1 min-w-[140px] sm:flex-none sm:w-40">
              <Select
                size="sm"
                aria-label="Filter by project"
                value={projectFilter}
                onChange={(e) => setParam('project', e.target.value)}
              >
                <option value="all">All projects</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          <div className="flex-1 min-w-[130px] sm:flex-none sm:w-36">
            <Select
              size="sm"
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setParam('status', e.target.value)}
            >
              <option value="all">All statuses</option>
              {ISSUE_STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex-1 min-w-[130px] sm:flex-none sm:w-36">
            <Select
              size="sm"
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => setParam('priority', e.target.value)}
            >
              <option value="all">All priorities</option>
              {ISSUE_PRIORITIES.map((priority) => (
                <option key={priority.value} value={priority.value}>
                  {priority.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex-1 min-w-[140px] sm:flex-none sm:w-40">
            <Select
              size="sm"
              aria-label="Filter by assignee"
              value={assigneeFilter}
              onChange={(e) => setParam('assignee', e.target.value)}
            >
              <option value="all">All assignees</option>
              <option value="unassigned">Unassigned</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </Select>
          </div>

          {hasActiveFilters ? (
            <Button variant="ghost" size="sm" leftIcon={RotateCcw} onClick={resetFilters}>
              Reset
            </Button>
          ) : null}
        </div>

        <span className="text-xs text-ink-muted tabular-nums">
          Showing {filteredIssues.length} {filteredIssues.length === 1 ? 'issue' : 'issues'}
        </span>
      </div>

      {/* Issue Table Card */}
      <Card>
        {isLoading && issues.length === 0 ? (
          <CardBody className="space-y-3">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-4">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="h-5 w-24 rounded-full" />
                <Skeleton className="h-5 w-20 rounded-md" />
              </div>
            ))}
          </CardBody>
        ) : filteredIssues.length === 0 ? (
          <EmptyState
            icon={CircleDot}
            title="No matching issues"
            description={
              hasActiveFilters
                ? 'Try clearing or adjusting your active filters to view more issues.'
                : 'Create your first issue to start tracking work in this view.'
            }
            action={
              hasActiveFilters ? (
                <Button variant="secondary" size="sm" onClick={resetFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={Plus}
                  onClick={() => openCreateIssue({ projectId: scopedProjectId })}
                >
                  New Issue
                </Button>
              )
            }
          />
        ) : (
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell className="w-28">Key</TableHeaderCell>
                <TableHeaderCell>Title</TableHeaderCell>
                {!scopedProjectId ? <TableHeaderCell className="w-40">Project</TableHeaderCell> : null}
                <TableHeaderCell className="w-32">Status</TableHeaderCell>
                <TableHeaderCell className="w-28">Priority</TableHeaderCell>
                <TableHeaderCell className="w-40">Assignee</TableHeaderCell>
                <TableHeaderCell className="w-28 text-right">Due</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {filteredIssues.map((issue) => {
                const project = projectMap[issue.projectId] || issue.project;
                const assignee = issue.assignee || memberMap[issue.assigneeId];

                return (
                  <TableRow
                    key={issue.id}
                    interactive
                    onClick={() => openIssue(issue)}
                  >
                    <TableCell>
                      <IssueKeyBadge issueKey={issue.key} />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium text-ink truncate max-w-md">
                          {issue.title}
                        </span>
                        {issue.labels?.[0] ? (
                          <Badge variant="neutral" className="hidden xl:inline-flex">
                            {issue.labels[0]}
                          </Badge>
                        ) : null}
                      </div>
                    </TableCell>
                    {!scopedProjectId ? (
                      <TableCell>
                        {project ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-ink-secondary whitespace-nowrap">
                            <span
                              className="h-2 w-2 rounded-full shrink-0"
                              style={{ backgroundColor: project.color }}
                            />
                            {project.name}
                          </span>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                    ) : null}
                    <TableCell>
                      <IssueStatusBadge status={issue.status} />
                    </TableCell>
                    <TableCell>
                      <IssuePriorityBadge priority={issue.priority} />
                    </TableCell>
                    <TableCell>
                      {assignee ? (
                        <div className="inline-flex items-center gap-2 whitespace-nowrap">
                          <Avatar
                            name={assignee.name}
                            colorClass={assignee.avatarColor}
                            size="xs"
                          />
                          <span className="text-xs text-ink-secondary">{assignee.name}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-ink-muted">Unassigned</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right text-xs text-ink-muted tabular-nums whitespace-nowrap">
                      {formatShortDate(issue.dueDate)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
