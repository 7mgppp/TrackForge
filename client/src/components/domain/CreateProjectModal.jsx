import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Checkbox } from '../ui/Checkbox';
import { FormField } from '../ui/FormField';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Textarea } from '../ui/Textarea';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useToast } from '../../context/ToastContext';
import { PROJECT_STATUSES } from '../../utils/constants';
import { extractErrorMessage } from '../../services/api';

export function CreateProjectModal() {
  const {
    members,
    currentUser,
    createProject,
    isCreateProjectOpen,
    closeCreateProject,
  } = useWorkspace();
  const { addToast } = useToast();

  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('active');
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [nameError, setNameError] = useState('');
  const [keyError, setKeyError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const otherMembers = members.filter((m) => m.id !== currentUser?.id);

  useEffect(() => {
    if (isCreateProjectOpen) {
      setName('');
      setKey('');
      setDescription('');
      setStatus('active');
      setSelectedMemberIds([]);
      setNameError('');
      setKeyError('');
      setSubmitError('');
      setIsSubmitting(false);
    }
  }, [isCreateProjectOpen]);

  const toggleMember = (memberId) => {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');

    const trimmedName = name.trim();
    const normalizedKey = (key.trim() || trimmedName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3)).toUpperCase();

    if (trimmedName.length < 2) {
      setNameError('Enter a project name (at least 2 characters).');
      return;
    }
    if (!/^[A-Z][A-Z0-9]{1,9}$/.test(normalizedKey)) {
      setKeyError('Key must be 2–10 letters/digits starting with a letter.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createProject({
        name: trimmedName,
        key: normalizedKey,
        description,
        status,
        members: selectedMemberIds,
      });

      addToast({
        variant: 'success',
        title: `Project created (${created.key})`,
        description: created.name,
      });
      closeCreateProject();
    } catch (error) {
      setSubmitError(extractErrorMessage(error, 'Failed to create project.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isCreateProjectOpen}
      onClose={closeCreateProject}
      title="New Project"
      description="Organize related issues, milestones, and board workflows under a single project."
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={closeCreateProject} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="create-project-form"
            variant="primary"
            isLoading={isSubmitting}
          >
            Create Project
          </Button>
        </>
      }
    >
      <form id="create-project-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {submitError ? (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
          >
            {submitError}
          </div>
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <FormField
            id="project-name"
            label="Project name"
            required
            error={nameError}
            className="sm:col-span-2"
          >
            <Input
              id="project-name"
              data-autofocus
              autoFocus
              required
              placeholder="e.g., Mobile Sync Engine"
              value={name}
              hasError={Boolean(nameError)}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError) setNameError('');
              }}
            />
          </FormField>

          <FormField id="project-key" label="Key" hint="2–10 chars" error={keyError}>
            <Input
              id="project-key"
              maxLength={10}
              placeholder="SYNC"
              value={key}
              hasError={Boolean(keyError)}
              onChange={(e) => {
                setKey(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                if (keyError) setKeyError('');
              }}
              className="font-mono uppercase"
            />
          </FormField>
        </div>

        <FormField id="project-description" label="Summary">
          <Textarea
            id="project-description"
            rows={3}
            placeholder="Describe goals, scope, and delivery milestones..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </FormField>

        <FormField id="project-status" label="Status">
          <Select
            id="project-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {PROJECT_STATUSES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
        </FormField>

        {otherMembers.length > 0 ? (
          <div className="space-y-1.5">
            <span className="block text-[13px] font-medium text-ink">
              Additional members
            </span>
            <div className="max-h-32 overflow-y-auto thin-scrollbar rounded-lg border border-border divide-y divide-border-subtle">
              {otherMembers.map((member) => (
                <label
                  key={member.id}
                  className="flex items-center justify-between gap-2.5 px-3 py-2 text-xs hover:bg-surface-subtle/60 cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Checkbox
                      checked={selectedMemberIds.includes(member.id)}
                      onChange={() => toggleMember(member.id)}
                    />
                    <span className="font-medium text-ink truncate">{member.name}</span>
                  </span>
                  <span className="text-ink-muted truncate">{member.email}</span>
                </label>
              ))}
            </div>
          </div>
        ) : null}
      </form>
    </Modal>
  );
}
