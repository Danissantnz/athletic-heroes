import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/AuthContext';
import { differenceInDays, addWeeks } from 'date-fns';

export function usePhaseTimelock() {
  const { user } = useAuth();
  const [startDate, setStartDate] = useState(null);
  const [currentPhase, setCurrentPhase] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    
    async function fetchTimelockData() {
      if (!user) {
        if (isMounted) setIsLoading(false);
        return;
      }
      
      try {
        setIsLoading(true);
        
        // 1. Fetch user profile for current_phase and fallback created_at
        const { data: profileData } = await supabase
          .from('profiles')
          .select('current_phase, created_at')
          .eq('id', user.id)
          .single();

        if (isMounted && profileData) {
          setCurrentPhase(profileData.current_phase || 1);
        }

        // 2. Fetch subscription start date (earliest record)
        const { data: subData, error: subError } = await supabase
          .from('user_subscriptions')
          .select('created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true })
          .limit(1);

        if (isMounted) {
            if (!subError && subData && subData.length > 0) {
                setStartDate(new Date(subData[0].created_at));
            } else if (profileData && profileData.created_at) {
                // Fallback to profile creation date if no subscription found
                setStartDate(new Date(profileData.created_at));
            } else {
                setStartDate(new Date()); // Safe fallback
            }
        }
      } catch (err) {
        console.error("Error fetching timelock data:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    
    fetchTimelockData();
    
    return () => { isMounted = false; };
  }, [user]);

  const phaseData = useMemo(() => {
    if (!startDate) {
      return {
        unlockedPhases: { 1: true, 2: false, 3: false, phase1: true, phase2: false, phase3: false },
        phaseUnlockDates: { 1: null, 2: null, 3: null, phase1: null, phase2: null, phase3: null },
        countdowns: { 1: null, 2: null, 3: null, phase1: null, phase2: null, phase3: null }
      };
    }

    try {
      const now = new Date();
      
      // Phase 2 unlocks 9 weeks after subscription start
      const p2Date = addWeeks(startDate, 9);
      // Phase 3 unlocks 18 weeks after subscription start
      const p3Date = addWeeks(startDate, 18);

      const p2Locked = now < p2Date;
      const p3Locked = now < p3Date;

      const formatDaysRemaining = (unlockDate) => {
        const days = differenceInDays(unlockDate, now);
        if (days <= 0) return 'Unlocked';
        return `${days} days`;
      };

      const p2Countdown = p2Locked ? formatDaysRemaining(p2Date) : null;
      const p3Countdown = p3Locked ? formatDaysRemaining(p3Date) : null;

      // Provide both integer and string keys for backwards compatibility with all components
      return {
        unlockedPhases: {
          1: true, 2: !p2Locked, 3: !p3Locked,
          phase1: true, phase2: !p2Locked, phase3: !p3Locked
        },
        phaseUnlockDates: {
          1: startDate, 2: p2Date, 3: p3Date,
          phase1: startDate, phase2: p2Date, phase3: p3Date
        },
        countdowns: {
          1: null, 2: p2Countdown, 3: p3Countdown,
          phase1: null, phase2: p2Countdown, phase3: p3Countdown
        }
      };
    } catch (error) {
      console.error("Error calculating phase data:", error);
      return {
        unlockedPhases: { 1: true, 2: false, 3: false, phase1: true, phase2: false, phase3: false },
        phaseUnlockDates: { 1: null, 2: null, 3: null, phase1: null, phase2: null, phase3: null },
        countdowns: { 1: null, 2: null, 3: null, phase1: null, phase2: null, phase3: null }
      };
    }
  }, [startDate]);

  return {
    currentPhase,
    unlockedPhases: phaseData.unlockedPhases,
    phaseUnlockDates: phaseData.phaseUnlockDates,
    countdowns: phaseData.countdowns,
    isLoading
  };
}