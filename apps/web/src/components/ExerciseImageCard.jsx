import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Dumbbell, Zap, Sparkles, Target, HeartPulse, ChevronDown, ImageOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getExerciseImageUrl } from '@/lib/training-data';

const CategoryIcon = ({ category }) => {
  const icons = {
    strength: <Dumbbell className="h-3 w-3" />,
    speed: <Zap className="h-3 w-3" />,
    suppleness: <Sparkles className="h-3 w-3" />,
    skill: <Target className="h-3 w-3" />,
    stamina: <HeartPulse className="h-3 w-3" />,
  };
  
  const normalized = category?.toLowerCase() || 'strength';
  return icons[normalized] || icons.strength;
};

const CollapsibleSection = ({ title, children, defaultOpen = false }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border-t border-[var(--brand-magenta)]/10 bg-white/50">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between py-3 px-4 text-sm font-medium text-slate-700 hover:text-[var(--brand-magenta)] hover:bg-[var(--brand-magenta)]/5 transition-colors text-left group"
      >
        <span>{title}</span>
        <ChevronDown 
          className={cn(
            "h-4 w-4 text-slate-400 transition-transform duration-300 group-hover:text-[var(--brand-magenta)]",
            isOpen && "transform rotate-180 text-[var(--brand-magenta)]"
          )} 
        />
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.04, 0.62, 0.23, 0.98] }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pt-1 text-sm text-slate-600 leading-relaxed">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ExerciseImageCard = ({ exercise, targets }) => {
  const [imageError, setImageError] = useState(false);
  
  // Use pre-calculated image_url from getExercises, or calculate it now if missing
  const finalImageUrl = exercise.image_url || getExerciseImageUrl(exercise.name);
  
  // Use display name if available (mapped), otherwise original name
  const rawName = exercise.displayName || exercise.name;
  const displayExerciseName = rawName === 'Sprint' ? 'Sprint (time in seconds)' : rawName;

  const cuesList = exercise.coachingCues 
    ? exercise.coachingCues.split('\n').filter(line => line.trim().length > 0)
    : [];

  const extractTargetValue = (targetString) => {
    if (!targetString) return '';
    const match = targetString.match(/^(.*?)(?:\s*\(Sets: \d+\))?$/);
    return match ? match[1] : targetString;
  };

  const handleImageError = () => {
    console.warn(`Failed to load image for exercise: ${exercise.name}`);
    setImageError(true);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.3 }}
      className="border-[var(--frame-width)] border-[var(--brand-magenta)] rounded-[var(--frame-radius)] overflow-hidden flex flex-col w-full bg-card shadow-sm hover:shadow-md transition-all duration-300"
      style={{ backgroundColor: 'hsla(var(--ah-yellow) / 0.07)' }}
    >
      {/* Image Container */}
      <div className="relative w-full h-[250px] md:h-[300px] bg-slate-100 overflow-hidden group/image">
        {finalImageUrl && !imageError ? (
          <img 
            src={finalImageUrl} 
            alt={`Youth athletic training exercise: ${displayExerciseName} for ${exercise.category || 'sports'} development`} 
            className="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-105"
            loading="lazy"
            crossOrigin="anonymous"
            onError={handleImageError}
          />
        ) : (
          /* Fallback / Error State */
          <div className="w-full h-full absolute inset-0 bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
            <div className="flex flex-col items-center gap-3 text-slate-400 p-4 text-center">
              {imageError ? <ImageOff className="h-8 w-8 opacity-50" /> : <CategoryIcon category={exercise.category} />}
              <span className="text-xs font-medium uppercase tracking-wider opacity-60">
                {exercise.category}
              </span>
              <span className="text-[10px] text-slate-400 max-w-[200px] break-words mt-1 opacity-50">
                {imageError ? 'Image unavailable' : 'No image provided'}
              </span>
            </div>
          </div>
        )}

        {/* Category Badge Overlay */}
        <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 bg-white/95 backdrop-blur-sm rounded-full shadow-sm border border-slate-100/50 z-20">
          <div className="text-[var(--brand-magenta)]">
            <CategoryIcon category={exercise.category} />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
            {exercise.category}
          </span>
        </div>
      </div>

      {/* Content Section */}
      <div className="flex flex-col flex-grow">
        <div className="p-5 pb-3">
          <h3 className="text-xl font-bold text-slate-800 leading-tight">
            {displayExerciseName}
          </h3>
        </div>

        <div className="mt-auto">
          {/* Performance Cues Dropdown */}
          <CollapsibleSection title="Performance Cues">
             {cuesList.length > 0 ? (
                <ul className="space-y-2.5">
                    {cuesList.map((cue, idx) => (
                         <li key={idx} className="flex items-start gap-3">
                            <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[var(--brand-magenta)] shadow-[0_0_4px_var(--brand-magenta)]" />
                            <span className="text-slate-600 leading-snug">{cue}</span>
                         </li>
                    ))}
                </ul>
            ) : (
                <p className="italic text-slate-400 text-xs">No specific cues available. Focus on controlled movement.</p>
            )}
          </CollapsibleSection>

          {/* Recommended Target Dropdown */}
          <CollapsibleSection title="Recommended Target">
             {targets && !targets.comingSoon ? (
               <div className="overflow-x-auto -mx-4 px-4 pb-1">
                  <table className="w-full text-left text-xs min-w-[280px]">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="p-2 pl-0 font-semibold text-amber-700/80">🥉 Bronze</th>
                        <th className="p-2 font-semibold text-slate-400">🥈 Silver</th>
                        <th className="p-2 font-semibold text-yellow-500/90">🥇 Gold</th>
                        <th className="p-2 pr-0 font-semibold text-cyan-600/90">🏆 Platinum</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="text-slate-600 font-medium">
                        <td className="p-2 pl-0 pt-3">{extractTargetValue(targets.bronze)}</td>
                        <td className="p-2 pt-3">{extractTargetValue(targets.silver)}</td>
                        <td className="p-2 pt-3">{extractTargetValue(targets.gold)}</td>
                        <td className="p-2 pr-0 pt-3">{extractTargetValue(targets.platinum)}</td>
                      </tr>
                    </tbody>
                  </table>
                  {targets.note && (
                    <div className="mt-3 text-[11px] leading-relaxed text-slate-400 bg-slate-50 p-2 rounded border border-slate-100">
                      <span className="font-semibold text-slate-500">Note:</span> {targets.note}
                    </div>
                  )}
               </div>
             ) : (
               <p className="text-xs text-muted-foreground italic">Medal targets for this exercise are coming soon!</p>
             )}
          </CollapsibleSection>
        </div>
      </div>
    </motion.div>
  );
};

export default ExerciseImageCard;