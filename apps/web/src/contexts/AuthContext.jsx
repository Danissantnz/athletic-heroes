import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/ui/use-toast';

const AuthContext = createContext({});

export const useAuth = () => {
  return useContext(AuthContext);
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);
  const [assessmentRefreshKey, setAssessmentRefreshKey] = useState(0);
  const [abilityScoreRefreshKey, setAbilityScoreRefreshKey] = useState(0);
  const [weeklyProgressRefreshKey, setWeeklyProgressRefreshKey] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [emailConfirmed, setEmailConfirmed] = useState(false);
  const { toast } = useToast();
  
  const isLoggingOut = useRef(false);

  const clearInvalidSession = useCallback(() => {
    setUser(null);
    setSession(null);
    setProfile(null);
    setIsAdmin(false);
    setEmailConfirmed(false);
    localStorage.removeItem('ah_initial_assessment');
    
    // Clear Supabase auth tokens from localStorage
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith('sb-') && key.endsWith('-auth-token')) {
        localStorage.removeItem(key);
      }
    });
  }, []);

  const clearAuthState = useCallback(() => {
    clearInvalidSession();
  }, [clearInvalidSession]);

  const validateSession = useCallback(async () => {
    const { data: { session: currentSession }, error } = await supabase.auth.getSession();
    if (error || !currentSession || !currentSession.access_token || !currentSession.refresh_token) {
        return false;
    }
    const expiresAt = currentSession.expires_at ? new Date(currentSession.expires_at * 1000) : null;
    return !(expiresAt && expiresAt <= new Date());
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      
      if (!currentSession?.refresh_token || currentSession.refresh_token.trim() === '') {
          clearInvalidSession();
          return false;
      }

      const { data, error } = await supabase.auth.refreshSession();
      if (error) {
        if (error.message?.includes('refresh_token_not_found') || error.message?.includes('invalid_grant')) {
          clearInvalidSession();
        } else {
          clearAuthState();
        }
        return false;
      }
      if (!data.session || !data.session.access_token || !data.session.refresh_token) {
        clearAuthState();
        return false;
      }
      setSession(data.session);
      return true;
    } catch (err) {
      clearAuthState();
      return false;
    }
  }, [clearAuthState, clearInvalidSession]);

  // Listen for the custom session expired event triggered by useSessionRecovery
  useEffect(() => {
    const handleExpired = () => clearInvalidSession();
    window.addEventListener('auth-session-expired', handleExpired);
    return () => window.removeEventListener('auth-session-expired', handleExpired);
  }, [clearInvalidSession]);

  const fetchProfile = useCallback(async (userId) => {
    if (!userId) {
        setProfile(null);
        return null;
    }
    try {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .maybeSingle(); 

        if (error) {
            console.error('Error fetching profile:', error.message);
            setProfile(null);
            return null;
        }

        if (data) {
            if (!data.medal_tier || data.medal_tier === 'TBD') {
                data.medal_tier = 'Bronze'; 
            }
            setProfile(data);
            return data;
        } else {
            setProfile(null);
            return null;
        }
    } catch (error) {
        console.error('Error in fetchProfile:', error.message);
        setProfile(null);
        return null;
    }
  }, []);

  useEffect(() => {
    const checkAdmin = () => {
      const authRole = user?.app_metadata?.role === 'admin' || user?.role === 'admin';
      const profileRole = profile?.role === 'admin';
      return authRole || profileRole;
    };

    setIsAdmin(checkAdmin());
    setEmailConfirmed(!!(user?.email_confirmed_at || user?.user_metadata?.email_confirmed_at));
  }, [user, profile]);

  const signOut = useCallback(async () => {
    if (isLoggingOut.current) return;
    isLoggingOut.current = true;
    
    try {
      // Check if session exists before attempting server logout
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      
      if (currentSession && currentSession.access_token) {
        await supabase.auth.signOut();
      }
    } catch (error) {
      console.error("Sign out error:", error);
    } finally {
      // Always clear local state regardless of server response
      clearInvalidSession();
      isLoggingOut.current = false;
    }
  }, [clearInvalidSession]);

  useEffect(() => {
    const getSessionAndProfile = async () => {
      try {
        const { data: { session: initialSession } } = await supabase.auth.getSession();
        
        if (initialSession && (!initialSession.access_token || !initialSession.refresh_token)) {
            clearInvalidSession();
            setLoading(false);
            return;
        }

        const isValid = await validateSession();
        if (!isValid) {
          const refreshed = await refreshSession();
          if (!refreshed) {
            clearInvalidSession();
            setLoading(false);
            return;
          }
        }

        const { data: { session: currentSession }, error } = await supabase.auth.getSession();
        
        if (error) {
          if (error.message?.includes('refresh_token_not_found') || error.message?.includes('invalid_grant')) {
             clearInvalidSession();
             setLoading(false);
             return;
          }
          throw error;
        }
        
        if (currentSession && (!currentSession.access_token || !currentSession.refresh_token)) {
            clearInvalidSession();
            setLoading(false);
            return;
        }

        setSession(currentSession);
        let currentUser = currentSession?.user ?? null;
        
        if (currentUser) {
            const prof = await fetchProfile(currentUser.id);
            currentUser = {
              ...currentUser,
              role: prof?.role || currentUser?.app_metadata?.role
            };
            window.dispatchEvent(new CustomEvent('auth-subscription-refresh'));
        } else {
            setProfile(null);
        }
        setUser(currentUser);
      } catch (error) {
        console.error('Error in getSessionAndProfile:', error.message);
        clearInvalidSession();
      } finally {
        setLoading(false);
      }
    };
    
    getSessionAndProfile();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      if (event === 'TOKEN_REFRESH_ROUTINE_FAILED' || (newSession && (!newSession.access_token || !newSession.refresh_token))) {
        clearInvalidSession();
        return;
      }

      setSession(newSession);
      let newUser = newSession?.user ?? null;
      
      if (newUser) {
          const prof = await fetchProfile(newUser.id);
          newUser = {
            ...newUser,
            role: prof?.role || newUser?.app_metadata?.role
          };
          
          if (event === 'SIGNED_IN') {
             window.dispatchEvent(new CustomEvent('auth-subscription-refresh'));
          }
      } else {
          setProfile(null);
      }
      setUser(newUser);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [fetchProfile, clearInvalidSession, validateSession, refreshSession]);

  const signIn = async (email, password) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) return { data: null, error };
      if (!data.session || !data.user || !data.session.access_token || !data.session.refresh_token) {
        return { data: null, error: new Error('Login successful but valid session tokens were not returned. Please try again.') };
      }
      
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  };

  const triggerAssessmentRefresh = async () => {
    setAssessmentRefreshKey(prevKey => prevKey + 1);
    if(user) await fetchProfile(user.id);
  };
  
  const triggerAbilityScoreRefresh = () => setAbilityScoreRefreshKey(prevKey => prevKey + 1);
  const triggerWeeklyProgressRefresh = () => setWeeklyProgressRefreshKey(prevKey => prevKey + 1);

  const isCoach = profile?.role === 'coach';
  const isOwner = user?.email?.toLowerCase() === 'hugo@seedtennis.co.nz';

  const value = {
    user,
    profile,
    session,
    loading,
    isAdmin,
    isCoach,
    isOwner,
    emailConfirmed,
    signIn,
    signOut,
    validateSession,
    refreshSession,
    clearAuthState,
    clearInvalidSession,
    triggerAssessmentRefresh,
    assessmentRefreshKey,
    abilityScoreRefreshKey,
    triggerAbilityScoreRefresh,
    weeklyProgressRefreshKey,
    triggerWeeklyProgressRefresh,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};