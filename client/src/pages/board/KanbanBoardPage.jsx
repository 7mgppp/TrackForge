import { Plus } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button } from '../../components/ui';
import { KanbanBoardView } from '../../components/domain/KanbanBoardView';
import { useWorkspace } from '../../context/WorkspaceContext';

export function KanbanBoardPage() {
  const { openCreateIssue } = useWorkspace();

  return (
    <div className="space-y-2">
      <PageHeader
        title="Kanban Board"
        subtitle="Visualize workflow stages and transition issues from backlog to completion."
        actions={
          <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => openCreateIssue()}>
            New Issue
          </Button>
        }
      />

      <KanbanBoardView />
    </div>
  );
}
