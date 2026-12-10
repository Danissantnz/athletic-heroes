import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getExercises, getExtraWorkExercises } from '@/lib/training-data';
import TrainingLogEntry from '@/components/TrainingLogEntry';
import TrainingTips from '@/components/TrainingTips';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CalendarDays, ShieldCheck, Lock, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Badge } from '@/components/ui/badge';
import ProtectedSubscriptionRoute from '@/components/auth/ProtectedSubscriptionRoute';
import { usePhaseTimelock } from '@/hooks/usePhaseTimelock';
import LockedPhaseCard from '@/components/LockedPhaseCard';
import { cn } from '@/lib/utils';

const phaseNames = {
  "1": "Phase 1 – Harnessing Your Power",
  "2": "Phase 2 – Controlling Your Power",
  "3": "Phase 3 – Unleashing Your Power"
};

const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const getDayOfWeekString = (dayIndex) => {
  const adjustedIndex = dayIndex === 0 ? 6 : dayIndex - 1;
  return daysOfWeek[adjustedIndex];
};

const DaySelector = ({ selectedDay, onDayChange }) => {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 640);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (isMobile) {
    return (
      <Select value={selectedDay} onValueChange={onDayChange}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Select day" />
        </SelectTrigger>
        <SelectContent>
          {daysOfWeek.map((day) => (
            <SelectItem key={day} value={day}>{day}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {daysOfWeek.map((day) => (
        <Button
          key={day}
          variant={selectedDay === day ? 'default' : 'outline'}
          size="sm"
          onClick={() => onDayChange(day)}
          className={cn(
            "flex-grow sm:flex-grow-0 transition-all duration-200",
            selectedDay === day 
              ? "bg-ah-magenta hover:bg-ah-magenta/90 text-white shadow-md font-bold" 
              : "hover:bg-slate-100"
          )}
        >
          {day}
        </Button>
      ))}
    </div>
  );
};

const TrainingLog = ({ openVideoModal }) => {
  const { isAdmin } = useAuth();
  const { unlockedPhases, countdowns, phaseUnlockDates, isLoading: phaseLoading } = usePhaseTimelock();
  const { toast } = useToast();

  const [selectedPhase, setSelectedPhase] = useState("1");
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [selectedDay, setSelectedDay] = useState(null);
  const [weekRange, setWeekRange] = useState('1-4');
  
  useEffect(() => {
    const today = new Date();
    setSelectedDay(getDayOfWeekString(today.getDay()));
  }, []);

  const handlePhaseChange = (phase) => {
    setSelectedPhase(phase);
    setWeekRange('1-4');
    setSelectedWeek(1);
  };

  const handleWeekRangeChange = (newRange) => {
    setWeekRange(newRange);
    setSelectedWeek(newRange === '1-4' ? 1 : 5);
  };

  const exercisesForPhase = useMemo(() => getExercises(selectedPhase, weekRange), [selectedPhase, weekRange]);
  const extraWorkExercises = useMemo(() => getExtraWorkExercises(selectedPhase, weekRange), [selectedPhase, weekRange]);

  const renderTab = (phaseNum, label) => {
    const pKey = `phase${phaseNum}`;
    const isLocked = !isAdmin && !unlockedPhases[pKey];

    const innerClass = "py-2 sm:py-3 text-xs sm:text-sm whitespace-nowrap flex items-center justify-center gap-1.5 transition-all duration-200";
    const normalClass = cn("flex-shrink-0 m-1 data-[state=active]:bg-ah-magenta data-[state=active]:text-white data-[state=active]:shadow-lg", innerClass);
    const lockedClass = cn("flex-shrink-0 m-1 text-slate-400 bg-slate-100/50", innerClass);

    return (
      <TabsTrigger 
        value={String(phaseNum)} 
        className={isLocked ? lockedClass : normalClass}
      >
        {label}
        {isLocked && <Lock className="w-3.5 h-3.5 opacity-70" />}
      </TabsTrigger>
    );
  };

  const renderPhaseContent = (phase) => {
    const pKey = `phase${phase}`;
    const isLocked = !isAdmin && !unlockedPhases[pKey];

    if (isLocked) {
      const descriptions = {
        2: "Track your explosive power and dynamic movement progress in Phase 2.",
        3: "Log your elite performance metrics and advanced technique achievements."
      };
      
      return (
        <div className="py-8">
          <LockedPhaseCard 
            phaseName={`Phase ${phase} Log`}
            description={descriptions[phase]}
            countdown={countdowns[pKey]}
            unlockedAt={phaseUnlockDates[pKey]}
          />
        </div>
      );
    }

    return (
      <div className="space-y-8 animate-in fade-in duration-300">
        <div className="space-y-4 bg-card border rounded-lg p-4 sm:p-6 shadow-sm">
          <div className="flex justify-between items-center">
             <h2 className="text-xl font-semibold text-primary">{phaseNames[phase]}</h2>
             {isAdmin && (
               <div className="flex items-center text-xs text-amber-500 bg-amber-500/10 px-2 py-1 rounded">
                 <ShieldCheck className="w-3 h-3 mr-1" />
                 Admin View
               </div>
             )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:gap-4">
            <Button
              variant={weekRange === '1-4' ? 'default' : 'outline'}
              onClick={() => handleWeekRangeChange('1-4')}
              className={cn(
                "h-10 text-xs sm:text-sm transition-all duration-300",
                weekRange === '1-4' 
                  ? "bg-ah-magenta hover:bg-ah-magenta/90 text-white shadow-xl ring-2 ring-pink-500 ring-offset-2 scale-[1.02] font-bold" 
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              )}
            >
              Weeks 1–4
            </Button>
            <Button
              variant={weekRange === '5-8' ? 'default' : 'outline'}
              onClick={() => handleWeekRangeChange('5-8')}
              className={cn(
                "h-10 text-xs sm:text-sm transition-all duration-300",
                weekRange === '5-8' 
                  ? "bg-ah-magenta hover:bg-ah-magenta/90 text-white shadow-xl ring-2 ring-pink-500 ring-offset-2 scale-[1.02] font-bold" 
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              )}
            >
              Weeks 5–8
            </Button>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="w-full sm:w-1/2">
                  <label htmlFor="week-select" className="text-sm text-muted-foreground flex items-center mb-1">
                      <CalendarDays className="h-4 w-4 mr-2 text-sky-500"/>
                      Select Week:
                  </label>
                  <Select value={selectedWeek.toString()} onValueChange={(v) => setSelectedWeek(Number(v))}>
                    <SelectTrigger id="week-select" className="w-full border-2 focus:ring-2 focus:ring-ah-magenta">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {weekRange === '1-4' ? (
                        [1, 2, 3, 4].map(w => <SelectItem key={w} value={w.toString()}>Week {w}</SelectItem>)
                      ) : (
                        [5, 6, 7, 8].map(w => <SelectItem key={w} value={w.toString()}>Week {w}</SelectItem>)
                      )}
                    </SelectContent>
                  </Select>
              </div>
               <div className="w-full sm:w-1/2">
                  <p className="text-sm text-muted-foreground flex items-center mb-1">
                      <CalendarDays className="h-4 w-4 mr-2 text-sky-500"/>
                      Select Day:
                  </p>
                  <DaySelector selectedDay={selectedDay} onDayChange={setSelectedDay} />
               </div>
          </div>

          {selectedWeek && selectedDay && (
            <div className="mt-4 text-sm text-muted-foreground text-center bg-slate-50 py-2 rounded-full border border-slate-100">
              Logging for: <span className="font-bold text-ah-magenta">Week {selectedWeek} — {selectedDay}</span>
            </div>
          )}
        </div>

        <TrainingTips />

        <div className="space-y-6">
          {exercisesForPhase.map((exercise) => (
            <motion.div
              key={`${exercise.name}-${selectedWeek}-${selectedDay}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <TrainingLogEntry
                exercise={exercise}
                phase={parseInt(phase)}
                selectedWeek={selectedWeek}
                selectedDay={selectedDay}
                weekRange={weekRange}
                openVideoModal={openVideoModal}
                toast={toast}
                isExtraWork={false}
              />
            </motion.div>
          ))}
        </div>

        {extraWorkExercises.length > 0 && (
          <div className="mt-12 pt-8 border-t-2 border-dashed border-primary/50">
            <h2 className="text-2xl font-bold text-center mb-6 text-primary">Extra Work</h2>
            <div className="space-y-6">
              {extraWorkExercises.map((exercise) => (
                <motion.div
                  key={`extra-${exercise.name}-${selectedWeek}-${selectedDay}`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.1 }}
                >
                  <TrainingLogEntry
                    exercise={exercise}
                    phase={parseInt(phase)}
                    selectedWeek={selectedWeek}
                    selectedDay={selectedDay}
                    weekRange={weekRange}
                    openVideoModal={openVideoModal}
                    toast={toast}
                    isExtraWork={true}
                  />
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <ProtectedSubscriptionRoute>
      <div className="space-y-8 p-4 md:p-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground">Training Log</h1>
          {isAdmin && (
               <Badge variant="outline" className="border-amber-500 text-amber-500">
                  Admin Mode Active
               </Badge>
          )}
        </div>
        
        {phaseLoading ? (
           <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
           </div>
        ) : (
          <Tabs defaultValue="1" value={selectedPhase} onValueChange={handlePhaseChange}>
            <TabsList className="flex flex-wrap justify-center h-auto bg-slate-100 p-1.5 rounded-xl border border-slate-200">
              {renderTab(1, phaseNames["1"])}
              {renderTab(2, phaseNames["2"])}
              {renderTab(3, phaseNames["3"])}
            </TabsList>
            <TabsContent value="1" className="mt-6">{renderPhaseContent("1")}</TabsContent>
            <TabsContent value="2" className="mt-6">{renderPhaseContent("2")}</TabsContent>
            <TabsContent value="3" className="mt-6">{renderPhaseContent("3")}</TabsContent>
          </Tabs>
        )}
      </div>
    </ProtectedSubscriptionRoute>
  );
};

export default TrainingLog;