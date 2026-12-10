import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import AbilityScores from '@/components/dashboard/AbilityScores';
import ProfileHeader from '@/components/profile/ProfileHeader';
import ProgressSection from '@/components/profile/ProgressSection';
import WeeklyActivitySection from '@/components/profile/WeeklyActivitySection';
import SettingsSection from '@/components/profile/SettingsSection';
import CertificatesSection from '@/components/profile/CertificatesSection';
import ErrorBoundary from '@/components/ErrorBoundary';
import { Loader2, AlertTriangle, Lock, CalendarClock, User } from 'lucide-react';
import { usePhaseTimelock } from '@/hooks/usePhaseTimelock';
import { format } from 'date-fns';

const PhaseUnlockInfo = () => {
    const { unlockedPhases, phaseUnlockDates, countdowns, isLoading } = usePhaseTimelock();
    const { isAdmin } = useAuth();

    if (isLoading || isAdmin) return null;

    // Check if there are any locked phases
    const nextLockedPhase = !unlockedPhases.phase2 ? 2 : (!unlockedPhases.phase3 ? 3 : null);
    
    if (!nextLockedPhase) return null;

    const pKey = `phase${nextLockedPhase}`;
    const countdown = countdowns[pKey];
    const unlockDate = phaseUnlockDates[pKey];

    return (
        <div className="bg-muted/50 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex items-center gap-4 mt-2">
            <div className="bg-slate-200 dark:bg-slate-800 p-2 rounded-full flex-shrink-0">
                <Lock className="w-5 h-5 text-slate-500" />
            </div>
            <div>
                <p className="text-sm font-semibold text-foreground flex items-center gap-2">
                    Phase {nextLockedPhase} Unlocks in {countdown}
                </p>
                {unlockDate && (
                    <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                        <CalendarClock className="w-3 h-3" />
                        Available on {format(unlockDate, 'MMMM d, yyyy')}
                    </p>
                )}
            </div>
        </div>
    );
};

const ProfileHeaderFallback = () => (
    <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-4">
        <div className="h-24 w-24 rounded-full border-2 border-primary bg-secondary flex items-center justify-center text-secondary-foreground">
            <User className="h-12 w-12"/>
        </div>
        <div className="text-center sm:text-left">
            <h1 className="text-2xl font-bold">Profile Unavailable</h1>
            <p className="text-sm text-muted-foreground">We couldn't load your profile header.</p>
        </div>
    </div>
);

const Profile = () => {
    const { user, profile: authProfile, assessmentRefreshKey } = useAuth();
    const { toast } = useToast();
    const [loading, setLoading] = useState(true);
    const [profile, setProfile] = useState(null);
    const [weeklyActivity, setWeeklyActivity] = useState([]);
    const [latestMedalTier, setLatestMedalTier] = useState('Bronze');
    
    const fetchProfileData = useCallback(async () => {
        if (!user?.id) {
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const { data: profileData, error: profileError } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', user.id)
              .maybeSingle();

            if (profileError) throw profileError;
            
            if (profileData) {
                setProfile(profileData);

                const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
                const { data: activityData, error: activityError } = await supabase.rpc('get_current_week_activity', { 
                  p_user_id: user.id,
                  p_timezone: userTimezone
                });
                
                if (activityError) throw activityError;
                setWeeklyActivity(activityData || []);
                
                const { data: tierData, error: tierError } = await supabase.rpc('calculate_training_medal_tier', {
                    p_user_id: user.id,
                    p_phase: profileData.current_phase || 1
                });

                if (tierError) {
                    console.error('Error fetching training tier:', tierError);
                    setLatestMedalTier(profileData.medal_tier || 'Bronze');
                } else {
                    setLatestMedalTier(tierData || 'Bronze');
                    if (tierData && tierData !== profileData.medal_tier) {
                         await supabase
                            .from('profiles')
                            .update({ medal_tier: tierData })
                            .eq('id', user.id);
                    }
                }

            } else {
                setProfile(null);
            }

        } catch (error) {
            console.error('Error fetching profile data:', error);
            toast({ title: "Error", description: "Could not fetch all profile data.", variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [user, toast]);

    useEffect(() => {
        fetchProfileData();
    }, [fetchProfileData, assessmentRefreshKey]);
    
    useEffect(() => {
        if (authProfile) {
            setProfile(authProfile);
        }
    }, [authProfile]);

    if (loading) {
        return <div className="flex items-center justify-center h-[50vh]"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
    }

    if (!profile) {
        return (
            <div className="flex flex-col items-center justify-center h-[50vh] text-center px-4">
                <p className="text-xl font-semibold mb-2">Still setting things up...</p>
                <p className="text-muted-foreground mb-6">Your profile is being created or retrieved. This might take a moment.</p>
                <Button onClick={() => window.location.reload()} size="lg">
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Refresh Page
                </Button>
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            <ErrorBoundary fallback={<ProfileHeaderFallback />}>
                <ProfileHeader profile={profile} onProfileUpdate={fetchProfileData} />
            </ErrorBoundary>

            <ErrorBoundary 
                fallback={
                  <div className="p-6 bg-destructive/10 border border-destructive/20 rounded-lg flex flex-col items-center justify-center text-center space-y-4">
                    <div className="p-3 bg-destructive/20 rounded-full">
                        <AlertTriangle className="h-8 w-8 text-destructive" />
                    </div>
                    <div>
                        <p className="text-base font-semibold text-destructive mb-1">Failed to Load Scores</p>
                        <p className="text-sm text-destructive/80 max-w-md">We encountered an issue while loading your ability scores.</p>
                    </div>
                    <Button variant="outline" onClick={() => window.location.reload()}>
                        Refresh Page
                    </Button>
                  </div>
                }
            >
                <AbilityScores />
                <p className="text-sm text-muted-foreground text-center mt-2">
                    Scores shown are your average performance for each category across all active phases.
                </p>
            </ErrorBoundary>

            <div className="space-y-4">
                <PhaseUnlockInfo />

                <ProgressSection 
                    profile={profile}
                    latestMedalTier={latestMedalTier}
                />
                
                <CertificatesSection profile={profile} />

                <WeeklyActivitySection weeklyActivity={weeklyActivity} />
                
                <SettingsSection profile={profile} onProfileUpdate={fetchProfileData} />
            </div>
        </div>
    );
};

export default Profile;