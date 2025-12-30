
import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import DNALoader from '../ui/DNALoader';

type Permission = 'inventory' | 'billing' | 'reports' | 'vendors';

interface ProtectedRouteProps {
  requireAdmin?: boolean;
  requireStaff?: boolean;
  requiredPermission?: Permission;
  allowStaff?: boolean;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  requireAdmin = false,
  requireStaff = false,
  requiredPermission,
  allowStaff = false,
}) => {
  const { user, isLoading, isAdmin, isStaff, hasPermission } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background-default">
        <DNALoader size="lg" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  // If admin is required, check admin status
  if (requireAdmin && !isAdmin()) {
    // Allow staff access to certain admin routes if allowStaff is true
    if (allowStaff && isStaff()) {
      // Check for specific permission if required
      if (requiredPermission && !hasPermission(requiredPermission)) {
        return <Navigate to="/billing" replace />;
      }
      return <Outlet />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  // If staff is required, check staff status
  if (requireStaff && !isStaff() && !isAdmin()) {
    return <Navigate to="/" replace />;
  }

  // Check permission if specified
  if (requiredPermission && !hasPermission(requiredPermission)) {
    if (isStaff()) {
      return <Navigate to="/billing" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
