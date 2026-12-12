import { AuthProvider } from './context/AuthContext';
import { SidebarProvider } from './context/SidebarContext';
import { ToastProvider } from './context/ToastContext';
import { WorkspaceProvider } from './context/WorkspaceContext';
import { AppRouter } from './routes/AppRouter';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <SidebarProvider>
          <WorkspaceProvider>
            <AppRouter />
          </WorkspaceProvider>
        </SidebarProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
