import { Plus } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Badge, Button } from '../../components/ui';
import { IssueTableView } from '../../components/domain/IssueTableView';
import { useWorkspace } from '../../context/WorkspaceContext';

export function IssuesPage() {
  const { issues, openCreateIssue } = useWorkspace();

  return (
    <div className="space-y-2">
      <PageHeader
        title="Issues"
        subtitle="Track, filter, and triage engineering tasks across all projects."
        badge={
          <Badge variant="neutral" pill className="tabular-nums">
            {issues.length}
          </Badge>
        }
        actions={
          <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => openCreateIssue()}>
            New Issue
          </Button>
        }
      />

      <IssueTableView />
    </div>
  );
}
