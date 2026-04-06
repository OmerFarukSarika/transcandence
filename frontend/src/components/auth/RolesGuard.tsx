import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface RolesGuardProps {
  allowedRoles: Array<'admin' | 'moderator' | 'user'>;
}

const RolesGuard: React.FC<RolesGuardProps> = ({ allowedRoles }) => {
  const { user, token, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  // No token? Login.
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Check role - assuming user object has 'role' field
  // If user exists but role is not allowed, redirect to feed
  if (!user || (user && !allowedRoles.includes(user.role as any))) {
    return <Navigate to="/feed" replace />;
  }

  return <Outlet />;
};

export default RolesGuard;
