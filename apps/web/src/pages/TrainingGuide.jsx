import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { getExercises, getExtraWorkExercises } from '@/lib/training-data';
import { Button } from '@/components/ui/button';
import { Loader2, Dumbbell, Lock, AlertTriangle, Target } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { phase1Targets } from '@/lib/training-data/phase1-targets';
import { phase2Targets } from '@/lib/training-data/phase2-targets';
import { phase3Targets } from '@/lib/training-data/phase3-targets';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import ExerciseImageCard from '@/components/ExerciseImageCard';
import RecommendedTargets from '@/components/RecommendedTargets';
import ProtectedSubscriptionRoute from '@/components/auth/ProtectedSubscriptionRoute';
import { useSubscription } from '@/hooks/useSubscription';
import { usePhaseTimelock } from '@/hooks/usePhaseTimelock';
import LockedPhaseCard from '@/components/LockedPhaseCard';
import { cn } from '@/lib/utils';
import AbilityScores from '@/components/dashboard/AbilityScores';
import ErrorBoundary from '@/components/ErrorBoundary';

const PhaseContent = ({ phase, isActive, isLocked, countdown, unlockedAt }) => {
  const [exercisesW14, setExercisesW14] = useState([]);
  const [extraWorkW14, setExtraWorkW14] = useState([]);
  const [exercisesW58, setExercisesW58] = useState([]);
  const [extraWorkW58, setExtraWorkW58] = useState([]);

  useEffect(() => {
    if (!isActive || isLocked) return;
    
    setExercisesW14(getExercises(String(phase), '1-4'));
    setExtraWorkW14(getExtraWorkExercises(String(phase), '1-4'));
    setExercisesW58(getExercises(String(phase), '5-8'));
    setExtraWorkW58(getExtraWorkExercises(String(phase), '5-8'));
  }, [phase, isActive, isLocked]);

  if (!isActive) return null;

  if (isLocked) {
    const descriptions = {
      2: "Phase 2 focuses on translating your foundational strength into explosive power and dynamic movements.",
      3: "Phase 3 challenges you with advanced techniques to reach peak elite athletic performance."
    };
    return (
      <LockedPhaseCard 
        phaseName={`Phase ${phase}`}
        description={descriptions[phase]}
        countdown={countdown}
        unlockedAt={unlockedAt}
      />
    );
  }

  const getTargets = (p) => {
    if(p === 1) return phase1Targets;
    if(p === 2) return phase2Targets;
    if(p === 3) return phase3Targets;
    return {};
  }
  const phaseTargets = getTargets(phase);
  const targetsW14 = phaseTargets['Weeks 1-4'] || {};
  const targetsW58 = phaseTargets['Weeks 5-8'] || {};

  return (
    <motion.div
      key={phase}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className="space-y-8 mt-6"
    >
      <div>
        <h3 className="text-2xl font-bold text-primary mb-4">Weeks 1-4</h3>
        
        <Accordion type="single" collapsible className="w-full mb-6 bg-card border rounded-lg shadow-sm">
          <AccordionItem value="targets-1-4" className="border-b-0">
            <AccordionTrigger className="px-4 py-3 hover:no-underline data-[state=open]:border-b border-white/5">
              <div className="flex items-center gap-2 font-semibold text-primary">
                <Target className="w-5 h-5" />
                Recommended Targets (Weeks 1-4)
              </div>
            </AccordionTrigger>
            <AccordionContent className="p-4 bg-slate-950/20">
              <RecommendedTargets phase={phase} weekRange="1-4" />
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        <div className="space-y-6">
          <div>
            <h4 className="text-lg font-semibold text-foreground mb-3">Phase Exercises</h4>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {exercisesW14.map(ex => (
                <ExerciseImageCard key={`p${phase}-w14-phase-${ex.name}`} exercise={ex} targets={targetsW14[ex.name]} />
              ))}
            </div>
          </div>
          <div>
            <h4 className="text-lg font-semibold text-foreground mb-3">Extra Work — choose at least 1 drill</h4>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {extraWorkW14.map(ex => (
                <ExerciseImageCard key={`p${phase}-w14-extra-${ex.name}`} exercise={ex} targets={targetsW14[ex.name]} />
              ))}
            </div>
          </div>
        </div>
      </div>
      
      <div className="pt-8">
        <h3 className="text-2xl font-bold text-amber-500 mb-4">Weeks 5-8</h3>
        
        <Accordion type="single" collapsible className="w-full mb-6 bg-card border rounded-lg shadow-sm">
          <AccordionItem value="targets-5-8" className="border-b-0">
            <AccordionTrigger className="px-4 py-3 hover:no-underline data-[state=open]:border-b border-white/5">
              <div className="flex items-center gap-2 font-semibold text-amber-500">
                <Target className="w-5 h-5" />
                Recommended Targets (Weeks 5-8)
              </div>
            </AccordionTrigger>
            <AccordionContent className="p-4 bg-slate-950/20">
              <RecommendedTargets phase={phase} weekRange="5-8" />
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        <div className="space-y-6">
          <div>
            <h4 className="text-lg font-semibold text-foreground mb-3">Phase Exercises</h4>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {exercisesW58.map(ex => (
                <ExerciseImageCard key={`p${phase}-w58-phase-${ex.name}`} exercise={ex} targets={targetsW58[ex.name]} />
              ))}
            </div>
          </div>
          <div>
            <h4 className="text-lg font-semibold text-foreground mb-3">Extra Work — choose at least 1 drill</h4>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {extraWorkW58.map(ex => (
                <ExerciseImageCard key={`p${phase}-w58-extra-${ex.name}`} exercise={ex} targets={targetsW58[ex.name]} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};


const TrainingGuide = () => {
  const { isAdmin } = useAuth();
  const { refreshSubscription } = useSubscription();
  const { currentPhase, unlockedPhases, countdowns, phaseUnlockDates, isLoading: phaseLoading } = usePhaseTimelock();
  const [selectedPhase, setSelectedPhase] = useState('1');
  const [initialPhaseSet, setInitialPhaseSet] = useState(false);

  useEffect(() => {
    refreshSubscription();
  }, [refreshSubscription]);

  useEffect(() => {
    if (!phaseLoading && !initialPhaseSet) {
      let activePhase = String(currentPhase);
      if (!isAdmin && activePhase !== '1' && !unlockedPhases[`phase${activePhase}`]) {
        activePhase = '1';
      }
      setSelectedPhase(activePhase);
      setInitialPhaseSet(true);
    }
  }, [isAdmin, currentPhase, unlockedPhases, phaseLoading, initialPhaseSet]);

  const handlePhaseChange = (val) => {
    setSelectedPhase(val);
  };

  const renderTab = (phaseNum, label) => {
    const pKey = `phase${phaseNum}`;
    const isLocked = !isAdmin && !unlockedPhases[pKey];

    return (
      <TabsTrigger 
        value={String(phaseNum)} 
        className={cn(
          "w-full flex items-center justify-center gap-1.5 transition-all duration-200",
          isLocked && "text-slate-400 bg-slate-100/50 hover:bg-slate-100"
        )}
      >
        {label}
        {isLocked && <Lock className="w-3.5 h-3.5 opacity-70" />}
      </TabsTrigger>
    );
  };

  return (
    <ProtectedSubscriptionRoute>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="space-y-8 p-4 md:p-6"
      >
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground">Training Guide</h1>
        </div>

        {/* Ability Scores load completely independently from phases */}
        <div className="w-full max-w-5xl mx-auto space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-foreground">Current Superpower Levels</h2>
          </div>
          <ErrorBoundary 
            fallback={
              <div className="p-6 bg-destructive/10 border border-destructive/20 rounded-lg flex flex-col items-center justify-center text-center space-y-3">
                <AlertTriangle className="h-8 w-8 text-destructive" />
                <p className="text-sm font-medium text-destructive">We encountered an issue loading your ability scores.</p>
                <p className="text-xs text-muted-foreground">This section might be temporarily unavailable, but the rest of the guide works fine.</p>
              </div>
            }
          >
            <AbilityScores />
          </ErrorBoundary>
        </div>
        
        <div className="max-w-3xl mx-auto bg-card rounded-lg border">
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="how-to-use">
              <AccordionTrigger className="text-xl font-bold text-foreground p-6">
                How to Use This Guide
              </AccordionTrigger>
              <AccordionContent className="p-6 pt-0">
                <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                  <li>Follow the performance tips to do each exercise with great form.</li>
                  <li>Choose your Performance Score (1–4) in the Training Log based on how well you follow the tips.</li>
                  <li>Use the recommended target of each exercise based on your super ability level and feeling. If the recommended target felt too easy, you can push above to higher levels.</li>
                  <li>Each week complete all Phase Exercises, then pick at least one Extra Work drill and log your best set in the Training log.</li>
                  <li>Log each day you train per week (2-5 days recommended) and the dashboard will show your super power level based on the scores submitted.</li>
                  <li>After each phase (8 weeks), do the corresponding phase Assessment to check your super ability level.</li>
                  <li>You may re do phases to continue working on your performance, go at your own pace and enjoy the process.</li>
                </ul>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {phaseLoading ? (
           <div className="flex justify-center items-center py-12">
             <Loader2 className="h-8 w-8 animate-spin text-primary opacity-50" />
           </div>
        ) : (
          <Tabs value={selectedPhase} onValueChange={handlePhaseChange} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              {renderTab(1, "Phase 1")}
              {renderTab(2, "Phase 2")}
              {renderTab(3, "Phase 3")}
            </TabsList>
            
            <TabsContent value="1">
              <PhaseContent phase={1} isActive={selectedPhase === '1'} isLocked={false} />
            </TabsContent>
            
            <TabsContent value="2">
              <PhaseContent 
                phase={2} 
                isActive={selectedPhase === '2'} 
                isLocked={!isAdmin && !unlockedPhases.phase2}
                countdown={countdowns.phase2}
                unlockedAt={phaseUnlockDates.phase2}
              />
            </TabsContent>
            
            <TabsContent value="3">
              <PhaseContent 
                phase={3} 
                isActive={selectedPhase === '3'} 
                isLocked={!isAdmin && !unlockedPhases.phase3}
                countdown={countdowns.phase3}
                unlockedAt={phaseUnlockDates.phase3}
              />
            </TabsContent>
          </Tabs>
        )}

        <div className="text-center mt-8">
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link to="/training-log">
              <Dumbbell className="mr-2 h-5 w-5" />
              Go to Training Log
            </Link>
          </Button>
        </div>
      </motion.div>
    </ProtectedSubscriptionRoute>
  );
};

export default TrainingGuide;