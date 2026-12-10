import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/customSupabaseClient';
import AssessmentEntry from '@/components/AssessmentEntry';
import LockedPhaseAssessmentCard from '@/components/LockedPhaseAssessmentCard';
import { coachingInstructions, phaseAssessments } from '@/lib/assessment-data';
import { getLevelAndColorForTest } from '@/lib/assessmentUtils';
import ProtectedSubscriptionRoute from '@/components/auth/ProtectedSubscriptionRoute';
import { handleSessionError } from '@/lib/sessionErrorHandler';
import { useNavigate } from 'react-router-dom';
import { usePhaseTimelock } from '@/hooks/usePhaseTimelock';
import { format } from 'date-fns';
import { generatePhase3Certificate } from '@/lib/generateCertificateWithOverlay';

const phaseNames = {
  1: "Phase 1",
  2: "Phase 2",
  3: "Phase 3"
};

const phaseFullNames = {
  1: "Phase 1 – Harnessing Power",
  2: "Phase 2 – Controlling Power",
  3: "Phase 3 – Unleashing Power"
};

const parseTimeToSeconds = timeString => {
  if (typeof timeString === 'number') return timeString;
  if (typeof timeString !== 'string' || !timeString.includes(':')) return parseFloat(timeString);

  const parts = timeString.split(':');
  if (parts.length === 2) {
    const minutes = parseInt(parts[0], 10);
    const seconds = parseInt(parts[1], 10);
    if (!isNaN(minutes) && !isNaN(seconds)) {
      return minutes * 60 + seconds;
    }
  }
  return NaN;
};

