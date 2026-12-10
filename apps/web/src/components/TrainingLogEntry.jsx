import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronUp, Loader2, History, Save, PlayCircle, ImageOff, Lightbulb } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useAnimation } from '@/contexts/AnimationContext';
import { performanceScoreOptions, getPerformanceScoreLabel } from '@/lib/training-data/common-data';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Confetti from 'react-confetti';
import { getExerciseImageUrl } from '@/lib/training-data';
import RecommendedTargets from '@/components/RecommendedTargets';

const TrainingLogEntry = ({ exercise, phase, selectedWeek, selectedDay, weekRange = '1-4', openVideoModal, isExtraWork }) => {
  const { toast } = useToast();
  const { user, triggerAbilityScoreRefresh, triggerWeeklyProgressRefresh } = useAuth();
  const { showConfetti } = useAnimation();

  const initialSetData = useCallback(() => ({
    result: '',
    performance_score: null,
  }), []);

  const [currentSetData, setCurrentSetData] = useState(initialSetData());
  const [showPerformanceTips, setShowPerformanceTips] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [historyEntries, setHistoryEntries] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [exerciseId, setExerciseId] = useState(null);
  const [runConfetti, setRunConfetti] = useState(false);
  const [imageUrl, setImageUrl] = useState(null);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setCurrentSetData(initialSetData());
    setIsInitialized(true);
  }, [phase, selectedWeek, selectedDay, initialSetData]);

  useEffect(() => {
    let isMounted = true;
    const fetchImage = async () => {
        if (exercise?.name) {
            const url = await getExerciseImageUrl(exercise.name);
            if (isMounted) {
                setImageUrl(url);
                setImageError(false);
            }
        }
    };
    fetchImage();
    return () => { isMounted = false; };
  }, [exercise?.name]);

  const fetchExerciseId = useCallback(async () => {
    if (!exercise?.name) return;
    try {
      // 1. Try to fetch existing using case-insensitive match & maybeSingle
      const { data, error: fetchError } = await supabase
        .from('exercises')
        .select('id, name')
        .ilike('name', exercise.name)
        .maybeSingle(); // Returns null instead of throwing on 0 rows

      if (fetchError && fetchError.code !== 'PGRST116') {
          console.warn('Notice while fetching exercise:', fetchError);
      }

      if (data && data.id) {
          setExerciseId(data.id);
          return;
      }

      // 2. Prepare basic safe fallback data if exercise needs creation
      const basicExerciseData = {
          name: exercise.name,
          category: exercise.category?.toLowerCase() || 'strength',
          type: exercise.type || 'reps'
      };

      // 3. Attempt upsert resolving conflicts on 'name'
      const { data: newData, error: upsertError } = await supabase
        .from('exercises')
        .upsert({
            ...basicExerciseData,
            video_url: exercise.videoUrl || null,
            poster_url: exercise.posterUrl || imageUrl || null,
            coaching_cues: exercise.coachingCues || null
        }, { onConflict: 'name', ignoreDuplicates: false })
        .select('id')
        .maybeSingle();
        
      if (upsertError) {
          console.error('Error upserting exercise (RLS or constraint issue):', upsertError);
          // Defensive fallback: if upsert fails due to rapid parallel requests, try one more read
          const { data: retryData } = await supabase
              .from('exercises')
              .select('id')
              .ilike('name', exercise.name)
              .maybeSingle();
          if (retryData && retryData.id) {
             setExerciseId(retryData.id);
             return;
          }
          throw upsertError;
      }

      if (newData && newData.id) {
          setExerciseId(newData.id);
      }
    } catch (error) {
      console.error('Error fetching/creating exercise ID:', error);
      // Fail gracefully without breaking UI, user will just see error when attempting to save
      if (error.code === '42501') {
         toast({ title: 'Permission Notice', description: `Could not verify exercise due to permissions, but you can still attempt to save.`, variant: 'warning' });
      }
    }
  }, [exercise, supabase, toast, imageUrl]);

  useEffect(() => {
    fetchExerciseId();
  }, [fetchExerciseId]);

  const handleInputChange = (field, value) => {
    setCurrentSetData(prevData => {
      const updatedValue = field === 'performance_score' 
        ? (value ? parseInt(value, 10) : null)
        : value;
      return { ...prevData, [field]: updatedValue };
    });
  };
  
  const loadHistory = useCallback(async () => {
    if (!user || !exercise || !isInitialized) return;
    setLoadingHistory(true);
    try {
        const { data, error } = await supabase
            .from('training_log_sets')
            .select('*, created_at, day_of_week, week, phase, date_key')
            .eq('user_id', user.id)
            .eq('exercise_name', exercise.name)
            .order('week', { ascending: false })
            .order('day_of_week', { ascending: false });

        if (error) throw error;
        setHistoryEntries(data || []);
    } catch (error) {
      console.error('Error loading history:', error);
      toast({ title: "Error Loading History", description: "Failed to load training history.", variant: "destructive" });
    } finally {
      setLoadingHistory(false);
    }
  }, [user, exercise, toast, isInitialized]);

  const handleSave = async () => {
    if (!user || !selectedWeek || !selectedDay) {
        toast({ title: "Cannot Save", description: "Please select a week and day.", variant: "warning" });
        return;
    }
    if (currentSetData.performance_score === null || currentSetData.performance_score === undefined) {
        toast({ title: "Cannot Save", description: "Please select a Performance Score.", variant: "warning" });
        return;
    }
    if (currentSetData.result === '' || currentSetData.result === null) {
      toast({ title: "Cannot Save", description: "Result cannot be empty.", variant: "warning" });
      return;
    }
    if (!exerciseId) {
      toast({ title: "Configuration Required", description: "Exercise reference is missing. Retrying connection...", variant: "warning" });
      await fetchExerciseId();
      if (!exerciseId) return; // Still failed
    }

    setSaving(true);
    try {
      const logData = {
        user_id: user.id,
        exercise_name: exercise.name,
        exercise_id: exerciseId,
        phase: phase,
        week: selectedWeek,
        day_of_week: selectedDay,
        set_number: 1,
        time_seconds: (exercise.type === 'time' || exercise.type === 'distance') ? parseFloat(currentSetData.result) : null,
        reps: exercise.type === 'reps' ? parseInt(currentSetData.result) : null,
        rest_seconds: null,
        performance_score: currentSetData.performance_score,
        category: exercise.category.toLowerCase(),
        date_key: new Date().toISOString().split('T')[0],
        is_extra_work: isExtraWork,
      };

      console.log("Attempting to save training log:", logData);

      const { error } = await supabase
        .from('training_log_sets')
        .upsert(logData, { 
          onConflict: 'user_id,exercise_id,phase,week,day_of_week',
          ignoreDuplicates: false
        });

      if (error) {
          console.error('Supabase UPSERT Error:', error);
          throw error;
      }

      toast({ title: "Progress Saved!", description: `Log for Week ${selectedWeek} saved successfully.`, variant: 'success' });
      
      if (showConfetti) {
        setRunConfetti(true);
        setTimeout(() => setRunConfetti(false), 3000);
      }

      setCurrentSetData(initialSetData()); 
      triggerAbilityScoreRefresh();
      triggerWeeklyProgressRefresh();
      if (showHistory) loadHistory();

    } catch (error) {
      console.error('Detailed Save Error:', error);
      
      if (error.code === '42501') {
          toast({ 
              title: "Permission Denied", 
              description: "You do not have permission to save this log. Please check your account status.", 
              variant: "destructive" 
          });
      } else {
          toast({ 
              title: "Error Saving Progress", 
              description: error.message || "Failed to save data. Please try again.", 
              variant: "destructive" 
          });
      }
    } finally {
      setSaving(false);
    }
  };
  
  const handleWatchVideo = () => {
    if (exercise.videoUrl) {
      openVideoModal(exercise.name, exercise.videoUrl, exercise.posterUrl);
    } else {
      toast({ title: "Video Not Available", description: "No demo video available.", variant: "destructive" });
    }
  };

  const handleToggleHistory = () => {
    if (!showHistory) loadHistory();
    setShowHistory(!showHistory);
  };
  
  useEffect(() => {
    if (showHistory && isInitialized) loadHistory();
  }, [showHistory, loadHistory, isInitialized]);

  if (!isInitialized) {
    return <div className="rounded-[var(--frame-radius)] border-[var(--frame-width)] border-[var(--brand-magenta)] bg-card p-4 md:p-6 flex items-center justify-center min-h-[150px] md:min-h-[200px]"><Loader2 className="h-6 w-6 md:h-8 md:w-8 animate-spin text-primary" /></div>;
  }

  const resultLabel = exercise.type === 'time' ? 'Time (sec)' : exercise.type === 'distance' ? 'Distance (km)' : 'Reps';
  const resultPlaceholder = exercise.type === 'time' ? 'Enter seconds' : exercise.type === 'distance' ? 'Enter km' : 'Enter reps';
  const resultStep = exercise.type === 'time' ? '0.01' : exercise.type === 'distance' ? '0.1' : '1';

  return (
    <motion.div 
      className="p-3 md:p-6 border-[var(--frame-width)] border-[var(--brand-magenta)] rounded-[var(--frame-radius)] relative overflow-hidden flex flex-col gap-3 md:gap-4"
      style={{ backgroundColor: 'hsla(var(--ah-yellow) / 0.07)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      {runConfetti && <div className="confetti-container"><Confetti recycle={false} numberOfPieces={200} /></div>}

      {/* 1. Exercise Name & Category */}
      <div>
        <h3 className="text-lg md:text-xl font-semibold text-foreground">{exercise.name}</h3>
        <p className="text-xs md:text-sm text-muted-foreground capitalize">
          {exercise.category} {isExtraWork ? '' : 'Exercise'}
        </p>
      </div>

      {/* 2. Picture/Demo Video Image */}
      {imageUrl && !imageError && (
        <div className="w-full max-h-[200px] md:max-h-[400px] rounded-[10px] overflow-hidden border border-[var(--brand-magenta)]/20 shadow-sm bg-white/50 relative">
            <img 
                src={imageUrl} 
                alt={`${exercise.name} demonstration`} 
                className="w-full h-full object-contain mx-auto"
                onError={() => setImageError(true)}
            />
        </div>
      )}
      
      {imageUrl && imageError && (
        <div className="w-full h-[120px] md:h-[150px] rounded-[10px] overflow-hidden border border-dashed border-[var(--brand-magenta)]/30 bg-muted/50 flex flex-col items-center justify-center text-muted-foreground">
            <ImageOff className="h-6 w-6 md:h-8 md:w-8 mb-2 opacity-50" />
            <span className="text-[10px] md:text-xs">Image unavailable</span>
        </div>
      )}

      {/* 3. Watch Demo Video Button */}
      <Button 
        variant="default" 
        onClick={handleWatchVideo} 
        className="w-full flex items-center justify-center gap-2 bg-pink-500 hover:bg-pink-600 text-white shadow-md transition-colors py-1 md:py-2 h-9 md:h-11"
        disabled={!exercise.videoUrl}
      >
        <PlayCircle className="h-4 w-4 md:h-5 md:w-5" />
        <span className="font-semibold text-sm md:text-md">Watch Demo Video</span>
      </Button>

      {/* 4. Recommended Target (Collapsible inside component) */}
      <RecommendedTargets 
        phase={phase} 
        weekRange={weekRange} 
        exerciseName={exercise.name} 
      />

      {/* 5. Show Performance Tips (Collapsible) - MOVED HERE */}
      <div className="space-y-2">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => setShowPerformanceTips(!showPerformanceTips)} 
          className="w-full justify-between text-muted-foreground hover:text-foreground h-8 md:h-9 text-xs md:text-sm px-2 md:px-4 border border-dashed border-border/50 rounded-md"
        >
          <div className="flex items-center gap-1.5 md:gap-2">
            <Lightbulb className="h-3.5 w-3.5 md:h-4 md:w-4 text-amber-500" />
            <span>Show Performance Tips</span>
          </div>
          {showPerformanceTips ? <ChevronUp className="h-3.5 w-3.5 md:h-4 md:w-4" /> : <ChevronDown className="h-3.5 w-3.5 md:h-4 md:w-4" />}
        </Button>
        <AnimatePresence>
          {showPerformanceTips && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-1 md:mt-2 text-xs md:text-sm bg-muted p-3 md:p-4 rounded-[var(--frame-radius)] overflow-hidden">
              {exercise.coachingCues?.split('\n').map((cue, index) => <p key={index} className="mb-1 md:mb-1.5">• {cue}</p>)}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 6. Log Your Best Result Form */}
      <motion.div 
        className="p-3 md:p-4 border-[var(--frame-width)] border-[var(--brand-magenta)] rounded-[var(--frame-radius)] bg-background/50 space-y-2 md:space-y-3 relative"
        layout
      >
        <h4 className="text-sm md:text-md font-semibold text-primary mb-1 md:mb-2">Log Your Best Result</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
          <div>
            <label htmlFor={`result-${exercise.name}`} className="text-xs md:text-sm font-medium text-muted-foreground">{resultLabel}</label>
            <input
              id={`result-${exercise.name}`}
              type="number"
              value={currentSetData.result}
              onChange={(e) => handleInputChange('result', e.target.value)}
              className="w-full bg-background px-2 md:px-3 py-1.5 md:py-2 mt-1 border border-input rounded-md focus:ring-2 focus:ring-primary/50 outline-none text-sm md:text-base"
              min="0"
              step={resultStep}
              placeholder={resultPlaceholder}
            />
          </div>
          <div>
            <label htmlFor={`score-${exercise.name}`} className="text-xs md:text-sm font-medium text-muted-foreground">Performance Score</label>
            <Select
              value={currentSetData.performance_score ? currentSetData.performance_score.toString() : undefined}
              onValueChange={(value) => handleInputChange('performance_score', value)}
            >
              <SelectTrigger id={`score-${exercise.name}`} className="w-full mt-1 border-[2px] border-[var(--brand-magenta)] rounded-[12px] focus-visible:outline-none focus-visible:ring-0 focus-visible:shadow-[0_0_0_3px_var(--frame-focus)] h-8 md:h-10 text-sm md:text-base">
                <SelectValue placeholder="Select score" />
              </SelectTrigger>
              <SelectContent>
                {performanceScoreOptions.map(option => (
                  <SelectItem key={option.value} value={option.value.toString()} className="text-sm md:text-base">
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <p className="text-[10px] md:text-xs text-muted-foreground text-center pt-1 md:pt-2">
          Do at least 3 sets per session, but only log your highest (best) result above.
        </p>
      </motion.div>

      {/* 7. Save Progress Button */}
      <div className="flex justify-end mt-1 md:mt-2">
        <Button onClick={handleSave} disabled={saving || !selectedWeek || !selectedDay} className="w-full sm:w-auto bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white shadow-lg h-8 md:h-10 text-sm md:text-base">
          {saving ? <><Loader2 className="mr-1.5 h-3 w-3 md:h-4 md:w-4 animate-spin" />Saving...</> : <><Save className="mr-1.5 h-3 w-3 md:h-4 md:w-4" />Save Progress</>}
        </Button>
      </div>
      
      {/* 8. View History (Collapsible) - KEPT AT BOTTOM */}
      <div className="space-y-2 pt-3 md:pt-4 border-t border-border mt-1 md:mt-2">
        <Button variant="ghost" size="sm" onClick={handleToggleHistory} className="w-full justify-between text-muted-foreground hover:text-foreground h-8 md:h-9 text-xs md:text-sm px-2 md:px-4">
          <div className="flex items-center gap-1.5 md:gap-2"><History className="h-3.5 w-3.5 md:h-4 md:w-4" /><span>View History</span></div>
          {showHistory ? <ChevronUp className="h-3.5 w-3.5 md:h-4 md:w-4" /> : <ChevronDown className="h-3.5 w-3.5 md:h-4 md:w-4" />}
        </Button>
        <AnimatePresence>
        {showHistory && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-1 md:mt-2 space-y-2 md:space-y-3 max-h-64 md:max-h-96 overflow-y-auto bg-background/30 p-2 md:p-3 rounded-[var(--frame-radius)] shadow-inner">
            {loadingHistory ? <div className="flex justify-center p-3 md:p-4"><Loader2 className="h-5 w-5 md:h-6 md:w-6 animate-spin text-primary" /></div>
              : historyEntries.length > 0 ? historyEntries.map((entry, index) => (
                <div key={entry.id || index} className="bg-muted/70 p-2.5 md:p-3 rounded-[var(--frame-radius)] space-y-1.5 md:space-y-2 border-[var(--frame-width)] border-[var(--brand-magenta)] shadow-sm">
                  <p className="text-xs md:text-sm font-semibold text-primary">📅 Week {entry.week} - {entry.day_of_week}</p>
                  <div className="text-[11px] md:text-xs pl-1.5 md:pl-2 text-foreground/80">
                    <strong>Best Result:</strong> 
                    {entry.time_seconds !== null && exercise.type !== 'distance' ? ` ${entry.time_seconds}s` : ''}
                    {entry.time_seconds !== null && exercise.type === 'distance' ? ` ${entry.time_seconds}km` : ''}
                    {entry.reps !== null ? ` ${entry.reps} reps` : ''}
                    {entry.performance_score !== null ? `, Score: ${getPerformanceScoreLabel(entry.performance_score)}` : ', Score: N/A'}
                  </div>
                </div>
              ))
              : <p className="text-[11px] md:text-sm text-muted-foreground text-center py-2">No results logged for this exercise yet.</p>
            }
          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default TrainingLogEntry;