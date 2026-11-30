import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { Skeleton } from './components/ui';
import { getDataAdapter } from './data/adapterFactory';
import { seedDatabaseIfEmpty } from './data/seedData';
import { AuthProvider } from './hooks/useAuth';
import { TimeProvider } from './hooks/useTime';
import { ToastProvider } from './hooks/useToast';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const SetupPage = lazy(() => import('./pages/SetupPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const MealsPage = lazy(() => import('./pages/MealsPage'));
const BazaarExpensesPage = lazy(() => import('./pages/BazaarExpensesPage'));
const FundsMembersPage = lazy(() => import('./pages/FundsMembersPage'));
const SummarySheetPage = lazy(() => import('./pages/SummarySheetPage'));
const ArchivePage = lazy(() => import('./pages/ArchivePage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

function PageFallback() {
  return (
    <div className="space-y-4 p-4">
      <Skeleton className="h-28" />
      <Skeleton className="h-48" />
    </div>
  );
}

export default function App() {
  useEffect(() => {
    // Only seed demo data in LocalAdapter mode — never in Firebase mode
    const adapter = getDataAdapter();
    if (adapter.mode === 'local') {
      void seedDatabaseIfEmpty(adapter);
    }
  }, []);

  return (
    <BrowserRouter>
      <TimeProvider>
        <ToastProvider>
          <AuthProvider>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                {/* Public routes */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/setup" element={<SetupPage />} />

                {/* Protected app shell */}
                <Route
                  element={
                    <ProtectedRoute>
                      <AppShell />
                    </ProtectedRoute>
                  }
                >
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/meals" element={<MealsPage />} />
                  <Route path="/bazaar" element={<BazaarExpensesPage />} />
                  <Route path="/summary" element={<SummarySheetPage />} />
                  <Route path="/archive" element={<ArchivePage />} />

                  {/* Admin-only routes */}
                  <Route
                    path="/funds"
                    element={
                      <ProtectedRoute requiredRole="admin">
                        <FundsMembersPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/settings"
                    element={
                      <ProtectedRoute requiredRole="admin">
                        <SettingsPage />
                      </ProtectedRoute>
                    }
                  />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </AuthProvider>
        </ToastProvider>
      </TimeProvider>
    </BrowserRouter>
  );
}
