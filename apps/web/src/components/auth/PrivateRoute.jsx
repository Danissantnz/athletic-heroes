import React, { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useSessionRecovery } from '@/hooks/useSessionRecovery';
import { Loader2, ShieldAlert } from 'lucide-react';

const PrivateRoute = ({ children, adminOnly = false }) => {
  const { user, session, loading: authLoading, isAdmin, clearInvalidSession } = useAuth();
  const { validateSession, refreshSession, handleSessionError } = useSessionRecovery();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [isValidating, setIsValidating] = useState(true);
  const [sessionError, setSessionError] = useState(false);

  useEffect(() => {
    let mounted = true;

    const verifySession = async () => {
      if (authLoading) return;
      if (!user) {
        if (mounted) setIsValidating(false);
        return;
      }

      if (!session || !session.access_token || session.access_token.trim() === '' || !session.refresh_token || session.refresh_token.trim() === '') {
          if (clearInvalidSession) clearInvalidSession();
          navigate('/signin?expired=true', { replace: true });
          return;
      }

      const isValid = await validateSession();
      if (!isValid) {
        const refreshed = await refreshSession();
        if (!refreshed) {
          if (mounted) {
            setSessionError(true);
            setTimeout(() => {
              handleSessionError();
            }, 2000);
          }
          return;
        }
      }
      if (mounted) setIsValidating(false);
    };

    verifySession();
    return () => { mounted = false; };
  }, [user, session, authLoading, validateSession, refreshSession, handleSessionError, navigate, clearInvalidSession]);

  if (authLoading || isValidating) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-900 w-full">
        <Loader2 className="h-16 w-16 animate-spin text-sky-400" />
      </div>
    );
  }

  if (sessionError) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-background p-4 text-center w-full animate-in fade-in duration-300">
        <ShieldAlert className="h-16 w-16 text-destructive mb-4" />
        <h1 className="text-2xl font-bold mb-2">Your session has expired.</h1>
        <p className="text-muted-foreground mb-6">Please log in again. Redirecting...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/signin" state={{ from: location }} replace />;
  }
  
  if (adminOnly && !isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-background p-4 text-center w-full">
        <ShieldAlert className="h-16 w-16 text-destructive mb-4" />
        <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
        <p className="text-muted-foreground mb-6">You do not have permission to view this page.</p>
        <a href="/" className="text-primary hover:underline">Return to Home</a>
      </div>
    );
  }

  return children;
};

export default PrivateRoute;