import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, RotateCcw, Search } from 'lucide-react';
import { Avatar, Button, Input, Select, Skeleton } from '../ui';
import { IssueKeyBadge } from './IssueKeyBadge';
import { IssuePriorityBadge } from './IssuePriorityBadge';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { ISSUE_PRIORITIES, ISSUE_STATUSES } from '../../utils/constants';
import { cn } from '../../utils/cn';

export function KanbanBoardView({ scopedProjectId = '' }) {
  const {
    issues,
    projects,
    projectMap,
    memberMap,
    isLoading,
    updateIssue,
    openCreateIssue,
  } = useWorkspace();
  const { addToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [draggedIssueId, setDraggedIssueId] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);

  const query = searchParams.get('q') || '';
  const priorityFilter = searchParams.get('priority') || 'all';
  const projectFilter = scopedProjectId || searchParams.get('project') || 'all';

  const hasActiveFilters =
    Boolean(query) ||
    priorityFilter !== 'all' ||
    (!scopedProjectId && projectFilter !== 'all');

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
    next.delete('priority');
    next.delete('project');
    setSearchParams(next, { replace: true });
  };

  const openIssue = (issue) => {
    const next = new URLSearchParams(searchParams);
    next.set('issue', issue.key);
    setSearchParams(next);
  };

  const filteredIssues = useMemo(() => {
    const q = query.trim().toLowerCase();
    return issues.filter((issue) => {
      if (projectFilter !== 'all' && issue.projectId !== projectFilter) return false;
      if (priorityFilter !== 'all' && issue.priority !== priorityFilter) return false;
      if (q && !issue.title.toLowerCase().includes(q) && !issue.key.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [issues, projectFilter, priorityFilter, query]);

  const handleDropOnColumn = async (targetStatus) => {
    if (!draggedIssueId) return;
    const issue = issues.find((item) => item.id === draggedIssueId);
    setDraggedIssueId(null);
    setDragOverColumn(null);

    if (!issue || issue.status === targetStatus) return;

    const statusLabel =
      ISSUE_STATUSES.find((s) => s.value === targetStatus)?.label || targetStatus;

    try {
      await updateIssue(issue.id, { status: targetStatus });
      addToast({
        variant: 'success',
        title: `Moved ${issue.key}`,
        description: `Status updated to ${statusLabel}.`,
        duration: 2400,
      });
    } catch (error) {
      addToast({
        variant: 'error',
        title: `Could not move ${issue.key}`,
        description: extractErrorMessage(error),
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Board Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="w-full sm:w-60">
            <Input
              size="sm"
              type="search"
              leftIcon={Search}
              placeholder="Filter board cards..."
              value={query}
              onChange={(e) => setParam('q', e.target.value)}
            />
          </div>

          {!scopedProjectId ? (
            <div className="flex-1 min-w-[140px] sm:flex-none sm:w-44">
              <Select
                size="sm"
                aria-label="Filter board by project"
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
              aria-label="Filter board by priority"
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

          {hasActiveFilters ? (
            <Button variant="ghost" size="sm" leftIcon={RotateCcw} onClick={resetFilters}>
              Reset
            </Button>
          ) : null}
        </div>

        <p className="text-xs text-ink-muted">
          Drag cards between columns or press Enter on a card to inspect details
        </p>
      </div>

      {/* Horizontal Columns Canvas */}
      <div className="flex gap-4 overflow-x-auto pb-4 thin-scrollbar items-start">
        {ISSUE_STATUSES.map((column) => {
          const columnIssues = filteredIssues.filter((item) => item.status === column.value);
          const isDropTarget = dragOverColumn === column.value;

          return (
            <section
              key={column.value}
              aria-label={`${column.label} column`}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverColumn !== column.value) setDragOverColumn(column.value);
              }}
              onDragLeave={() => {
                if (dragOverColumn === column.value) setDragOverColumn(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                handleDropOnColumn(column.value);
              }}
              className={cn(
                'flex flex-col w-[296px] shrink-0 rounded-xl border bg-sidebar/80 transition-colors duration-150',
                isDropTarget ? 'border-primary bg-primary-50/50' : 'border-border'
              )}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between gap-2 px-3 py-2.5 border-b border-border-subtle">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={cn('h-2 w-2 rounded-full shrink-0', column.dotClass)}
                    aria-hidden="true"
                  />
                  <h2 className="text-[13px] font-semibold text-ink truncate">{column.label}</h2>
                  <span className="px-1.5 py-0.5 text-[11px] font-medium rounded-full bg-surface text-ink-muted border border-border-subtle tabular-nums">
                    {columnIssues.length}
                  </span>
                </div>

                <button
                  type="button"
                  aria-label={`Add issue to ${column.label}`}
                  onClick={() =>
                    openCreateIssue({
                      projectId: scopedProjectId || (projectFilter !== 'all' ? projectFilter : ''),
                      status: column.value,
                    })
                  }
                  className="flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:bg-surface hover:text-ink transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>

              {/* Cards List */}
              <div className="p-2.5 space-y-2.5 min-h-[160px]">
                {isLoading && issues.length === 0 ? (
                  <div className="space-y-2.5">
                    <div className="bg-surface border border-border rounded-xl p-3.5 space-y-2.5">
                      <Skeleton className="h-3.5 w-16" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </div>
                ) : columnIssues.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-xs text-ink-muted">
                    No issues in {column.label}
                  </div>
                ) : (
                  columnIssues.map((issue) => {
                    const project = projectMap[issue.projectId] || issue.project;
                    const assignee = issue.assignee || memberMap[issue.assigneeId];

                    return (
                      <article
                        key={issue.id}
                        role="button"
                        tabIndex={0}
                        draggable
                        onDragStart={() => setDraggedIssueId(issue.id)}
                        onDragEnd={() => {
                          setDraggedIssueId(null);
                          setDragOverColumn(null);
                        }}
                        onClick={() => openIssue(issue)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openIssue(issue);
                          }
                        }}
                        className={cn(
                          'group cursor-pointer bg-surface border border-border rounded-xl p-3.5 space-y-3 shadow-[var(--shadow-card)]',
                          'transition-[box-shadow,border-color,opacity] duration-150 hover:border-border-strong hover:shadow-[var(--shadow-card-hover)]',
                          draggedIssueId === issue.id && 'opacity-50'
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <IssueKeyBadge issueKey={issue.key} />
                          <IssuePriorityBadge priority={issue.priority} />
                        </div>

                        <h3 className="text-[13.5px] font-medium text-ink leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                          {issue.title}
                        </h3>

                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          {project ? (
                            <span className="inline-flex items-center gap-1.5 text-[11.5px] text-ink-muted truncate">
                              <span
                                className="h-1.5 w-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: project.color }}
                              />
                              <span className="truncate">{project.name}</span>
                            </span>
                          ) : (
                            <span />
                          )}

                          {assignee ? (
                            <Avatar
                              name={assignee.name}
                              colorClass={assignee.avatarColor}
                              size="xs"
                            />
                          ) : null}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
