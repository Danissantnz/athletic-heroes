import React, { useRef, useState } from 'react';
import { Target, Loader2, AlertCircle, Award, ChevronDown, ChevronUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { phase1Targets } from '@/lib/training-data/phase1-targets';
import { phase2Targets } from '@/lib/training-data/phase2-targets';
import { phase3Targets } from '@/lib/training-data/phase3-targets';
import { motion, AnimatePresence } from 'framer-motion';

const getTierColor = (tier) => {
  if (!tier) return { text: 'text-white', bg: 'bg-primary/20', border: 'border-primary/40', icon: 'text-primary-foreground' };
  const t = String(tier).toLowerCase();
  
  if (t.includes('bronze')) return { 
    text: 'text-white', 
    bg: 'bg-[#5c3a1e]', 
    border: 'border-[#8b5a2b]', 
    icon: 'text-orange-300' 
  };
  
  if (t.includes('silver')) return { 
    text: 'text-white', 
    bg: 'bg-[#334155]', 
    border: 'border-[#64748b]', 
    icon: 'text-slate-200' 
  };
  
  if (t.includes('gold')) return { 
    text: 'text-white', 
    bg: 'bg-[#785c10]', 
    border: 'border-[#b8860b]', 
    icon: 'text-yellow-200' 
  };
  
  if (t.includes('platinum')) return { 
    text: 'text-white', 
    bg: 'bg-[#1e3a5f]', 
    border: 'border-[#3b82f6]', 
    icon: 'text-cyan-200' 
  };

  return { text: 'text-white', bg: 'bg-primary/20', border: 'border-primary/40', icon: 'text-white' };
};

/**
 * Clean strings to remove any parenthetical content like "(1)", "(Sets: 1)", etc.
 */
const stripParentheses = (str) => {
  if (!str) return "";
  return str.replace(/\s*\([^)]*\)\s*/g, "").trim();
};

