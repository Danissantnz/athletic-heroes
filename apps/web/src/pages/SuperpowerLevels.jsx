import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Info, AlertTriangle } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import ProtectedSubscriptionRoute from '@/components/auth/ProtectedSubscriptionRoute';
import { usePhaseTimelock } from '@/hooks/usePhaseTimelock';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const SuperpowerLevels = () => {
  const timelockData = usePhaseTimelock() || {};
  const { 
    unlockedPhases = {}, 
    isLoading = false 
  } = timelockData;
  
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!isLoading && !unlockedPhases) {
      setHasError(true);
    }
  }, [isLoading, unlockedPhases]);
  
  const tooltipTexts = {
    'Single Leg Hold (s)': 'Stand on one leg with your hands on your hips and eyes closed; record how long you can maintain balance.',
    'Wall Sit (s)': 'Place your back flat against a wall, lower into a squat (knees at 90°), and hold the position as long as possible.',
    'Plank (s)': 'Hold a forearm plank with a straight body line, engaging your core, for as long as possible.',
    'Push-Ups (1 min)': 'Perform as many quality push-ups as possible in 60 seconds.',
    '10m Sprint (s)': 'Sprint 10 meters as fast as possible; record your fastest time.',
    'Skipping (1-Minute Test)': 'Do as many quality skips as possible in 60 seconds.',
    'Double Skips in a Row (Phase 2 Assessment)': 'Use a jump rope and perform continuous double skips (rope passes under twice per jump). Count and record the highest number of successful consecutive double skips.',
    '5-0-5 Sprint (s)': 'Sprint 5 meters, decelerate, turn, and sprint back; record your fastest time.',
    '2.4km Run (min:sec)': 'Run 2.4 kilometers at maximum effort; record your total time.',
    'Forward Fold': 'Bend forward reaching toward your feet; record the time you can hold the position.',
    'Middle Split': 'Slide legs apart as far as possible while keeping your torso upright.',
    'All-Round Flexibility': 'Assess personal difficulty across various flexibility exercises.'
  };

  const levelsData = [
    { test: 'Single Leg Hold (s)', category: 'Holds', bronze: '0–10', silver: '11–19', gold: '20–29', platinum: '30+' },
    { test: 'Wall Sit (s)', category: 'Holds', bronze: '0–45', silver: '46–90', gold: '91–179', platinum: '180+' },
    { test: 'Plank (s)', category: 'Holds', bronze: '0–45', silver: '46–90', gold: '91–179', platinum: '180+' },
    { test: '10m Sprint (s)', category: 'Timed Runs', bronze: '>2.5', silver: '2.0–2.4', gold: '1.71–1.99', platinum: '≤1.70' },
    { test: '5-0-5 Sprint (s)', category: 'Timed Runs', bronze: '>3.0', silver: '2.6–2.99', gold: '2.3–2.59', platinum: '≤2.29' },
    { test: '2.4km Run (min:sec)', category: 'Timed Runs', bronze: '>15:00', silver: '11:30–14:59', gold: '10:00–11:29', platinum: '≤9:59' },
    { test: 'Push-Ups (1 min)', category: '1-Minute Reps', bronze: '0–9', silver: '10–19', gold: '20–29', platinum: '30+' },
    { test: 'Skipping (1-Minute Test)', category: '1-Minute Reps', bronze: '0–100', silver: '101–139', gold: '140–160', platinum: '161+' },
    { test: 'Double Skips in a Row (Phase 2 Assessment)', category: 'Consecutive Reps', bronze: '1–9', silver: '10–19', gold: '20–29', platinum: '30+' },
    { test: 'Forward Fold', category: 'Flexibility Scores', bronze: '30s', silver: '60s', gold: '90s', platinum: '120+s' },
    { test: 'Middle Split', category: 'Flexibility Scores', bronze: 'Feet Within Arms', silver: 'Feet Outside Arms', gold: 'Almost flat', platinum: 'Full split' },
    { test: 'All-Round Flexibility', category: 'Flexibility Scores', bronze: 'Poor', silver: 'Moderate', gold: 'Good', platinum: 'Excellent' }
  ];

  const groupedLevels = levelsData.reduce((acc, level) => {
    if (!acc[level.category]) acc[level.category] = [];
    acc[level.category].push(level);
    return acc;
  }, {});

  const categoryOrder = ['Holds', 'Timed Runs', '1-Minute Reps', 'Consecutive Reps', 'Flexibility Scores'];

  if (hasError) {
    return (
      <div className="p-6 max-w-4xl mx-auto mt-10">
        <Alert variant="destructive" className="bg-red-950/50 border-red-900 text-red-200">
          <AlertTriangle className="h-5 w-5" />
          <AlertTitle className="text-lg font-bold">Data Access Error</AlertTitle>
          <AlertDescription className="text-red-300/90">
            We encountered an issue while loading your data. Please try refreshing the page or contact support if the problem persists.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <ProtectedSubscriptionRoute>
      <TooltipProvider>
        <div className="space-y-8 p-4 md:p-8 bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 min-h-screen text-gray-100">
          <motion.div
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="text-center mb-12"
          >
            <h1 className="text-4xl md:text-6xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-sky-400 via-white to-teal-400 mb-4 uppercase italic">
              Superpower Matrix
            </h1>
            <p className="text-lg text-sky-200/80 max-w-2xl mx-auto font-medium">
              Benchmark your performance against elite standards and track your athletic progression.
            </p>
          </motion.div>

          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-sky-500 to-teal-500 rounded-2xl blur opacity-20 group-hover:opacity-30 transition duration-1000"></div>
            <div className="relative overflow-x-auto shadow-2xl rounded-2xl ring-1 ring-white/10 bg-slate-900/60 backdrop-blur-xl">
              <table className="w-full min-w-[800px]">
                <thead>
                  <tr className="bg-white/5 border-b border-white/10">
                    <th className="px-8 py-6 text-left text-sm font-black uppercase tracking-[0.2em] text-sky-400">Benchmark Test</th>
                    <th className="px-6 py-6 text-center text-sm font-black uppercase tracking-[0.2em] text-orange-400">Bronze</th>
                    <th className="px-6 py-6 text-center text-sm font-black uppercase tracking-[0.2em] text-slate-300">Silver</th>
                    <th className="px-6 py-6 text-center text-sm font-black uppercase tracking-[0.2em] text-yellow-400">Gold</th>
                    <th className="px-6 py-6 text-center text-sm font-black uppercase tracking-[0.2em] text-cyan-300">Platinum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {categoryOrder.map(category => (
                    <React.Fragment key={category}>
                      {groupedLevels[category] && (
                        <tr>
                          <td colSpan="5" className="px-8 py-3 bg-white/5 text-sky-300/60 font-black text-[10px] uppercase tracking-[0.3em]">{category}</td>
                        </tr>
                      )}
                      {groupedLevels[category]?.map((level, index) => (
                        <motion.tr
                          key={level.test}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.03 + 0.3 }}
                          className="hover:bg-white/5 transition-colors duration-200"
                        >
                          <td className="px-8 py-5 font-semibold text-gray-100">
                            <div className="flex items-center gap-3">
                              <span className="text-sm md:text-base">{level.test}</span>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button className="text-sky-500/50 hover:text-sky-400 transition-all hover:scale-110">
                                    <Info size={18} />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent 
                                  side="right" 
                                  className="bg-slate-900 text-gray-100 border-sky-500/30 max-w-xs p-3 shadow-xl ring-1 ring-white/10"
                                >
                                  <p className="text-xs leading-relaxed">{tooltipTexts[level.test] || 'No specific instruction available.'}</p>
                                </TooltipContent>
                              </Tooltip>
                            </div>
                          </td>
                          <td className="px-6 py-5 text-center text-orange-200/70 font-mono text-sm">{level.bronze}</td>
                          <td className="px-6 py-5 text-center text-slate-300/70 font-mono text-sm">{level.silver}</td>
                          <td className="px-6 py-5 text-center text-yellow-200/70 font-mono text-sm">{level.gold}</td>
                          <td className="px-6 py-5 text-center text-cyan-200/70 font-mono text-sm font-bold">{level.platinum}</td>
                        </motion.tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </TooltipProvider>
    </ProtectedSubscriptionRoute>
  );
};

export default SuperpowerLevels;