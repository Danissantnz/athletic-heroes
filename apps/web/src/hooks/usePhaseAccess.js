import { useMemo } from 'react';
import { usePhaseTimelock } from '@/hooks/usePhaseTimelock';

export function usePhaseAccess() {
  const { unlockedPhases, countdowns, phaseUnlockDates, isLoading } = usePhaseTimelock();

  // Initialize phaseAccess object with default safe values
  const defaultAccess = {
    phase1: { isLocked: false },
    phase2: { isLocked: true },
    phase3: { isLocked: true },
    isLoading: true
  };

  const phaseAccess = useMemo(() => {
    // Return loading state and default values while fetching
    if (isLoading || !unlockedPhases) {
      return defaultAccess;
    }

    try {
      // Check if phaseTimelock data exists before accessing properties
      const p1Locked = unlockedPhases?.phase1 !== undefined ? !unlockedPhases.phase1 : false;
      const p2Locked = unlockedPhases?.phase2 !== undefined ? !unlockedPhases.phase2 : true;
      const p3Locked = unlockedPhases?.phase3 !== undefined ? !unlockedPhases.phase3 : true;

      return {
        phase1: {
          isLocked: p1Locked
        },
        phase2: { 
          isLocked: p2Locked, 
          unlockedAt: phaseUnlockDates?.phase2 || null, 
          countdown: countdowns?.phase2 || null 
        },
        phase3: { 
          isLocked: p3Locked, 
          unlockedAt: phaseUnlockDates?.phase3 || null, 
          countdown: countdowns?.phase3 || null 
        },
        isLoading: false
      };
    } catch (error) {
      console.error("Error formatting phase access data:", error);
      return { ...defaultAccess, isLoading: false, error };
    }
  }, [unlockedPhases, countdowns, phaseUnlockDates, isLoading]);

  return phaseAccess;
}