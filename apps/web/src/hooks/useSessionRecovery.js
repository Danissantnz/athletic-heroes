import { useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { handleSessionError as globalSessionError } from '@/lib/sessionErrorHandler';

export const useSessionRecovery = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { clearInvalidSession } = useAuth();

  const validateSession = useCallback(async () => {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error || !session || !session.access_token || !session.refresh_token) return false;
      
      const expiresAt = session.expires_at ? new Date(session.expires_at * 1000) : null;
      if (expiresAt && expiresAt <= new Date()) {
        return false;
      }
      return true;
    } catch (err) {
      console.error("Session validation error:", err);
      return false;
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      const refreshToken = currentSession?.refresh_token;

      if (!refreshToken || refreshToken.trim() === '') {
          if (clearInvalidSession) {
              clearInvalidSession();
          }
          navigate('/signin?expired=true');
          return false;
      }

      const { data, error } = await supabase.auth.refreshSession();
      if (error) {
        if (globalSessionError(error, navigate, clearInvalidSession)) {
          // Handled refresh token error - do not retry
          return false;
        }
        return false;
      }
      if (!data.session || !data.session.access_token || !data.session.refresh_token) return false;
      return true;
    } catch (err) {
      console.error("Session refresh error:", err);
      globalSessionError(err, navigate, clearInvalidSession);
      return false;
    }
  }, [navigate, clearInvalidSession]);

  const handleSessionError = useCallback(() => {
    if (clearInvalidSession) {
      clearInvalidSession();
    } else {
      window.dispatchEvent(new CustomEvent('auth-session-expired'));
    }
    
    toast({
      title: "Session Expired",
      description: "Your session expired, please log in again.",
      variant: "destructive",
      duration: 5000
    });
    
    navigate('/signin?expired=true');
  }, [navigate, toast, clearInvalidSession]);

  return { validateSession, refreshSession, handleSessionError };
};