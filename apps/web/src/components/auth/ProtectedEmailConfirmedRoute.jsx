import React from 'react';
import { Navigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

const ProtectedEmailConfirmedRoute = ({ children }) => {
  const { user, loading, emailConfirmed } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-900">
        <Loader2 className="h-16 w-16 animate-spin text-sky-400" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/signin" state={{ from: location }} replace />;
  }

  if (!emailConfirmed) {
    return <Navigate to="/email-confirmation" replace />;
  }

  return children ? children : <Outlet />;
};

export default ProtectedEmailConfirmedRoute;