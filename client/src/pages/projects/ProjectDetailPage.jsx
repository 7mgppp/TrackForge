import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CircleDot,
  FolderKanban,
  Kanban,
  LayoutList,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  Skeleton,
  Tabs,
} from '../../components/ui';
import { ProjectStatusBadge } from '../../components/domain/ProjectStatusBadge';
import { IssueKeyBadge } from '../../components/domain/IssueKeyBadge';
import { IssuePriorityBadge } from '../../components/domain/IssuePriorityBadge';
import { IssueStatusBadge } from '../../components/domain/IssueStatusBadge';
import { IssueTableView } from '../../components/domain/IssueTableView';
import { KanbanBoardView } from '../../components/domain/KanbanBoardView';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { formatProgress, formatShortDate } from '../../utils/formatters';

export function ProjectDetailPage() {
  const { projectId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    currentUser,
    projectMap,
    issues,
    memberMap,
    isLoading,
    openCreateIssue,
    deleteProject,
  } = useWorkspace();
  const { addToast } = useToast();
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const project = projectMap[projectId] || projectMap[projectId?.toUpperCase()];

  if (!project && isLoading) {
    return (
      <div className="space-y-5">
        <div className="flex items-center gap-3.5">
          <Skeleton className="h-10 w-10 rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-3.5 w-80" />
          </div>
        </div>
        <Card>
          <CardBody className="space-y-3">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-2 w-full rounded-full" />
          </CardBody>
        </Card>
      </div>
    );
  }

  if (!project) {
    return (
      <Card>
        <EmptyState
          icon={FolderKanban}
          title="Project not found"
          description="The project you requested does not exist or may have been removed."
          action={
            <Link to="/projects">
              <Button variant="secondary" size="sm" leftIcon={ArrowLeft}>
                Back to Projects
              </Button>
            </Link>
          }
        />
      </Card>
    );
  }

  const projectIssues = issues.filter((issue) => issue.projectId === project.id);
  const completedCount = projectIssues.filter((i) => i.status === 'done').length;
  const pct = formatProgress(completedCount, projectIssues.length);
  const lead = project.owner || memberMap[project.leadId];
  const projectMembers =
    project.members?.length > 0
      ? project.members
      : (project.memberIds || []).map((id) => memberMap[id]).filter(Boolean);

  const canDeleteProject =
    Boolean(currentUser) &&
    (currentUser.role === 'ADMIN' || project.leadId === currentUser.id);

  const activeTab = location.pathname.endsWith('/issues')
    ? 'issues'
    : location.pathname.endsWith('/board')
      ? 'board'
      : 'overview';

  const handleTabChange = (nextTab) => {
    if (nextTab === 'overview') {
      navigate(`/projects/${project.id}`);
    } else {
      navigate(`/projects/${project.id}/${nextTab}`);
    }
  };

  const openIssueDrawer = (issueKey) => {
    const next = new URLSearchParams(searchParams);
    next.set('issue', issueKey);
    setSearchParams(next);
  };

  const handleDeleteProject = async () => {
    setIsDeleting(true);
    try {
      await deleteProject(project.id);
      addToast({
        variant: 'info',
        title: `Deleted project ${project.key}`,
      });
      navigate('/projects', { replace: true });
    } catch (error) {
      addToast({
        variant: 'error',
        title: 'Could not delete project',
        description: extractErrorMessage(error),
      });
    } finally {
      setIsDeleting(false);
      setIsConfirmDeleteOpen(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Project Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3.5 min-w-0">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-xl text-white font-mono text-xs font-semibold shrink-0 shadow-[var(--shadow-card)]"
            style={{ backgroundColor: project.color }}
          >
            {project.key}
          </span>
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl font-semibold tracking-[-0.02em] text-ink">
                {project.name}
              </h1>
              <ProjectStatusBadge status={project.status} />
            </div>
            <p className="text-[13.5px] text-ink-secondary max-w-2xl">
              {project.description || 'No project description provided yet.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {canDeleteProject ? (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={Trash2}
              onClick={() => setIsConfirmDeleteOpen(true)}
              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            >
              Delete
            </Button>
          ) : null}
          <Button
            variant="primary"
            size="sm"
            leftIcon={Plus}
            onClick={() => openCreateIssue({ projectId: project.id })}
          >
            New Issue
          </Button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={isConfirmDeleteOpen}
        onClose={() => setIsConfirmDeleteOpen(false)}
        onConfirm={handleDeleteProject}
        isLoading={isDeleting}
        title={`Delete ${project.name}?`}
        description={`This will permanently delete project ${project.key} along with all ${projectIssues.length} associated issues, comments, and activity entries. This action cannot be undone.`}
        confirmLabel="Delete Project"
      />

      {/* Sub-navigation Tabs */}
      <Tabs
        value={activeTab}
        onChange={handleTabChange}
        items={[
          { value: 'overview', label: 'Overview', icon: LayoutList },
          { value: 'issues', label: 'Issues', icon: CircleDot, count: projectIssues.length },
          { value: 'board', label: 'Board', icon: Kanban },
        ]}
      />

      {/* Tab Content */}
      {activeTab === 'overview' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Delivery Progress + Recent Project Issues */}
          <div className="lg:col-span-8 space-y-5">
            <Card>
              <CardHeader>
                <h2 className="text-[14.5px] font-semibold text-ink">Delivery Progress</h2>
                <span className="text-xs font-medium text-ink-muted tabular-nums">
                  {completedCount} of {projectIssues.length} completed ({pct}%)
                </span>
              </CardHeader>
              <CardBody className="space-y-4">
                <div className="h-2 rounded-full bg-surface-subtle overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="grid grid-cols-3 gap-3 pt-1">
                  <div className="rounded-lg border border-border-subtle bg-canvas/60 px-3.5 py-2.5">
                    <p className="text-[11px] font-medium text-ink-muted">Total Issues</p>
                    <p className="text-lg font-semibold text-ink tabular-nums mt-0.5">
                      {projectIssues.length}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border-subtle bg-canvas/60 px-3.5 py-2.5">
                    <p className="text-[11px] font-medium text-ink-muted">In Progress</p>
                    <p className="text-lg font-semibold text-primary tabular-nums mt-0.5">
                      {projectIssues.filter((i) => i.status === 'in_progress').length}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border-subtle bg-canvas/60 px-3.5 py-2.5">
                    <p className="text-[11px] font-medium text-ink-muted">Completed</p>
                    <p className="text-lg font-semibold text-emerald-700 tabular-nums mt-0.5">
                      {completedCount}
                    </p>
                  </div>
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <h2 className="text-[14.5px] font-semibold text-ink">Recent Issues</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleTabChange('issues')}
                  className="text-primary hover:text-primary-hover"
                >
                  View all
                </Button>
              </CardHeader>
              <div className="divide-y divide-border-subtle">
                {projectIssues.length === 0 ? (
                  <p className="px-5 py-8 text-center text-xs text-ink-muted">
                    No issues created for this project yet.
                  </p>
                ) : (
                  projectIssues.slice(0, 5).map((issue) => (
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
                      </div>
                    </button>
                  ))
                )}
              </div>
            </Card>
          </div>

          {/* Right: Metadata Rail */}
          <div className="lg:col-span-4 space-y-5">
            <Card>
              <CardHeader>
                <h2 className="text-[14.5px] font-semibold text-ink">Project Properties</h2>
              </CardHeader>
              <CardBody className="space-y-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">Key</span>
                  <Badge variant="neutral" className="font-mono">
                    {project.key}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">Status</span>
                  <ProjectStatusBadge status={project.status} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">Owner</span>
                  {lead ? (
                    <span className="inline-flex items-center gap-2 font-medium text-ink">
                      <Avatar name={lead.name} colorClass={lead.avatarColor} size="xs" />
                      {lead.name}
                    </span>
                  ) : (
                    '—'
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-ink-muted">
                    <Calendar className="h-3.5 w-3.5" />
                    Created
                  </span>
                  <span className="font-medium text-ink tabular-nums">
                    {formatShortDate(project.createdAt)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-ink-muted">
                    <Calendar className="h-3.5 w-3.5" />
                    Updated
                  </span>
                  <span className="font-medium text-ink tabular-nums">
                    {formatShortDate(project.updatedAt)}
                  </span>
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <span className="inline-flex items-center gap-2 text-[14.5px] font-semibold text-ink">
                  <Users className="h-4 w-4 text-ink-muted" strokeWidth={1.75} />
                  Team Members
                </span>
                <Badge variant="neutral" pill className="tabular-nums">
                  {projectMembers.length}
                </Badge>
              </CardHeader>
              <CardBody className="space-y-3">
                {projectMembers.map((member) => (
                  <div key={member.id} className="flex items-center gap-2.5">
                    <Avatar name={member.name} colorClass={member.avatarColor} size="md" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-ink truncate">{member.name}</p>
                      <p className="text-[11px] text-ink-muted truncate">
                        {member.email || member.role}
                      </p>
                    </div>
                  </div>
                ))}
              </CardBody>
            </Card>
          </div>
        </div>
      ) : activeTab === 'issues' ? (
        <IssueTableView scopedProjectId={project.id} />
      ) : (
        <KanbanBoardView scopedProjectId={project.id} />
      )}
    </div>
  );
}
