import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  FolderKanban,
  MessageSquare,
  Pencil,
  Send,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  Drawer,
  Input,
  Select,
  Textarea,
} from '../ui';
import { IssueKeyBadge } from './IssueKeyBadge';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useToast } from '../../context/ToastContext';
import * as commentService from '../../services/commentService';
import { extractErrorMessage } from '../../services/api';
import { ISSUE_PRIORITIES, ISSUE_STATUSES } from '../../utils/constants';

function parseLabelsInput(raw) {
  return [
    ...new Set(
      raw
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 10)
    ),
  ];
}

export function IssueDetailDrawer({ issueId, onClose }) {
  const {
    currentUser,
    issues,
    projectMap,
    memberMap,
    updateIssue,
    deleteIssue,
    refreshDashboard,
  } = useWorkspace();
  const { addToast } = useToast();

  const issue = issues.find((item) => item.id === issueId || item.key === issueId);
  const project = issue ? projectMap[issue.projectId] || issue.project : null;
  const assignee = issue ? issue.assignee || memberMap[issue.assigneeId] : null;
  const projectMembers = project?.members || [];

  const [isEditingDetails, setIsEditingDetails] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editLabels, setEditLabels] = useState('');
  const [isSavingDetails, setIsSavingDetails] = useState(false);

  const [comments, setComments] = useState([]);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);

  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const canDelete =
    Boolean(issue && currentUser) &&
    (currentUser.role === 'ADMIN' ||
      issue.reporterId === currentUser.id ||
      project?.leadId === currentUser.id);

  useEffect(() => {
    let active = true;

    async function loadComments() {
      if (!issue?.key) {
        setComments([]);
        return;
      }
      setIsLoadingComments(true);
      try {
        const res = await commentService.listComments(issue.key);
        if (active) setComments(res.comments);
      } catch {
        if (active) setComments([]);
      } finally {
        if (active) setIsLoadingComments(false);
      }
    }

    setIsEditingDetails(false);
    setEditTitle(issue?.title || '');
    setEditDescription(issue?.description || '');
    setEditLabels((issue?.labels || []).join(', '));
    setCommentText('');
    setIsConfirmDeleteOpen(false);
    loadComments();

    return () => {
      active = false;
    };
  }, [issue?.key]);

  const handleFieldUpdate = async (field, value, label) => {
    if (!issue) return;
    try {
      await updateIssue(issue.id, { [field]: value });
      addToast({
        variant: 'info',
        title: `Updated ${issue.key}`,
        description: `${label} saved.`,
        duration: 2200,
      });
    } catch (error) {
      addToast({
        variant: 'error',
        title: `Failed to update ${issue.key}`,
        description: extractErrorMessage(error),
      });
    }
  };

  const handleSaveDetails = async (event) => {
    event.preventDefault();
    if (!issue) return;
    if (editTitle.trim().length < 3) {
      addToast({
        variant: 'error',
        title: 'Title too short',
        description: 'Issue title must be at least 3 characters.',
      });
      return;
    }

    setIsSavingDetails(true);
    try {
      await updateIssue(issue.id, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        labels: parseLabelsInput(editLabels),
      });
      setIsEditingDetails(false);
      addToast({
        variant: 'success',
        title: `Saved ${issue.key}`,
      });
    } catch (error) {
      addToast({
        variant: 'error',
        title: `Failed to save ${issue.key}`,
        description: extractErrorMessage(error),
      });
    } finally {
      setIsSavingDetails(false);
    }
  };

  const handleAddComment = async (event) => {
    event.preventDefault();
    const content = commentText.trim();
    if (!issue || !content) return;

    setIsPostingComment(true);
    try {
      const created = await commentService.createComment(issue.key, content);
      setComments((prev) => [...prev, created]);
      setCommentText('');
      refreshDashboard();
    } catch (error) {
      addToast({
        variant: 'error',
        title: 'Could not post comment',
        description: extractErrorMessage(error),
      });
    } finally {
      setIsPostingComment(false);
    }
  };

  const handleDeleteIssue = async () => {
    if (!issue) return;
    setIsDeleting(true);
    try {
      await deleteIssue(issue.id);
      addToast({
        variant: 'info',
        title: `Deleted ${issue.key}`,
      });
      setIsConfirmDeleteOpen(false);
      onClose?.();
    } catch (error) {
      addToast({
        variant: 'error',
        title: 'Could not delete issue',
        description: extractErrorMessage(error),
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const dueDateValue = issue?.dueDate ? String(issue.dueDate).slice(0, 10) : '';

  return (
    <>
      <Drawer
        isOpen={Boolean(issue)}
        onClose={onClose}
        title={issue ? issue.title : 'Issue Details'}
        headerLeading={issue ? <IssueKeyBadge issueKey={issue.key} /> : null}
        footer={
          canDelete ? (
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] text-ink-muted">
                Reporter / owner controls
              </span>
              <Button
                variant="ghost"
                size="sm"
                leftIcon={Trash2}
                onClick={() => setIsConfirmDeleteOpen(true)}
                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              >
                Delete Issue
              </Button>
            </div>
          ) : undefined
        }
      >
        {issue ? (
          <div className="divide-y divide-border-subtle">
            {/* Primary Title, Description & Labels (View or Edit Mode) */}
            <div className="p-5 space-y-3">
              {isEditingDetails ? (
                <form onSubmit={handleSaveDetails} className="space-y-3">
                  <div className="space-y-1">
                    <label htmlFor="drawer-edit-title" className="block text-xs font-medium text-ink-secondary">
                      Title
                    </label>
                    <Input
                      id="drawer-edit-title"
                      size="sm"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="drawer-edit-desc" className="block text-xs font-medium text-ink-secondary">
                      Description
                    </label>
                    <Textarea
                      id="drawer-edit-desc"
                      rows={3}
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="drawer-edit-labels" className="block text-xs font-medium text-ink-secondary">
                      Labels (comma-separated)
                    </label>
                    <Input
                      id="drawer-edit-labels"
                      size="sm"
                      placeholder="e.g., Backend, Auth, Urgent"
                      value={editLabels}
                      onChange={(e) => setEditLabels(e.target.value)}
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={X}
                      onClick={() => {
                        setEditTitle(issue.title);
                        setEditDescription(issue.description || '');
                        setEditLabels((issue.labels || []).join(', '));
                        setIsEditingDetails(false);
                      }}
                      disabled={isSavingDetails}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      leftIcon={Check}
                      isLoading={isSavingDetails}
                    >
                      Save
                    </Button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-semibold text-ink leading-snug">
                      {issue.title}
                    </h2>
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={Pencil}
                      onClick={() => {
                        setEditTitle(issue.title);
                        setEditDescription(issue.description || '');
                        setEditLabels((issue.labels || []).join(', '));
                        setIsEditingDetails(true);
                      }}
                      className="shrink-0 text-ink-muted hover:text-ink"
                    >
                      Edit
                    </Button>
                  </div>
                  <p className="text-[13.5px] leading-6 text-ink-secondary whitespace-pre-wrap">
                    {issue.description || 'No detailed description added to this issue yet.'}
                  </p>
                </>
              )}
            </div>

            {/* Inline Metadata Controls */}
            <div className="p-5 space-y-4">
              <h3 className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Properties
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="drawer-status" className="block text-xs font-medium text-ink-secondary">
                    Status
                  </label>
                  <Select
                    id="drawer-status"
                    size="sm"
                    value={issue.status}
                    onChange={(e) => handleFieldUpdate('status', e.target.value, 'Status')}
                  >
                    {ISSUE_STATUSES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="drawer-priority" className="block text-xs font-medium text-ink-secondary">
                    Priority
                  </label>
                  <Select
                    id="drawer-priority"
                    size="sm"
                    value={issue.priority}
                    onChange={(e) => handleFieldUpdate('priority', e.target.value, 'Priority')}
                  >
                    {ISSUE_PRIORITIES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="drawer-assignee" className="block text-xs font-medium text-ink-secondary">
                    Assignee
                  </label>
                  <Select
                    id="drawer-assignee"
                    size="sm"
                    value={issue.assigneeId || ''}
                    onChange={(e) => handleFieldUpdate('assigneeId', e.target.value, 'Assignee')}
                  >
                    <option value="">Unassigned</option>
                    {projectMembers.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="drawer-due-date" className="block text-xs font-medium text-ink-secondary">
                    Due date
                  </label>
                  <Input
                    id="drawer-due-date"
                    size="sm"
                    type="date"
                    value={dueDateValue}
                    onChange={(e) => handleFieldUpdate('dueDate', e.target.value, 'Due date')}
                  />
                </div>
              </div>
            </div>

            {/* Context Links & Labels */}
            <div className="p-5 space-y-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-ink-muted">
                  <FolderKanban className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Project
                </span>
                {project ? (
                  <Link
                    to={`/projects/${project.id}`}
                    onClick={onClose}
                    className="inline-flex items-center gap-2 font-medium text-ink hover:text-primary transition-colors"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: project.color }}
                    />
                    {project.name}
                  </Link>
                ) : (
                  <span className="text-ink-muted">—</span>
                )}
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-ink-muted">
                  <Tag className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Labels
                </span>
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  {(issue.labels || []).length === 0 ? (
                    <span className="text-ink-muted">None</span>
                  ) : (
                    issue.labels.map((label) => (
                      <Badge key={label} variant="neutral">
                        {label}
                      </Badge>
                    ))
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-ink-muted">Current assignee</span>
                {assignee ? (
                  <div className="inline-flex items-center gap-2">
                    <Avatar name={assignee.name} colorClass={assignee.avatarColor} size="xs" />
                    <span className="font-medium text-ink">{assignee.name}</span>
                  </div>
                ) : (
                  <span className="text-ink-muted">Unassigned</span>
                )}
              </div>
            </div>

            {/* Comments Thread */}
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ink-muted">
                  <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Comments
                </h3>
                <Badge variant="neutral" pill className="tabular-nums">
                  {comments.length}
                </Badge>
              </div>

              {isLoadingComments ? (
                <p className="text-xs text-ink-muted">Loading comments...</p>
              ) : comments.length === 0 ? (
                <p className="text-xs text-ink-muted">No comments yet. Start the discussion below.</p>
              ) : (
                <div className="space-y-3">
                  {comments.map((comment) => (
                    <div
                      key={comment.id}
                      className="rounded-lg border border-border-subtle bg-canvas/60 p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-2 min-w-0">
                          <Avatar
                            name={comment.author?.name || 'User'}
                            colorClass={comment.author?.avatarColor}
                            size="xs"
                          />
                          <span className="text-xs font-medium text-ink truncate">
                            {comment.author?.name || 'Unknown'}
                          </span>
                        </div>
                        <span className="text-[11px] text-ink-muted shrink-0">
                          {comment.timeAgo}
                        </span>
                      </div>
                      <p className="text-xs leading-5 text-ink-secondary whitespace-pre-wrap">
                        {comment.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleAddComment} className="space-y-2.5">
                <Textarea
                  rows={2}
                  placeholder="Write a comment..."
                  aria-label="Add a comment"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                />
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    leftIcon={Send}
                    isLoading={isPostingComment}
                    disabled={!commentText.trim()}
                  >
                    Comment
                  </Button>
                </div>
              </form>
            </div>
          </div>
        ) : null}
      </Drawer>

      {issue ? (
        <ConfirmDialog
          isOpen={isConfirmDeleteOpen}
          onClose={() => setIsConfirmDeleteOpen(false)}
          onConfirm={handleDeleteIssue}
          isLoading={isDeleting}
          title={`Delete ${issue.key}?`}
          description={`This will permanently delete "${issue.title}" and all of its comments. This action cannot be undone.`}
          confirmLabel="Delete Issue"
        />
      ) : null}
    </>
  );
}
