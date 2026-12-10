import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle, Info, Loader2, Trophy, Dumbbell, Zap } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/ui/use-toast';
import { differenceInDays, startOfWeek } from 'date-fns';
import { cn } from '@/lib/utils';

const WEEKS_IN_PHASE = 8;

const GoalCard = ({ title, icon: Icon, current, target, isCompleted, colorClass, barColorClass }) => {
  const progressPercent = Math.min((current / target) * 100, 100);
  
  return (
    <div className={cn("p-3 rounded-lg border border-border/50 bg-background/50 flex flex-col gap-2 transition-all duration-300", isCompleted && "bg-green-500/10 border-green-500/20 shadow-sm")}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={cn("p-1.5 rounded-full bg-secondary/10", colorClass)}>
            <Icon className="h-4 w-4" />
          </div>
          <span className="text-sm font-medium">{title}</span>
        </div>
        {isCompleted ? (
          <CheckCircle className="h-5 w-5 text-green-500 animate-in zoom-in spin-in-90 duration-300" />
        ) : (
          <span className="text-xs text-muted-foreground font-mono">
            {current}/{target}
          </span>
        )}
      </div>
      <div className="h-2 w-full bg-secondary/20 rounded-full overflow-hidden">
        <motion.div
          className={cn("h-full rounded-full", isCompleted ? "bg-green-500" : barColorClass || "bg-primary")}
          initial={{ width: 0 }}
          animate={{ width: `${progressPercent}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </div>
    </div>
  );
};

const WeeksCompletedTracker = () => {
    const { user, profile, weeklyProgressRefreshKey, triggerWeeklyProgressRefresh } = useAuth();
    const { toast } = useToast();
    const [weeklyStats, setWeeklyStats] = useState([]);
    const [weeklyGoals, setWeeklyGoals] = useState({
        train_days: { current: 0, target: 2, completed: false },
        extra_drills: { current: 0, target: 2, completed: false },
        personal_best: { current: 0, target: 1, completed: false }
    });
    const [loading, setLoading] = useState(true);
    const [lastCompletedWeek, setLastCompletedWeek] = useState(0);

    const getPhaseStartDate = (createdAt) => {
        const registrationDate = new Date(createdAt);
        return startOfWeek(registrationDate, { weekStartsOn: 1 });
    };
    
    // Calculate the "Calendar Week" based on account creation
    const calculateCurrentWeek = useCallback(() => {
        if (!profile?.created_at) return 1;
        const phaseStartDate = getPhaseStartDate(profile.created_at);
        
        const today = new Date(); 
        const daysSinceStart = differenceInDays(today, phaseStartDate);
        const currentWeekNumber = Math.floor(daysSinceStart / 7) + 1;
        return Math.max(1, Math.min(currentWeekNumber, WEEKS_IN_PHASE));
    }, [profile?.created_at]);

    // Initialize selectedWeek with the calculated current week
    const [selectedWeek, setSelectedWeek] = useState(1);
    
    useEffect(() => {
        const current = calculateCurrentWeek();
        setSelectedWeek(current);
    }, [calculateCurrentWeek]);

    const fetchWeeklyStatsAndGoals = useCallback(async () => {
        if (!user || !profile) {
            setLoading(false);
            return;
        }
        
        // Only set loading if it's the initial load or explicit refresh
        if (weeklyProgressRefreshKey === 0) setLoading(true);

        try {
            const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
            const phase = parseInt(profile.current_phase || 1);
            
            // 1. Fetch Phase Progress Stats (for the top bar visualizer)
            const { data: statsData, error: statsError } = await supabase.rpc('get_weekly_training_stats', {
                p_user_id: user.id,
                p_phase: phase,
                p_timezone: userTimezone
            });

            if (statsError) {
                console.error("Error fetching weekly stats:", statsError);
            } else {
                setWeeklyStats(statsData || []);
            }

            // 2. Fetch Specific Weekly Goals from the persistent table using selectedWeek
            const { data: goalsData, error: goalsError } = await supabase
                .from('weekly_goals')
                .select('*')
                .eq('user_id', user.id)
                .eq('week_number', selectedWeek); // Use selectedWeek state

            if (goalsError) {
                console.error("Error fetching weekly goals:", goalsError);
            } else {
                // Transform database rows into a keyed object for easy access
                const newGoals = {
                    train_days: { current: 0, target: 2, completed: false },
                    extra_drills: { current: 0, target: 2, completed: false },
                    personal_best: { current: 0, target: 1, completed: false }
                };

                if (goalsData && goalsData.length > 0) {
                    goalsData.forEach(goal => {
                        if (newGoals[goal.goal_type]) {
                            newGoals[goal.goal_type] = {
                                current: goal.current_progress || 0,
                                target: goal.target_value || 0,
                                completed: goal.completed || false
                            };
                        }
                    });
                }
                setWeeklyGoals(newGoals);
            }

        } catch (error) {
            console.error('Fetch stats/goals error:', error);
            // Don't leave the UI in a broken state
            setWeeklyGoals({
                train_days: { current: 0, target: 2, completed: false },
                extra_drills: { current: 0, target: 2, completed: false },
                personal_best: { current: 0, target: 1, completed: false }
            });
        } finally {
            setLoading(false);
        }
    }, [user, profile, weeklyProgressRefreshKey, selectedWeek]); // Re-fetch when selectedWeek changes

    useEffect(() => {
        fetchWeeklyStatsAndGoals();
    }, [fetchWeeklyStatsAndGoals, weeklyProgressRefreshKey, selectedWeek]);
    
    // Real-time subscription to keep UI in sync
    useEffect(() => {
        if (!user?.id) return;

        const channel = supabase.channel('weekly-progress-updates')
            .on(
                'postgres_changes',
                { 
                    event: '*',
                    schema: 'public', 
                    table: 'weekly_goals', 
                    filter: `user_id=eq.${user.id}` 
                },
                () => {
                    triggerWeeklyProgressRefresh();
                }
            )
             .on(
                'postgres_changes',
                { 
                    event: '*',
                    schema: 'public', 
                    table: 'training_log_sets', 
                    filter: `user_id=eq.${user.id}` 
                },
                () => {
                   triggerWeeklyProgressRefresh();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        }
    }, [user, triggerWeeklyProgressRefresh]);

    const completedWeeksCount = weeklyStats.filter(week => week.is_week_completed).length;

    useEffect(() => {
        if (lastCompletedWeek !== 0 && completedWeeksCount > lastCompletedWeek) {
            toast({
                title: `🎉 Week ${completedWeeksCount} Complete!`,
                description: "Awesome job! You're crushing your goals.",
                duration: 5000,
            });
        }
        if (completedWeeksCount !== lastCompletedWeek) {
             setLastCompletedWeek(completedWeeksCount);
        }
    }, [completedWeeksCount, lastCompletedWeek, toast]);


    if (loading) {
        return (
            <div className="flex justify-center items-center h-40 bg-card/50 rounded-lg border border-border/50">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }
    
    const currentCalendarWeek = calculateCurrentWeek();

    return (
        <div className="space-y-6">
            <div className="p-4 rounded-lg bg-card/50 border border-border/50 space-y-4 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                        <h3 className="font-bold text-base text-foreground">Phase Progress</h3>
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger>
                                    <Info className="h-4 w-4 text-muted-foreground hover:text-primary transition-colors" />
                                </TooltipTrigger>
                                <TooltipContent className="max-w-xs">
                                    <p>Your overall progress. Click any week to view its specific goals.</p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    </div>
                    <span className="text-xs font-mono text-muted-foreground">
                         {completedWeeksCount} / {WEEKS_IN_PHASE} Weeks
                    </span>
                </div>

                <div className="flex justify-between space-x-1.5">
                    {Array.from({ length: WEEKS_IN_PHASE }).map((_, i) => {
                        const weekNumber = i + 1;
                        const weekData = weeklyStats.find(w => w.week_in_phase === weekNumber);
                        const progress = weekData?.progress_percent || 0;
                        const isSelected = weekNumber === selectedWeek;
                        const isCalendarCurrent = weekNumber === currentCalendarWeek;
                        const isCompleted = progress >= 100;

                        let barColor = 'bg-secondary'; 
                        if (isCompleted) barColor = 'bg-primary'; 
                        
                        return (
                            <button 
                                key={i} 
                                onClick={() => setSelectedWeek(weekNumber)}
                                className="flex-1 text-center group focus:outline-none"
                                aria-label={`View Week ${weekNumber} goals`}
                            >
                                <div className={cn(
                                    "h-2 w-full rounded-full bg-secondary/20 overflow-hidden relative transition-all duration-300",
                                    isSelected && "ring-2 ring-primary ring-offset-1 ring-offset-card scale-y-125",
                                    isCalendarCurrent && !isSelected && "ring-1 ring-muted-foreground/30 ring-offset-1"
                                )}>
                                    <motion.div
                                        className={`absolute top-0 left-0 h-full ${barColor}`}
                                        initial={{ width: 0 }}
                                        animate={{ width: `${Math.min(progress, 100)}%` }}
                                        transition={{ duration: 0.8, ease: 'easeOut' }}
                                    />
                                </div>
                                <span className={cn(
                                    "text-[10px] sm:text-xs mt-1.5 block font-medium transition-colors",
                                    isSelected ? "text-primary font-bold" : isCompleted ? "text-primary/80" : "text-muted-foreground"
                                )}>
                                    W{weekNumber}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="space-y-3">
                 <h4 className="font-semibold text-sm text-foreground flex items-center justify-between">
                    <span>
                        {selectedWeek === currentCalendarWeek ? "Current Week Goals" : `Week ${selectedWeek} Goals`}
                    </span>
                    <span className="text-xs font-normal text-muted-foreground">Week {selectedWeek}</span>
                 </h4>
                 
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <GoalCard 
                        title="Train 2 Days" 
                        icon={Dumbbell}
                        current={weeklyGoals.train_days.current}
                        target={weeklyGoals.train_days.target}
                        isCompleted={weeklyGoals.train_days.completed}
                        colorClass="text-blue-500"
                        barColorClass="bg-blue-500"
                    />
                    <GoalCard 
                        title="Extra Work" 
                        icon={Zap}
                        current={weeklyGoals.extra_drills.current}
                        target={weeklyGoals.extra_drills.target}
                        isCompleted={weeklyGoals.extra_drills.completed}
                        colorClass="text-yellow-500"
                        barColorClass="bg-yellow-500"
                    />
                    <GoalCard 
                        title="Personal Best" 
                        icon={Trophy}
                        current={weeklyGoals.personal_best.current}
                        target={weeklyGoals.personal_best.target}
                        isCompleted={weeklyGoals.personal_best.completed}
                        colorClass="text-purple-500"
                        barColorClass="bg-purple-500"
                    />
                 </div>
            </div>
        </div>
    );
};

export default WeeksCompletedTracker;