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
    <div className="border-t border-slate-100/50 bg-white/30 backdrop-blur-sm">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between py-3 px-5 text-sm font-medium text-slate-700 hover:text-indigo-700 hover:bg-indigo-50/50 transition-colors text-left group"
      >
        <span>{title}</span>
        <ChevronDown 
          className={cn(
            "h-4 w-4 text-slate-400 transition-transform duration-300 group-hover:text-indigo-500",
            isOpen && "transform rotate-180 text-indigo-600"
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
            <div className="px-5 pb-4 pt-1 text-sm text-slate-600 leading-relaxed">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ExerciseCardWithImage = ({ exerciseName, imageUrl, performanceCues, recommendedTarget, category }) => {
  const [imageError, setImageError] = useState(false);
  
  // Determine URL: use prop if provided, otherwise look up from mapping
  const finalImageUrl = imageUrl || getExerciseImageUrl(exerciseName);

  // Handle cues whether passed as array or newline-separated string
  const cuesList = Array.isArray(performanceCues) 
    ? performanceCues 
    : typeof performanceCues === 'string' 
      ? performanceCues.split('\n').filter(line => line.trim().length > 0)
      : [];

  const handleImageError = () => {
    setImageError(true);
  };

  return (
    <motion.div 
      whileHover={{ y: -5, transition: { duration: 0.2 } }}
      className="bg-gradient-to-br from-slate-50 to-indigo-50/30 rounded-2xl shadow-lg hover:shadow-xl border border-white/50 overflow-hidden flex flex-col w-full h-full transition-shadow duration-300"
    >
      {/* Image Section */}
      <div className="relative aspect-video w-full overflow-hidden bg-slate-100 group">
        {finalImageUrl && !imageError ? (
          <img 
            src={finalImageUrl} 
            alt={`Youth athletic training exercise: ${exerciseName} for ${category || 'athletic'} development`}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            crossOrigin="anonymous"
            onError={handleImageError}
          />
        ) : (
          /* Placeholder / Error State */
          <div className="w-full h-full absolute inset-0 bg-gradient-to-br from-indigo-100 via-purple-50 to-blue-50 flex items-center justify-center">
            <div className="flex flex-col items-center gap-2 text-indigo-300">
              <div className="p-3 bg-white/50 rounded-full">
                {imageError ? <ImageOff className="h-5 w-5" /> : <CategoryIcon category={category} />}
              </div>
              <span className="text-xs font-medium uppercase tracking-wider">
                {imageError ? 'Image Error' : 'No Image'}
              </span>
            </div>
          </div>
        )}

        {/* Category Badge Overlay */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1.5 bg-white/90 backdrop-blur-md rounded-full shadow-sm border border-white/20">
          <div className="text-indigo-600">
            <CategoryIcon category={category} />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
            {category || 'Exercise'}
          </span>
        </div>
      </div>

      {/* Content Section */}
      <div className="flex flex-col flex-grow bg-white">
        <div className="p-5 pb-4">
          <h3 className="text-lg font-bold text-slate-800 leading-tight">
            {exerciseName}
          </h3>
        </div>

        <div className="mt-auto border-t border-slate-100">
          {/* Performance Cues Dropdown */}
          <CollapsibleSection title="Performance Cues">
             {cuesList.length > 0 ? (
                <ul className="space-y-2">
                    {cuesList.map((cue, idx) => (
                         <li key={idx} className="flex items-start gap-2.5">
                            <span className="mt-1.5 h-1 w-1 flex-shrink-0 rounded-full bg-indigo-500" />
                            <span className="text-slate-600">{cue}</span>
                         </li>
                    ))}
                </ul>
            ) : (
                <p className="italic text-slate-400">No specific cues available.</p>
            )}
          </CollapsibleSection>

          {/* Recommended Target Dropdown */}
          <CollapsibleSection title="Recommended Target">
             <div className="flex items-center gap-3 bg-indigo-50/50 p-3 rounded-lg border border-indigo-100/50">
                <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
                    <Target className="h-4 w-4" />
                </div>
                <div>
                    <p className="text-xs text-indigo-600/70 font-semibold uppercase tracking-wider">Goal</p>
                    <p className="font-medium text-slate-700">{recommendedTarget || "See guide"}</p>
                </div>
             </div>
          </CollapsibleSection>
        </div>
      </div>
    </motion.div>
  );
};

export default ExerciseCardWithImage;