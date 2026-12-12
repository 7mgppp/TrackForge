import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import * as projectService from '../services/projectService';
import * as issueService from '../services/issueService';
import * as userService from '../services/userService';
import * as dashboardService from '../services/dashboardService';
import { extractErrorMessage } from '../services/api';

const WorkspaceContext = createContext(null);

export function WorkspaceProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [projects, setProjects] = useState([]);
  const [issues, setIssues] = useState([]);
  const [users, setUsers] = useState([]);
  const [activity, setActivity] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const [createIssueModalState, setCreateIssueModalState] = useState({
    isOpen: false,
    defaultProjectId: '',
    defaultStatus: 'todo',
  });
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);

  const resetWorkspace = useCallback(() => {
    setProjects([]);
    setIssues([]);
    setUsers([]);
    setActivity([]);
    setDashboardStats(null);
    setError('');
    setIsLoading(false);
  }, []);

  const refreshDashboard = useCallback(async () => {
    try {
      const [statsData, activityData] = await Promise.all([
        dashboardService.getStats(),
        dashboardService.getActivity({ limit: 20 }),
      ]);
      setDashboardStats(statsData);
      setActivity(activityData);
    } catch {
      // Secondary refresh errors are non-fatal
    }
  }, []);

  const refreshWorkspace = useCallback(async () => {
    if (!isAuthenticated) {
      resetWorkspace();
      return;
    }

    setIsLoading(true);
    setError('');
    try {
      const [projectsRes, issuesRes, usersList, statsData, activityList] = await Promise.all([
        projectService.listProjects({ limit: 100 }),
        issueService.listIssues({ limit: 100 }),
        userService.listUsers({ limit: 100 }),
        dashboardService.getStats(),
        dashboardService.getActivity({ limit: 20 }),
      ]);

      setProjects(projectsRes.projects);
      setIssues(issuesRes.issues);
      setUsers(usersList);
      setDashboardStats(statsData);
      setActivity(activityList);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load workspace data.'));
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, resetWorkspace]);

  useEffect(() => {
    if (isAuthenticated) {
      refreshWorkspace();
    } else {
      resetWorkspace();
    }
  }, [isAuthenticated, refreshWorkspace, resetWorkspace]);

  // Merge all known users from /api/users + populated project/issue refs
  const memberMap = useMemo(() => {
    const map = {};
    if (user?.id) map[user.id] = user;
    for (const u of users) {
      if (u?.id) map[u.id] = u;
    }
    for (const project of projects) {
      if (project.owner?.id) map[project.owner.id] = project.owner;
      for (const m of project.members || []) {
        if (m?.id) map[m.id] = m;
      }
    }
    for (const issue of issues) {
      if (issue.assignee?.id) map[issue.assignee.id] = issue.assignee;
      if (issue.reporter?.id) map[issue.reporter.id] = issue.reporter;
    }
    return map;
  }, [user, users, projects, issues]);

  const members = useMemo(() => Object.values(memberMap), [memberMap]);

  const projectMap = useMemo(() => {
    const map = {};
    for (const project of projects) {
      map[project.id] = project;
      if (project.key) {
        map[project.key] = project;
      }
    }
    return map;
  }, [projects]);

  const openCreateIssue = useCallback((options = {}) => {
    setCreateIssueModalState({
      isOpen: true,
      defaultProjectId: options.projectId || '',
      defaultStatus: options.status || 'todo',
    });
  }, []);

  const closeCreateIssue = useCallback(() => {
    setCreateIssueModalState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const openCreateProject = useCallback(() => setIsCreateProjectOpen(true), []);
  const closeCreateProject = useCallback(() => setIsCreateProjectOpen(false), []);

  const createProject = useCallback(
    async (payload) => {
      const created = await projectService.createProject(payload);
      setProjects((prev) => [created, ...prev]);
      refreshDashboard();
      return created;
    },
    [refreshDashboard]
  );

  const deleteProject = useCallback(
    async (idOrKey) => {
      const result = await projectService.deleteProject(idOrKey);
      const deletedId = result.deletedId;
      setProjects((prev) => prev.filter((p) => p.id !== deletedId && p.key !== idOrKey));
      setIssues((prev) => prev.filter((i) => i.projectId !== deletedId));
      refreshDashboard();
      return result;
    },
    [refreshDashboard]
  );

  const createIssue = useCallback(
    async (payload) => {
      const created = await issueService.createIssue(payload);
      setIssues((prev) => [created, ...prev]);
      refreshDashboard();
      return created;
    },
    [refreshDashboard]
  );

  const updateIssue = useCallback(
    async (issueIdOrKey, updates) => {
      const previousIssues = issues;
      setIssues((prev) =>
        prev.map((item) =>
          item.id === issueIdOrKey || item.key === issueIdOrKey
            ? { ...item, ...updates, updatedAt: new Date().toISOString() }
            : item
        )
      );

      try {
        const updated = await issueService.updateIssue(issueIdOrKey, updates);
        setIssues((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        refreshDashboard();
        return updated;
      } catch (err) {
        setIssues(previousIssues);
        throw err;
      }
    },
    [issues, refreshDashboard]
  );

  const deleteIssue = useCallback(
    async (issueIdOrKey) => {
      const result = await issueService.deleteIssue(issueIdOrKey);
      setIssues((prev) =>
        prev.filter((item) => item.id !== result.deletedId && item.key !== issueIdOrKey)
      );
      refreshDashboard();
      return result;
    },
    [refreshDashboard]
  );

  return (
    <WorkspaceContext.Provider
      value={{
        currentUser: user,
        members,
        memberMap,
        projects,
        projectMap,
        issues,
        activity,
        dashboardStats,
        isLoading,
        error,
        refreshWorkspace,
        refreshDashboard,
        createProject,
        deleteProject,
        createIssue,
        updateIssue,
        deleteIssue,
        createIssueModalState,
        openCreateIssue,
        closeCreateIssue,
        isCreateProjectOpen,
        openCreateProject,
        closeCreateProject,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return ctx;
}