const Assessments = ({ onMedalTierAchieved }) => {
  const [selectedPhase, setSelectedPhase] = useState(1);
  const [loadingAttempts, setLoadingAttempts] = useState(true);
  const [showInstructions, setShowInstructions] = useState({});
  const [showCongratulations, setShowCongratulations] = useState(false);
  
  const { toast } = useToast();
  const { user, profile, triggerAssessmentRefresh, clearInvalidSession } = useAuth();
  const navigate = useNavigate();
  const [attempts, setAttempts] = useState({});
  const [bestResults, setBestResults] = useState({});

  // Use the timelock hook
  const { unlockedPhases, phaseUnlockDates, countdowns, isLoading: loadingTimelock } = usePhaseTimelock();

  const toggleInstructions = assessmentName => {
    setShowInstructions(prev => ({
      ...prev,
      [assessmentName]: !prev[assessmentName]
    }));
  };

  const handleAttemptSaved = useCallback((assessmentName, attemptValues) => {
    const previousBest = bestResults[assessmentName];
    const validAttempts = attemptValues.filter(v => {
      if (assessmentName === '2.4km Run' && typeof v === 'string' && v.includes(':')) return true;
      return !isNaN(parseFloat(v));
    });
    setAttempts(prev => ({
      ...prev,
      [assessmentName]: validAttempts
    }));
    const assessmentList = phaseAssessments[selectedPhase] || [];
    const assessment = assessmentList.find(a => a.name === assessmentName);
    if (assessment && validAttempts.length > 0) {
      let bestResultValue;
      const criteria = phaseAssessments[selectedPhase].find(item => item.name === assessmentName);
      const isInverse = criteria?.inverse || criteria?.type === 'time' && !['Wall Sit', 'Plank', 'Single Leg Hold (Right Eyes Closed)', 'Single Leg Hold (Left Eyes Closed)'].includes(criteria.name);
      const numericAttempts = validAttempts.map(v => {
        if (assessment.name === '2.4km Run' && typeof v === 'string' && v.includes(':')) {
          return parseTimeToSeconds(v);
        }
        return parseFloat(v);
      }).filter(n => !isNaN(n));
      if (numericAttempts.length > 0) {
        let bestNumericResult;
        if (isInverse) {
          bestNumericResult = Math.min(...numericAttempts);
        } else {
          bestNumericResult = Math.max(...numericAttempts);
        }
        const originalBestAttempt = validAttempts.find(v => {
          const vNumeric = assessment.name === '2.4km Run' && typeof v === 'string' && v.includes(':') ? parseTimeToSeconds(v) : parseFloat(v);
          return vNumeric === bestNumericResult;
        });
        bestResultValue = originalBestAttempt;
      } else if (assessment.name === '2.4km Run' && validAttempts.length > 0 && typeof validAttempts[0] === 'string') {
        bestResultValue = validAttempts[0];
      }
      if (bestResultValue !== undefined) {
        const previousLevelData = getLevelAndColorForTest(assessmentName, previousBest);
        const newLevelData = getLevelAndColorForTest(assessmentName, bestResultValue);
        if (newLevelData.level !== previousLevelData.level && newLevelData.numericLevel > previousLevelData.numericLevel) {
          if (onMedalTierAchieved) {
            onMedalTierAchieved(newLevelData.level);
          }
        }
        setBestResults(prev => ({
          ...prev,
          [assessmentName]: bestResultValue
        }));
      }
    } else if (assessment && validAttempts.length === 0) {
      setBestResults(prev => {
        const newState = { ...prev };
        delete newState[assessmentName];
        return newState;
      });
    }
  }, [selectedPhase, bestResults, onMedalTierAchieved]);

  const loadAllAttemptsForPhase = useCallback(async (phase, userProfile) => {
    if (!user) {
        setLoadingAttempts(false);
        return;
    }
    setLoadingAttempts(true);
    setAttempts({});
    setBestResults({});
    
    const isPhaseCompleted = userProfile?.completed_phases?.includes(phase);
    setShowCongratulations(isPhaseCompleted);

    try {
        const currentPhaseAssessmentMeta = phaseAssessments[phase] || [];
        if (currentPhaseAssessmentMeta.length === 0) {
            setLoadingAttempts(false);
            return;
        }
        const currentPhaseAssessmentNames = currentPhaseAssessmentMeta.map(a => a.name);
        const { data, error } = await supabase.from('assessment_attempts')
            .select('assessment_name, score')
            .eq('user_id', user.id)
            .eq('phase', phase)
            .in('assessment_name', currentPhaseAssessmentNames);

        if (error) throw error;
        const newAttempts = {};
        const newBestResults = {};
        currentPhaseAssessmentNames.forEach(name => {
            const assessmentAttemptsRaw = data.filter(d => d.assessment_name === name).map(d => d.score);
            const processedAttempts = assessmentAttemptsRaw.map(scoreStr => {
                if (name === '2.4km Run' && typeof scoreStr === 'string' && scoreStr.includes(':')) {
                    return scoreStr;
                }
                const num = parseFloat(scoreStr);
                return isNaN(num) ? scoreStr : num;
            });

            newAttempts[name] = processedAttempts;

            const assessmentMeta = currentPhaseAssessmentMeta.find(a => a.name === name);
            if (assessmentMeta && processedAttempts.length > 0) {
                let best;
                const criteria = phaseAssessments[phase].find(item => item.name === name);
                const isInverse = criteria?.inverse || criteria?.type === 'time' && !['Wall Sit', 'Plank', 'Single Leg Hold (Right Eyes Closed)', 'Single Leg Hold (Left Eyes Closed)'].includes(criteria.name);

                const numericAttemptsForCalc = processedAttempts.map(v => {
                    if (name === '2.4km Run' && typeof v === 'string' && v.includes(':')) {
                        return parseTimeToSeconds(v);
                    }
                    return parseFloat(v);
                }).filter(n => !isNaN(n));

                if (numericAttemptsForCalc.length > 0) {
                    let bestNumericVal = isInverse ? Math.min(...numericAttemptsForCalc) : Math.max(...numericAttemptsForCalc);
                    best = processedAttempts.find(v => {
                        const vNumeric = name === '2.4km Run' && typeof v === 'string' && v.includes(':') ? parseTimeToSeconds(v) : parseFloat(v);
                        return vNumeric === bestNumericVal;
                    });
                }
                if (best !== undefined) newBestResults[name] = best;
            }
        });
        setAttempts(newAttempts);
        setBestResults(newBestResults);
    } catch (error) {
        console.error('Error loading phase attempts:', error);
        if (handleSessionError(error, navigate, clearInvalidSession)) {
            return;
        }
        toast({
            title: "Error",
            description: "Could not load attempts for this phase.",
            variant: "destructive"
        });
    } finally {
        setLoadingAttempts(false);
    }
  }, [user, toast, navigate, clearInvalidSession]);

  useEffect(() => {
    if (user && profile && !loadingTimelock) {
      // Only load attempts if the selected phase is unlocked
      if (unlockedPhases[selectedPhase]) {
        loadAllAttemptsForPhase(selectedPhase, profile);
      } else {
        setLoadingAttempts(false);
      }
    } else {
        setLoadingAttempts(false);
    }
  }, [selectedPhase, loadAllAttemptsForPhase, user, profile, loadingTimelock, unlockedPhases]);

  const handleSubmitAssessments = async () => {
    setLoadingAttempts(true);
    try {
        const currentPhaseAssessmentsMeta = phaseAssessments[selectedPhase];
        const missingAssessments = currentPhaseAssessmentsMeta.filter(assessment => bestResults[assessment.name] === undefined || (typeof bestResults[assessment.name] !== 'string' && isNaN(parseFloat(bestResults[assessment.name]))));

        if (missingAssessments.length > 0) {
            const missingNames = missingAssessments.map(a => a.name).join(', ');
            throw new Error(`Please complete all assessments before submitting. Missing: ${missingNames}`);
        }
        
        const assessmentsToInsert = [];

        for (const assessmentName in bestResults) {
            if (Object.hasOwnProperty.call(bestResults, assessmentName)) {
                if (!currentPhaseAssessmentsMeta.some(a => a.name === assessmentName)) continue;
                const score = bestResults[assessmentName];
                const { level: medal_tier } = getLevelAndColorForTest(assessmentName, score);
                
                const { data: existing, error: selectError } = await supabase
                    .from('assessment_attempts')
                    .select('id')
                    .eq('user_id', user.id)
                    .eq('phase', selectedPhase)
                    .eq('assessment_name', assessmentName)
                    .limit(1);
                if (selectError) throw selectError;

                if (existing && existing.length > 0) {
                    const { error: updateError } = await supabase
                        .from('assessment_attempts')
                        .update({ score: String(score), medal_tier, created_at: new Date().toISOString() })
                        .eq('id', existing[0].id);
                    if (updateError) throw updateError;
                } else {
                    const { error: insertError } = await supabase
                        .from('assessment_attempts')
                        .insert({ user_id: user.id, phase: selectedPhase, assessment_name: assessmentName, score: String(score), medal_tier });
                    if (insertError) throw insertError;
                }

                let numericScore;
                if (typeof score === 'string' && score.includes(':')) {
                    numericScore = parseTimeToSeconds(score);
                } else {
                    numericScore = parseFloat(score);
                }

                if (!isNaN(numericScore)) {
                    assessmentsToInsert.push({
                        user_id: user.id,
                        phase: selectedPhase,
                        assessment_name: assessmentName,
                        score: numericScore,
                        completed_at: new Date().toISOString()
                    });
                }
            }
        }
        
        const { error: deleteError } = await supabase
            .from('assessments')
            .delete()
            .eq('user_id', user.id)
            .eq('phase', selectedPhase);
            
        if (deleteError) {
             console.warn("Could not clear old assessments, appending new ones.", deleteError);
        }

        if (assessmentsToInsert.length > 0) {
            const { error: batchInsertError } = await supabase
                .from('assessments')
                .insert(assessmentsToInsert);
            
            if (batchInsertError) throw batchInsertError;
        }

        const allScores = Object.keys(bestResults)
            .filter(name => currentPhaseAssessmentsMeta.some(a => a.name === name))
            .map(name => getLevelAndColorForTest(name, bestResults[name]));
        const highestMedalTier = allScores.reduce((highest, current) => {
            const tiers = ['Bronze', 'Silver', 'Gold', 'Platinum'];
            return tiers.indexOf(current.level) > tiers.indexOf(highest) ? current.level : highest;
        }, 'Bronze');
        
        const { error: profileUpdateError } = await supabase
            .from('profiles')
            .update({ medal_tier: highestMedalTier, updated_at: new Date().toISOString() })
            .eq('id', user.id);
        if (profileUpdateError) throw profileUpdateError;

        const { error: markPhaseError } = await supabase.rpc('mark_phase_as_completed', {
            p_user_id: user.id,
            p_phase_to_complete: selectedPhase
        });
        if (markPhaseError) throw markPhaseError;
        
        await triggerAssessmentRefresh();
        setShowCongratulations(true);

        toast({
            title: "Success!",
            description: "Assessment results submitted successfully! Your certificate is now unlocked."
        });

        // Trigger Phase 3 Certificate download upon completion
        if (selectedPhase === 3) {
            const currentDate = format(new Date(), 'MMMM d, yyyy');
            const playerName = profile?.full_name || 'Athletic Hero';
            try {
                await generatePhase3Certificate(playerName, highestMedalTier, currentDate);
                toast({
                    title: "Certificate Generated",
                    description: "Your Phase 3 Certificate has been downloaded automatically.",
                    variant: "default"
                });
            } catch (certError) {
                console.error("Failed to auto-generate Phase 3 certificate:", certError);
                // Non-blocking error, just notify the user
            }
        }

    } catch (error) {
        console.error("Submission error:", error);
        if (handleSessionError(error, navigate, clearInvalidSession)) {
            return;
        }
        toast({
            title: "Submission Failed",
            description: error.message,
            variant: "destructive"
        });
    } finally {
        setLoadingAttempts(false);
    }
  };

  const currentAssessmentsForPhase = phaseAssessments[selectedPhase] || [];
  const isSelectedPhaseLocked = !unlockedPhases[selectedPhase];
  const globalLoading = loadingTimelock;

  return (
    <ProtectedSubscriptionRoute>
      <div className="space-y-8 p-4 md:p-6 max-w-5xl mx-auto">
        <div className="flex flex-col text-center space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Assessment (Test Yourself)</h1>
          <p className="text-sm text-muted-foreground">Use the targets from the Levels page to record your best results.</p>
        </div>
        
        {globalLoading ? (
          <div className="flex justify-center items-center p-10">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            <div className="flex flex-wrap justify-center items-center gap-3 w-full my-6 bg-slate-50 dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800 shadow-inner">
              {[1, 2, 3].map(phase => {
                const isLocked = !unlockedPhases[phase];
                const isSelected = selectedPhase === phase;

                return (
                  <Button 
                    key={phase} 
                    variant={isSelected ? 'default' : 'outline'} 
                    disabled={isLocked && !isSelected}
                    onClick={() => {
                      if (!isLocked && selectedPhase !== phase) {
                        setSelectedPhase(phase);
                      } else if (isLocked) {
                         setSelectedPhase(phase); // allow selecting to see the locked card
                      }
                    }} 
                    className={`relative text-xs sm:text-sm px-4 py-2 min-w-[140px] transition-all duration-300 ${
                      isSelected ? 'shadow-md scale-105 z-10' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                    } ${isLocked && !isSelected ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    {isLocked && (
                      <Lock className="w-3.5 h-3.5 mr-2 text-slate-400" />
                    )}
                    {phaseNames[phase]}
                    {isSelected && (
                      <motion.div
                        layoutId="activeTab"
                        className="absolute inset-0 rounded-md bg-primary/10 dark:bg-primary/20 pointer-events-none"
                        initial={false}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      />
                    )}
                  </Button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              {isSelectedPhaseLocked ? (
                <motion.div
                  key={`locked-${selectedPhase}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <LockedPhaseAssessmentCard 
                    phaseName={phaseFullNames[selectedPhase]}
                    countdown={countdowns[selectedPhase]}
                    unlockedAt={phaseUnlockDates[selectedPhase]}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key={`unlocked-${selectedPhase}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-6"
                >
                  {showCongratulations ? (
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }} 
                      animate={{ opacity: 1, y: 0 }} 
                      className="rounded-lg border-2 border-primary bg-green-50/10 p-8 text-center"
                    >
                      <h2 className="text-2xl font-bold text-green-600 mb-4">
                        Congratulations! 🎉
                      </h2>
                      <p className="text-muted-foreground mb-6">
                        You've completed all {phaseFullNames[selectedPhase]} assessments. You can now download your certificate from your profile page.
                      </p>
                    </motion.div>
                  ) : (
                    <div className="grid gap-6">
                      {loadingAttempts && currentAssessmentsForPhase.length > 0 && (
                        <div className="flex justify-center items-center col-span-full p-10">
                          <Loader2 className="h-12 w-12 animate-spin text-primary" />
                        </div>
                      )}
                      {!loadingAttempts && currentAssessmentsForPhase.map((assessment, index) => (
                        <motion.div 
                          key={`${selectedPhase}-${assessment.name}`} 
                          initial={{ opacity: 0, y: 20 }} 
                          animate={{ opacity: 1, y: 0 }} 
                          transition={{ delay: index * 0.1 }} 
                          className="rounded-lg border border-border bg-card p-6 shadow-sm"
                        >
                          <AssessmentEntry 
                            assessment={assessment} 
                            phase={selectedPhase} 
                            showInstructions={showInstructions} 
                            toggleInstructions={toggleInstructions} 
                            onAttemptSaved={handleAttemptSaved} 
                            attempts={attempts} 
                            bestResults={bestResults} 
                            instructions={coachingInstructions[selectedPhase]?.[assessment.name]} 
                          />
                        </motion.div>
                      ))}
                      {!loadingAttempts && currentAssessmentsForPhase.length === 0 && (
                        <p className="text-muted-foreground text-center col-span-full p-10">No assessments defined for this phase.</p>
                      )}
                    </div>
                  )}

                  {!showCongratulations && currentAssessmentsForPhase.length > 0 && !loadingAttempts && (
                    <div className="flex justify-end mt-8 border-t border-border pt-6">
                      <Button 
                        onClick={handleSubmitAssessments} 
                        disabled={loadingAttempts || Object.keys(bestResults).filter(key => currentAssessmentsForPhase.some(a => a.name === key)).length < currentAssessmentsForPhase.length} 
                        size="lg"
                        className="w-full sm:w-auto px-8"
                      >
                        {loadingAttempts && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Submit {phaseNames[selectedPhase]} Results
                      </Button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>
    </ProtectedSubscriptionRoute>
  );
};
export default Assessments;