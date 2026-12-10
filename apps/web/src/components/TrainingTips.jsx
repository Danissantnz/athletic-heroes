import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lightbulb, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const TrainingTips = () => {
  const [isExpanded, setIsExpanded] = useState(() => {
    const savedState = localStorage.getItem('ah_tips_collapsed');
    return savedState ? !JSON.parse(savedState) : true;
  });

  useEffect(() => {
    localStorage.setItem('ah_tips_collapsed', JSON.stringify(!isExpanded));
  }, [isExpanded]);

  const toggleExpand = () => {
    setIsExpanded(prev => !prev);
  };

  return (
    <div className="rounded-[var(--frame-radius)] border-[var(--frame-width)] border-[var(--brand-magenta)]" style={{ backgroundColor: 'hsla(var(--ah-yellow) / 0.07)' }}>
      <button
        onClick={toggleExpand}
        aria-expanded={isExpanded}
        aria-controls="training-tips-panel"
        className="w-full flex items-center justify-between p-4 text-left"
      >
        <div className="flex items-center">
          <Lightbulb className="h-5 w-5 mr-3" style={{ color: '#EC0B84' }} />
          <h4 className="font-semibold text-md text-ah-slate">Training Tips</h4>
        </div>
        <div className="flex items-center">
          {!isExpanded && (
            <p className="text-xs text-muted-foreground mr-2 hidden sm:block">
              15 min • 2–5 days • log best set • +1 extra drill
            </p>
          )}
          <ChevronDown
            className={cn(
              'h-5 w-5 text-ah-slate transition-transform duration-200',
              isExpanded && 'rotate-180'
            )}
          />
        </div>
      </button>
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.section
            id="training-tips-panel"
            key="content"
            initial="collapsed"
            animate="open"
            exit="collapsed"
            variants={{
              open: { opacity: 1, height: 'auto' },
              collapsed: { opacity: 0, height: 0 },
            }}
            transition={{ duration: 0.3, ease: [0.04, 0.62, 0.23, 0.98] }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pt-0">
              <ul className="list-disc list-inside space-y-1 text-sm text-ah-slate/90 ml-2">
                <li>Spend at least 15 minutes per session.</li>
                <li>Train a minimum of 2 days and up to 5 days per week.</li>
                <li>Complete all phase exercises, and choose one or more extra-work drills.</li>
                <li>Do at least 3 sets per session, but only log your highest (best) result.</li>
                <li>The more you practice each day, the stronger and faster you’ll become!</li>
              </ul>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TrainingTips;