const SingleExerciseTarget = ({ targetData }) => {
  const [isOpen, setIsOpen] = useState(true);
  const scrollRef = useRef(null);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = 150;
      scrollRef.current.scrollBy({ left: direction === 'left' ? -scrollAmount : scrollAmount, behavior: 'smooth' });
    }
  };

  if (!targetData) return null;

  if (typeof targetData === 'string') {
    return (
      <div className="bg-slate-900/40 p-2 md:p-3 rounded-lg border border-white/5 mb-3 md:mb-4">
        <div className="text-sm text-muted-foreground">{stripParentheses(targetData)}</div>
      </div>
    );
  }

  if (targetData.comingSoon) {
    return (
      <div className="bg-slate-900/40 p-2 md:p-3 rounded-lg border border-white/5 mb-3 md:mb-4">
        <div className="text-sm text-amber-500 font-medium">Coming Soon</div>
      </div>
    );
  }

  const tiers = Object.entries(targetData).filter(([tier]) => tier !== 'note' && tier !== 'comingSoon');

  return (
    <div className="bg-card/40 border border-white/10 rounded-lg overflow-hidden mb-3 md:mb-4">
      <Button 
        variant="ghost" 
        className="w-full flex items-center justify-between p-2 md:p-3 h-auto hover:bg-white/5 rounded-none"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-sky-400" />
          <span className="font-semibold text-sm text-foreground">Recommended Target</span>
        </div>
        {isOpen ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
      </Button>
      
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="p-2 md:p-3 pt-0 relative group">
              {targetData.note && (
                <div className="text-xs text-muted-foreground mb-2 md:mb-3 italic bg-black/20 p-2 rounded border border-white/5">
                  Note: {stripParentheses(targetData.note)}
                </div>
              )}
              
              <div className="relative flex items-center">
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="hidden md:flex absolute -left-2 z-10 w-6 h-6 rounded-full bg-background/80 border-white/10 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => scroll('left')}
                >
                  <ChevronLeft className="w-3 h-3" />
                </Button>
                
                <div 
                  ref={scrollRef}
                  className="flex flex-col md:flex-row gap-2 md:overflow-x-auto scrollbar-hide py-1 md:px-4 w-full md:snap-x md:snap-mandatory"
                  style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                >
                  {tiers.map(([tier, val]) => {
                    const colors = getTierColor(tier);
                    const label = stripParentheses(tier);
                    const cleanedVal = stripParentheses(String(val));
                    return (
                      <div 
                        key={tier} 
                        className={`flex-shrink-0 w-full md:w-32 md:snap-start flex flex-row md:flex-col items-center justify-between md:justify-center p-2 md:p-3 rounded-xl border-2 ${colors.bg} ${colors.border}`}
                      >
                        <div className="flex items-center gap-2 md:flex-col md:gap-0">
                          <Award className={`w-4 h-4 md:w-6 md:h-6 md:mb-2 ${colors.icon}`} />
                          <span className={`text-[10px] font-bold uppercase tracking-wider opacity-90 md:mb-1 ${colors.text}`}>{label}</span>
                        </div>
                        <span className={`text-sm md:text-base font-bold text-center leading-tight ${colors.text}`}>{cleanedVal}</span>
                      </div>
                    );
                  })}
                </div>

                <Button 
                  variant="outline" 
                  size="icon" 
                  className="hidden md:flex absolute -right-2 z-10 w-6 h-6 rounded-full bg-background/80 border-white/10 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => scroll('right')}
                >
                  <ChevronRight className="w-3 h-3" />
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const RecommendedTargets = ({ phase, weekRange, exerciseName }) => {
  if (!phase || !weekRange) {
    return (
      <div className="flex items-center justify-center p-4 md:p-6 text-muted-foreground">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        <span className="text-sm md:text-base">Loading targets...</span>
      </div>
    );
  }

  const getTargets = (p) => {
    if(p === 1 || p === '1') return phase1Targets;
    if(p === 2 || p === '2') return phase2Targets;
    if(p === 3 || p === '3') return phase3Targets;
    return {};
  };

  const phaseTargets = getTargets(phase);
  const targets = phaseTargets?.[`Weeks ${weekRange}`] ?? {};

  if (exerciseName) {
    const targetData = targets[exerciseName];
    if (!targetData) return null;
    return <SingleExerciseTarget targetData={targetData} />;
  }

  if (!targets || Object.keys(targets).length === 0) {
    return (
      <div className="text-sm text-muted-foreground p-4 md:p-6 flex flex-col items-center justify-center border border-dashed border-white/10 rounded-lg bg-card/50">
        <AlertCircle className="w-6 h-6 md:w-8 md:h-8 mb-2 md:mb-3 opacity-50 text-amber-500" />
        <p className="font-medium text-foreground">No Targets Found</p>
        <p className="opacity-80 mt-1 text-center">Recommended targets are not currently available for Phase {phase} - Weeks {weekRange}.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
      {Object.entries(targets).map(([exercise, targetData]) => {
        if (targetData === null || targetData === undefined) {
           return (
             <Card key={exercise} className="bg-card/20 border-white/5 shadow-sm overflow-hidden opacity-60">
                <div className="bg-slate-900/40 px-3 md:px-4 py-2 border-b border-white/5 flex items-center gap-2">
                  <Target className="w-4 h-4 text-sky-400/50" />
                  <h4 className="font-semibold text-xs md:text-sm text-foreground truncate" title={exercise}>{exercise}</h4>
                </div>
                <CardContent className="p-3 md:p-4">
                   <div className="text-[11px] md:text-xs text-muted-foreground bg-slate-900/30 p-2 md:p-3 rounded-md border border-white/5 text-center italic">
                      Targets pending evaluation
                   </div>
                </CardContent>
             </Card>
           );
        }

        return (
          <Card key={exercise} className="bg-card/40 border-white/5 shadow-sm overflow-hidden hover:bg-card/60 transition-colors">
            <div className="bg-slate-900/40 px-3 md:px-4 py-2 border-b border-white/5 flex items-center gap-2">
              <Target className="w-4 h-4 text-sky-400" />
              <h4 className="font-semibold text-xs md:text-sm text-foreground truncate" title={exercise}>{exercise}</h4>
            </div>
            <CardContent className="p-3 md:p-4">
              {typeof targetData === 'string' ? (
                <div className="text-xs md:text-sm text-muted-foreground bg-slate-900/30 p-2 md:p-3 rounded-md border border-white/5">
                  {stripParentheses(targetData)}
                </div>
              ) : targetData?.comingSoon ? (
                 <div className="text-xs md:text-sm text-amber-400/90 bg-amber-500/10 p-2 md:p-3 rounded-md border border-amber-500/20 text-center font-medium">Coming Soon</div>
              ) : (
                <div className="flex flex-col md:flex-row flex-wrap gap-2">
                  {Object.entries(targetData).map(([tier, val]) => {
                    if (tier === 'note' || tier === 'comingSoon') {
                       if (tier === 'note') return <div key={tier} className="w-full text-[10px] md:text-[11px] text-muted-foreground mt-1 italic pl-1 border-l-2 border-primary/30">Note: {stripParentheses(val)}</div>;
                       return null;
                    }
                    const colors = getTierColor(tier);
                    const label = stripParentheses(tier);
                    const cleanedVal = stripParentheses(String(val));
                    return (
                      <div key={tier} className={`flex-1 md:min-w-[70px] flex-row md:flex-col items-center md:items-start text-xs px-2 py-1.5 md:py-2 rounded-md border flex justify-between ${colors.bg} ${colors.border}`}>
                        <span className={`font-bold uppercase tracking-wider text-[9px] md:text-[10px] opacity-90 md:mb-1 ${colors.text}`}>{label}</span>
                        <span className={`font-bold text-[13px] md:text-sm leading-tight ${colors.text}`}>{cleanedVal}</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  );
};

export default RecommendedTargets;