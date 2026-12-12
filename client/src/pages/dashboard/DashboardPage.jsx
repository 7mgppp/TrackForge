import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  CircleDot,
  Clock,
  FolderKanban,
  Plus,
} from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Skeleton,
} from '../../components/ui';
import { IssueKeyBadge } from '../../components/domain/IssueKeyBadge';
import { IssuePriorityBadge } from '../../components/domain/IssuePriorityBadge';
import { IssueStatusBadge } from '../../components/domain/IssueStatusBadge';
import { ProjectStatusBadge } from '../../components/domain/ProjectStatusBadge';
import { useWorkspace } from '../../context/WorkspaceContext';
import { ISSUE_STATUSES } from '../../utils/constants';
import { formatProgress, formatShortDate } from '../../utils/formatters';

export function DashboardPage() {
  const {
    currentUser,
    projects,
    issues,
    activity,
    dashboardStats,
    memberMap,
    isLoading,
    openCreateIssue,
    openCreateProject,
  } = useWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();

  const totalIssues = dashboardStats?.totals?.issues ?? issues.length;
  const openIssuesCount =
    dashboardStats?.totals?.openIssues ?? issues.filter((i) => i.status !== 'done').length;
  const inProgressCount =
    dashboardStats?.totals?.inProgressIssues ??
    issues.filter((i) => i.status === 'in_progress').length;
  const completedCount =
    dashboardStats?.totals?.doneIssues ?? issues.filter((i) => i.status === 'done').length;
  const activeProjectsCount =
    dashboardStats?.totals?.activeProjects ??
    projects.filter((p) => p.status === 'active').length;

  const myAssignedIssues = issues
    .filter((i) => i.assigneeId === currentUser?.id && i.status !== 'done')
    .slice(0, 5);

  const openIssueDrawer = (issueKey) => {
    const next = new URLSearchParams(searchParams);
    next.set('issue', issueKey);
    setSearchParams(next);
  };

  const kpis = [
    {
      label: 'Open Issues',
      value: openIssuesCount,
      meta: `${totalIssues} total tracked`,
      icon: CircleDot,
      iconClass: 'text-primary bg-primary-50',
    },
    {
      label: 'In Progress',
      value: inProgressCount,
      meta: 'Active engineering work',
      icon: Clock,
      iconClass: 'text-indigo-600 bg-indigo-50',
    },
    {
      label: 'Completed',
      value: completedCount,
      meta: `${formatProgress(completedCount, totalIssues)}% completion rate`,
      icon: CheckCircle2,
      iconClass: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: 'Active Projects',
      value: activeProjectsCount,
      meta: `${projects.length} projects in workspace`,
      icon: FolderKanban,
      iconClass: 'text-amber-600 bg-amber-50',
    },
  ];

  const firstName = currentUser?.name?.split(' ')[0] || 'there';
  const currentHour = new Date().getHours();
  const greeting =
    currentHour < 12 ? 'Good morning' : currentHour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting}, ${firstName}`}
        subtitle="Here is a snapshot of active projects, assigned issues, and workspace velocity."
        actions={
          <>
            <Button variant="secondary" size="sm" leftIcon={Plus} onClick={openCreateProject}>
              New Project
            </Button>
            <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => openCreateIssue()}>
              New Issue
            </Button>
          </>
        }
      />

      {/* KPI Metrics Grid */}
      <section aria-label="Workspace metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {isLoading && projects.length === 0 && issues.length === 0
          ? Array.from({ length: 4 }).map((_, idx) => (
              <Card key={idx}>
                <CardBody className="p-4 space-y-2.5">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-7 w-12" />
                  <Skeleton className="h-3 w-32" />
                </CardBody>
              </Card>
            ))
          : kpis.map((stat) => {
              const Icon = stat.icon;
              return (
                <Card key={stat.label}>
                  <CardBody className="p-4 flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-ink-muted">{stat.label}</p>
                      <p className="text-2xl font-semibold tracking-tight text-ink tabular-nums">
                        {stat.value}
                      </p>
                      <p className="text-xs text-ink-muted">{stat.meta}</p>
                    </div>
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-lg shrink-0 ${stat.iconClass}`}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  </CardBody>
                </Card>
              );
            })}
      </section>

      {/* Main 2-Column Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column */}
        <div className="lg:col-span-8 space-y-5">
          {/* My Assigned Issues */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <h2 className="text-[14.5px] font-semibold text-ink">My Assigned Issues</h2>
                <Badge variant="neutral" pill className="tabular-nums">
                  {dashboardStats?.myAssignedCount ?? myAssignedIssues.length}
                </Badge>
              </div>
              {currentUser?.id ? (
                <Link
                  to={`/issues?assignee=${currentUser.id}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary-hover transition-colors"
                >
                  View all
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : null}
            </CardHeader>

            <div className="divide-y divide-border-subtle">
              {myAssignedIssues.length === 0 ? (
                <p className="px-5 py-8 text-center text-xs text-ink-muted">
                  No open issues assigned to you right now.
                </p>
              ) : (
                myAssignedIssues.map((issue) => (
                  <button
                    key={issue.id}
                    type="button"
                    onClick={() => openIssueDrawer(issue.key)}
                    className="w-full flex items-center justify-between gap-3 px-5 py-3 text-left hover:bg-surface-subtle/60 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <IssueKeyBadge issueKey={issue.key} className="w-16 shrink-0" />
                      <span className="text-[13.5px] font-medium text-ink truncate">
                        {issue.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <IssuePriorityBadge priority={issue.priority} className="hidden sm:inline-flex" />
                      <IssueStatusBadge status={issue.status} />
                      <span className="hidden md:inline text-xs text-ink-muted tabular-nums w-12 text-right">
                        {formatShortDate(issue.dueDate)}
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </Card>

          {/* Active Projects Progress */}
          <Card>
            <CardHeader>
              <h2 className="text-[14.5px] font-semibold text-ink">Projects Overview</h2>
              <Link
                to="/projects"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary-hover transition-colors"
              >
                All projects
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>

            <div className="divide-y divide-border-subtle">
              {projects.length === 0 ? (
                <p className="px-5 py-8 text-center text-xs text-ink-muted">
                  No projects in your workspace yet. Create one to get started.
                </p>
              ) : (
                projects.map((project) => {
                  const projIssues = issues.filter((i) => i.projectId === project.id);
                  const projTotal = projIssues.length || project.issueCounts?.total || 0;
                  const projDone =
                    projIssues.length > 0
                      ? projIssues.filter((i) => i.status === 'done').length
                      : project.issueCounts?.done || 0;
                  const pct = formatProgress(projDone, projTotal);
                  const lead = project.owner || memberMap[project.leadId];

                  return (
                    <Link
                      key={project.id}
                      to={`/projects/${project.id}`}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-surface-subtle/60 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: project.color }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[13.5px] font-medium text-ink truncate">
                              {project.name}
                            </span>
                            <span className="font-mono text-[11px] text-ink-muted">
                              {project.key}
                            </span>
                          </div>
                          <p className="text-xs text-ink-muted truncate max-w-md">
                            {project.description || 'No description'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <div className="w-28 space-y-1">
                          <div className="flex justify-between text-[11px] text-ink-muted tabular-nums">
                            <span>
                              {projDone}/{projTotal} done
                            </span>
                            <span>{pct}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-surface-subtle overflow-hidden">
                            <div
                              className="h-full rounded-full bg-primary transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                        <ProjectStatusBadge status={project.status} />
                        {lead ? (
                          <Avatar
                            name={lead.name}
                            colorClass={lead.avatarColor}
                            size="xs"
                            className="hidden sm:inline-flex"
                          />
                        ) : null}
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </Card>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-4 space-y-5">
          {/* Status Distribution */}
          <Card>
            <CardHeader>
              <h2 className="text-[14.5px] font-semibold text-ink">Issues by Status</h2>
              <Link
                to="/board"
                className="text-xs font-medium text-primary hover:text-primary-hover transition-colors"
              >
                Open board
              </Link>
            </CardHeader>
            <CardBody className="space-y-3.5">
              {ISSUE_STATUSES.map((status) => {
                const count =
                  dashboardStats?.byStatus?.[status.value] ??
                  issues.filter((i) => i.status === status.value).length;
                const pct = formatProgress(count, totalIssues);
                return (
                  <div key={status.value} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 text-ink-secondary font-medium">
                        <span className={`h-2 w-2 rounded-full ${status.dotClass}`} />
                        {status.label}
                      </span>
                      <span className="text-ink-muted tabular-nums">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-surface-subtle overflow-hidden">
                      <div
                        className={`h-full rounded-full ${status.dotClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </CardBody>
          </Card>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <h2 className="text-[14.5px] font-semibold text-ink">Recent Activity</h2>
            </CardHeader>
            <CardBody className="divide-y divide-border-subtle py-1">
              {activity.length === 0 ? (
                <p className="py-6 text-center text-xs text-ink-muted">
                  No recent workspace activity yet.
                </p>
              ) : (
                activity.slice(0, 6).map((entry) => {
                  const actor = entry.actor || memberMap[entry.actorId];
                  return (
                    <div key={entry.id} className="flex items-start gap-3 py-3">
                      {actor ? (
                        <Avatar name={actor.name} colorClass={actor.avatarColor} size="sm" />
                      ) : null}
                      <div className="min-w-0 flex-1 text-xs leading-5">
                        <p className="text-ink-secondary">
                          <span className="font-medium text-ink">
                            {actor?.name || 'Team member'}
                          </span>{' '}
                          {entry.action}{' '}
                          {entry.targetKey ? (
                            <span className="font-mono font-medium text-ink">
                              {entry.targetKey}
                            </span>
                          ) : null}{' '}
                          {entry.detail}
                        </p>
                        <p className="text-[11px] text-ink-muted mt-0.5">{entry.timeAgo}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
