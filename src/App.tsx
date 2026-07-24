import { useState } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { AppShell, type PageId } from '@/components/layout/AppShell';
import { DashboardPage } from '@/components/pages/DashboardPage';
import { ChatPage } from '@/components/pages/ChatPage';
import { TasksPage } from '@/components/pages/TasksPage';
import { WorkflowsPage } from '@/components/pages/WorkflowsPage';
import { AnalyticsPage } from '@/components/pages/AnalyticsPage';
import { ProfilePage } from '@/components/pages/ProfilePage';
import { SettingsPage } from '@/components/pages/SettingsPage';
import { Sparkles } from 'lucide-react';

function AppContent() {
  const { session, loading } = useAuth();
  const [page, setPage] = useState<PageId>('dashboard');

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 shadow-lg">
            <Sparkles className="h-8 w-8 animate-pulse text-white" />
          </div>
          <p className="text-sm text-gray-400">Loading FlowPilot AI...</p>
        </div>
      </div>
    );
  }

  if (!session) return <AuthScreen />;

  return (
    <AppShell currentPage={page} onNavigate={setPage}>
      {page === 'dashboard' && <DashboardPage />}
      {page === 'chat' && <ChatPage />}
      {page === 'tasks' && <TasksPage />}
      {page === 'workflows' && <WorkflowsPage />}
      {page === 'analytics' && <AnalyticsPage />}
      {page === 'profile' && <ProfilePage />}
      {page === 'settings' && <SettingsPage />}
    </AppShell>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
