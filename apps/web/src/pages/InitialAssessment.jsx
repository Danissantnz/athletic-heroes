import React, { useState, useEffect, useCallback } from 'react';
    import { useNavigate } from 'react-router-dom';
    import { supabase } from '@/lib/supabase';
    import { useAuth } from '@/contexts/AuthContext';
    import { Button } from '@/components/ui/button';
    import { useToast } from '@/components/ui/use-toast';
    import { Loader2, CheckCircle } from 'lucide-react';
    import { motion } from 'framer-motion';
    import { v4 as uuidv4 } from 'uuid';
    import AssessmentHeader from '@/components/initial-assessment/AssessmentHeader';
    import AssessmentTips from '@/components/initial-assessment/AssessmentTips';
    import AssessmentTestCard from '@/components/initial-assessment/AssessmentTestCard';
    import ConfirmationScreen from '@/components/initial-assessment/ConfirmationScreen';
    import { initialAssessmentTestsData, getNumericLevel, getLevelName, getMedalTier } from '@/lib/assessmentCalculations';

    const withRetry = async (fn, retries = 3, delay = 1000, operationName = 'Operation') => {
      let lastError;
      for (let i = 0; i < retries; i++) {
        try {
          return await fn();
        } catch (error) {
          lastError = error;
          console.error(`${operationName} attempt ${i + 1} failed. Retrying in ${delay}ms...`, {
            endpoint: error.response?.url,
            payload: error.config?.data,
            responseCode: error.response?.status,
            error: error.message
          });
          if (i < retries - 1) {
            await new Promise(res => setTimeout(res, delay * Math.pow(2, i)));
          }
        }
      }
      throw lastError;
    };

    const InitialAssessment = ({ onMedalTierAchieved, openVideoModal }) => {
      const { user, triggerAssessmentRefresh } = useAuth();
      const navigate = useNavigate();
      const { toast } = useToast();
      const [scores, setScores] = useState({});
      const [showConfirmation, setShowConfirmation] = useState(false);
      const [finalLevel, setFinalLevel] = useState('');
      const [loading, setLoading] = useState(true); 
      const [showTips, setShowTips] = useState({});
      const [calculating, setCalculating] = useState(false);
      const [isNavigating, setIsNavigating] = useState(false);

      const updateProfileInitialAssessmentStatus = async (calculatedLevelName, calculatedMedalTier) => {
        if (!user) return;
        
        const updatePayload = { 
          initial_assessment_completed_at: new Date().toISOString(),
          initial_assessment_completed: true,
          medal_tier: calculatedMedalTier
        };

        try {
          await withRetry(async () => {
            const { error } = await supabase
              .from('profiles')
              .update(updatePayload)
              .eq('id', user.id);
            if (error) throw error;
          }, 3, 1000, 'Update Profile');
          localStorage.setItem('ah_initial_assessment', 'true');
        } catch (error) {
          console.error('Final error updating profile after retries:', error);
          localStorage.setItem('ah_initial_assessment', 'true');
          toast({ 
            title: 'Sync Failed', 
            description: 'Could not save your level. We\'ll retry in the background.', 
            variant: 'destructive' 
          });
        }
      };

      const loadInitialScores = useCallback(async () => {
        if (!user) {
          setLoading(false);
          return;
        }
        setLoading(true);
        try {
          const { data, error } = await supabase
            .from('initial_assessments')
            .select('test_name, score')
            .eq('user_id', user.id);

          if (error) {
            console.error("Error loading initial scores:", error);
            toast({ title: 'Error Loading Scores', description: 'Could not load previous scores. Please start fresh.', variant: 'warning' });
            setScores({});
          } else if (data) {
            const loadedScores = {};
            data.forEach(item => {
              loadedScores[item.test_name] = item.score;
            });
            setScores(loadedScores);
          } else {
            setScores({});
          }
        } catch (err) {
          console.error("Catch block: Error loading initial scores:", err);
          toast({ title: 'Error Loading Scores', description: 'An unexpected error occurred. Please start fresh.', variant: 'warning' });
          setScores({});
        } finally {
          setLoading(false);
        }
      }, [user, toast]);

      useEffect(() => {
        loadInitialScores();
      }, [loadInitialScores]);

      const handleScoreChange = (testName, value) => {
        setScores(prev => ({ ...prev, [testName]: value }));
      };

      const toggleShowTips = (testName) => {
        setShowTips(prev => ({ ...prev, [testName]: !prev[testName] }));
      };

      const handleCalculateLevel = async () => {
        if (!user) return;

        const allScoresEntered = initialAssessmentTestsData.every(test => {
          const score = scores[test.name];
          return score !== undefined && score !== '' && !isNaN(parseFloat(score)) && parseFloat(score) >= 0;
        });

        if (!allScoresEntered) {
          toast({ title: 'Missing Scores', description: 'Please enter a valid score for all tests.', variant: 'destructive' });
          return;
        }
        
        setCalculating(true);

        try {
          // First, delete any existing initial assessment scores for the user to ensure a clean slate.
          const deleteOperations = initialAssessmentTestsData.map(test => 
            supabase
              .from('initial_assessments')
              .delete()
              .eq('user_id', user.id)
              .eq('test_name', test.name)
          );
          
          await Promise.allSettled(deleteOperations);
          
          // Then, insert the new scores with fresh UUIDs for each.
          const insertPayload = initialAssessmentTestsData.map(test => ({
            id: uuidv4(),
            user_id: user.id,
            test_name: test.name,
            score: parseFloat(scores[test.name]) || 0,
          }));

          await withRetry(async () => {
            const { error } = await supabase.from('initial_assessments').insert(insertPayload);
            if (error) throw error;
          }, 3, 1000, 'Save Assessment Scores');

          const numericLevels = initialAssessmentTestsData.map(test => 
            getNumericLevel(test.name, scores[test.name] || 0)
          );
          const averageNumericLevel = numericLevels.reduce((sum, level) => sum + level, 0) / numericLevels.length;
          const levelName = getLevelName(averageNumericLevel);
          const medalTier = getMedalTier(averageNumericLevel);
          setFinalLevel(medalTier);
          
          await updateProfileInitialAssessmentStatus(levelName, medalTier);
          
          if (onMedalTierAchieved) {
            onMedalTierAchieved(medalTier);
          }
          
          toast({ title: 'Success!', description: 'Your initial assessment is complete.' });
          setShowConfirmation(true);

        } catch (error) {
          console.error('Final error in handleCalculateLevel after retries:', error);
          toast({ title: 'Calculation Error', description: 'Could not save scores. Please try again.', variant: 'destructive' });
        } finally {
          setCalculating(false);
        }
      };

      const handleStartTraining = () => {
        if (isNavigating) return;
        setIsNavigating(true);
        triggerAssessmentRefresh();
        navigate('/training-log', { replace: true });
      };

      if (loading) {
        return (
          <div className="flex items-center justify-center min-h-screen bg-white text-slate-900 p-4">
            <Loader2 className="h-12 w-12 animate-spin text-sky-600" />
          </div>
        );
      }

      if (showConfirmation) {
        return (
          <ConfirmationScreen 
            finalLevel={finalLevel}
            onStartTraining={handleStartTraining}
            isNavigating={isNavigating}
          />
        );
      }

      return (
        <>
            <div className="min-h-screen bg-white text-slate-900 p-4 sm:p-8 flex flex-col items-center">
              <div className="w-full max-w-2xl">
                <AssessmentHeader />
                <AssessmentTips />
    
                <div className="space-y-8">
                  {initialAssessmentTestsData.map((test, index) => (
                    <AssessmentTestCard
                      key={test.name}
                      test={test}
                      score={scores[test.name]}
                      onScoreChange={handleScoreChange}
                      showTip={showTips[test.name]}
                      onToggleTip={toggleShowTips}
                      index={index}
                      openVideoModal={openVideoModal}
                    />
                  ))}
                </div>
                
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + initialAssessmentTestsData.length * 0.15 + 0.1 }}
                  className="mt-10 text-center"
                >
                  <Button
                    onClick={handleCalculateLevel}
                    disabled={calculating || loading}
                    className="bg-green-500 hover:bg-green-600 text-white text-lg px-10 py-3 rounded-lg shadow-lg"
                    size="lg"
                  >
                    {calculating ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <CheckCircle className="mr-2 h-5 w-5" /> }
                    Calculate My Level
                  </Button>
                </motion.div>
              </div>
            </div>
        </>
      );
    };

    export default InitialAssessment;