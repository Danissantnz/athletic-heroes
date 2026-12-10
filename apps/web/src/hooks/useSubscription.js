import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/AuthContext';

// Cooldowns guard the Stripe self-heal sync so several mounted hook
// instances (Navbar, route guards, pages) don't each trigger it at once.
const SYNC_COOLDOWN_MS = 60 * 1000;
const FORCED_SYNC_COOLDOWN_MS = 2 * 1000;
const SYNC_STORAGE_KEY = 'ah_sub_sync_at';

const canAttemptSync = (force) => {
  try {
    const last = parseInt(sessionStorage.getItem(SYNC_STORAGE_KEY) || '0', 10);
    const cooldown = force ? FORCED_SYNC_COOLDOWN_MS : SYNC_COOLDOWN_MS;
    return Date.now() - last > cooldown;
  } catch {
    return true;
  }
};

const markSyncAttempt = () => {
  try {
    sessionStorage.setItem(SYNC_STORAGE_KEY, String(Date.now()));
  } catch {
    // sessionStorage unavailable — sync attempts simply won't be throttled
  }
};

export const useSubscription = () => {
  const { user, isAdmin } = useAuth();
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const userIdRef = useRef(null);
  const requestRef = useRef(0);
  userIdRef.current = user?.id || null;

  const fetchActiveSubscription = useCallback(async (userId) => {
    const { data, error: dbError } = await supabase
      .from('user_subscriptions')
      .select('*')
      .eq('user_id', userId)
      .in('status', ['active', 'trialing'])
      .or(`current_period_end.is.null,current_period_end.gt.${new Date().toISOString()}`)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (dbError) throw dbError;
    return data || null;
  }, []);

  const checkSubscription = useCallback(async (options = {}) => {
    const forceSync = options === true || options?.forceSync === true;
    const sessionId = typeof options === 'object' && options ? options.sessionId : null;
    const userId = userIdRef.current;
    const requestId = ++requestRef.current;
    const isCurrent = () => requestRef.current === requestId && userIdRef.current === userId;

    if (!userId) {
      setSubscription(null);
      setLoading(false);
      setError(null);
      return null;
    }

    try {
      setLoading(true);
      setError(null);

      let data = null;
      try {
        data = await fetchActiveSubscription(userId);
      } catch (dbError) {
        console.error('Subscription DB query failed with error:', dbError);
        if (isCurrent()) setError(new Error('Subscription verification is temporarily unavailable.'));
        // Attempt Stripe verification instead of treating a database error as an empty account.
      }

      // Self-heal: if the database has no active subscription, ask the
      // check-subscription-status edge function to pull the latest state
      // directly from Stripe. This covers webhook delays or failures after
      // checkout so returning users are not stuck on the locked screen.
      const shouldSync = forceSync || sessionId || canAttemptSync(false);
      if (shouldSync) {
        markSyncAttempt();
        try {
          const body = {};
          if (sessionId) body.sessionId = sessionId;

          const { data: syncResult, error: syncError } = await supabase.functions.invoke(
            'check-subscription-status',
            { body },
          );

          if (syncError || syncResult?.error || syncResult?.reason === 'stripe_not_configured') {
            console.error('Subscription sync failed:', syncError || syncResult?.error || syncResult?.reason);
            if (isCurrent()) setError(new Error('Subscription verification is temporarily unavailable.'));
            if (forceSync || sessionId) { if (isCurrent()) setSubscription(data); return null; }
          } else {
            // Only a Stripe-verified active/trialing result may confirm access on refresh.
            data = syncResult?.hasActiveSubscription ? await fetchActiveSubscription(userId) : null;
            if (isCurrent()) setError(null);
          }
        } catch (syncErr) {
          console.error('Subscription sync exception:', syncErr);
          if (isCurrent()) setError(new Error('Subscription verification is temporarily unavailable.'));
          if (forceSync || sessionId) { if (isCurrent()) setSubscription(data); return null; }
          try {
            data = await fetchActiveSubscription(userId);
          } catch {
            // ignore
          }
        }
      }

      if (!isCurrent()) return data;
      setSubscription(data);
      return data;
    } catch (err) {
      console.error('Fetch exception in useSubscription (e.g., TypeError: Failed to fetch):', err);
      if (isCurrent()) { setSubscription(null); setError(err); }
      return null;
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, [fetchActiveSubscription]);

  useEffect(() => {
    checkSubscription();
  }, [checkSubscription, user?.id]);

  useEffect(() => {
    const handleAuthRefresh = () => checkSubscription({ forceSync: true });
    window.addEventListener('auth-subscription-refresh', handleAuthRefresh);
    return () => window.removeEventListener('auth-subscription-refresh', handleAuthRefresh);
  }, [checkSubscription]);

  // Forced refresh re-checks the database and syncs from Stripe. Resolves to the active subscription row (or null) so callers
  // can poll after returning from Stripe Checkout.
  const refreshSubscription = useCallback(
    (sessionId) =>
      checkSubscription({
        forceSync: true,
        sessionId: typeof sessionId === 'string' ? sessionId : null,
      }),
    [checkSubscription],
  );

  const isSubscriptionActive = !!subscription;
  const hasAccess = isAdmin || isSubscriptionActive;

  return {
    isSubscriptionActive,
    isSubscribed: isSubscriptionActive,
    subscription,
    loading,
    error,
    hasAccess,
    refreshSubscription,
    planType: subscription?.plan_type || null,
    subscriptionStatus: subscription?.status || 'inactive',
    currentPeriodEnd: subscription?.current_period_end
      ? new Date(subscription.current_period_end)
      : null,
    allSubscriptions: subscription ? [subscription] : [],
  };
};
