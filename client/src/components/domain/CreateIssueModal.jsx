import { useEffect, useMemo, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { FormField } from '../ui/FormField';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Textarea } from '../ui/Textarea';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useToast } from '../../context/ToastContext';
import { ISSUE_PRIORITIES, ISSUE_STATUSES } from '../../utils/constants';
import { extractErrorMessage } from '../../services/api';

export function CreateIssueModal() {
  const {
    projects,
    projectMap,
    currentUser,
    createIssue,
    createIssueModalState,
    closeCreateIssue,
  } = useWorkspace();
  const { addToast } = useToast();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState('');
  const [status, setStatus] = useState('todo');
  const [priority, setPriority] = useState('medium');
  const [assigneeId, setAssigneeId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [labelsInput, setLabelsInput] = useState('');
  const [titleError, setTitleError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedProject = projectMap[projectId] || null;
  const projectMembers = useMemo(
    () => selectedProject?.members || [],
    [selectedProject]
  );

  useEffect(() => {
    if (createIssueModalState.isOpen) {
      const initialProject =
        projectMap[createIssueModalState.defaultProjectId] || projects[0] || null;
      const initialProjectId = initialProject?.id || '';
      const initialIsMember = (initialProject?.memberIds || []).includes(currentUser?.id);

      setTitle('');
      setDescription('');
      setProjectId(initialProjectId);
      setStatus(createIssueModalState.defaultStatus || 'todo');
      setPriority('medium');
      setAssigneeId(initialIsMember ? currentUser?.id || '' : '');
      setDueDate('');
      setLabelsInput('');
      setTitleError('');
      setSubmitError('');
      setIsSubmitting(false);
    }
  }, [createIssueModalState, projects, projectMap, currentUser?.id]);

  // Keep assignee valid whenever target project changes
  const handleProjectChange = (nextProjectId) => {
    setProjectId(nextProjectId);
    const nextProject = projectMap[nextProjectId];
    if (assigneeId && !(nextProject?.memberIds || []).includes(assigneeId)) {
      setAssigneeId('');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');

    if (title.trim().length < 3) {
      setTitleError('Enter a concise issue title (at least 3 characters).');
      return;
    }
    if (!projectId) {
      setSubmitError('Create a project first before creating an issue.');
      return;
    }

    setIsSubmitting(true);
    try {
      const parsedLabels = [
        ...new Set(
          labelsInput
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean)
            .slice(0, 10)
        ),
      ];

      const created = await createIssue({
        title,
        description,
        projectId,
        status,
        priority,
        assigneeId,
        dueDate,
        labels: parsedLabels,
      });

      addToast({
        variant: 'success',
        title: `Created ${created.key}`,
        description: created.title,
      });
      closeCreateIssue();
    } catch (error) {
      setSubmitError(extractErrorMessage(error, 'Failed to create issue.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={createIssueModalState.isOpen}
      onClose={closeCreateIssue}
      title="New Issue"
      description="Track a task, bug, or engineering improvement inside your workspace."
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={closeCreateIssue} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="create-issue-form"
            variant="primary"
            isLoading={isSubmitting}
            disabled={projects.length === 0}
          >
            Create Issue
          </Button>
        </>
      }
    >
      <form id="create-issue-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {submitError ? (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
          >
            {submitError}
          </div>
        ) : null}

        {projects.length === 0 ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Create a project first so this issue can be assigned a project key.
          </div>
        ) : null}

        <FormField id="issue-title" label="Title" required error={titleError}>
          <Input
            id="issue-title"
            data-autofocus
            autoFocus
            required
            placeholder="e.g., Add keyboard shortcut for quick issue creation"
            value={title}
            hasError={Boolean(titleError)}
            onChange={(e) => {
              setTitle(e.target.value);
              if (titleError) setTitleError('');
            }}
          />
        </FormField>

        <FormField id="issue-description" label="Description">
          <Textarea
            id="issue-description"
            rows={3}
            placeholder="Add context, acceptance criteria, or technical notes..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FormField id="issue-project" label="Project" required>
            <Select
              id="issue-project"
              value={projectId}
              disabled={projects.length === 0}
              onChange={(e) => handleProjectChange(e.target.value)}
            >
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.key} — {project.name}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField id="issue-status" label="Status">
            <Select
              id="issue-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {ISSUE_STATUSES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField id="issue-priority" label="Priority">
            <Select
              id="issue-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              {ISSUE_PRIORITIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField id="issue-assignee" label="Assignee">
            <Select
              id="issue-assignee"
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
            >
              <option value="">Unassigned</option>
              {projectMembers.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FormField id="issue-due-date" label="Target due date">
            <Input
              id="issue-due-date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </FormField>

          <FormField id="issue-labels" label="Labels" hint="Comma-separated">
            <Input
              id="issue-labels"
              placeholder="e.g., Backend, Auth"
              value={labelsInput}
              onChange={(e) => setLabelsInput(e.target.value)}
            />
          </FormField>
        </div>
      </form>
    </Modal>
  );
}
