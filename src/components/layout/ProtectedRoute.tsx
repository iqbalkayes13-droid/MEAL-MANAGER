import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import type { UserRole } from '../../types';
import { Skeleton } from '../ui';

function LoadingFallback() {
  return (
    <div className="space-y-4 p-4">
      <Skeleton className="h-28" />
      <Skeleton className="h-48" />
    </div>
  );
}

export function ProtectedRoute({
  children,
  requiredRole,
}: {
  children: React.ReactNode;
  requiredRole?: UserRole;
}) {
  const { session, authLoading } = useAuth();

  // Wait for Firebase to restore session before redirecting
  if (authLoading) return <LoadingFallback />;

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && session.role !== requiredRole) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
