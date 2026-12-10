import React from 'react';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronUp, Video, Timer, Trophy, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const AssessmentTestCard = ({ test, score, onScoreChange, showTip, onToggleTip, index, openVideoModal }) => {
  // Map test names to specific instructions and labels
  const getTestConfig = (name) => {
    switch (name) {
      case 'Wall Sit':
        return {
          instruction: "Hold this position for as long as you can. Record how many **seconds** you can hold it.",
          inputLabel: "Time held (seconds)",
          icon: <Timer className="h-5 w-5 text-sky-500" />
        };
      case 'Plank':
        return {
          instruction: "Hold this position for as long as you can. Record how many **seconds** you can hold it.",
          inputLabel: "Time held (seconds)",
          icon: <Timer className="h-5 w-5 text-sky-500" />
        };
      case 'Skipping':
        return {
          instruction: "Do as many skips as you can in **1 minute**. Record your total number of **skips**.",
          inputLabel: "Total skips",
          icon: <Trophy className="h-5 w-5 text-amber-500" />
        };
      default:
        return {
          instruction: `Complete the test and record your result in **${test.metric}**.`,
          inputLabel: `Result (${test.metric})`,
          icon: <Info className="h-5 w-5 text-sky-500" />
        };
    }
  };

  const config = getTestConfig(test.name);

  // Helper to render bold text from string with ** marker
  const renderFormattedInstruction = (text) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} className="font-bold text-foreground">{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  return (
    <motion.div
      key={test.name}
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.2 + index * 0.15 }}
      className="bg-white p-6 border-[var(--frame-width)] border-[var(--brand-magenta)] rounded-[var(--frame-radius)] shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="flex justify-between items-start mb-4">
        <div>
          <h2 className="text-2xl font-bold mb-1 text-sky-600 flex items-center gap-2">
            {config.icon}
            {test.name}
          </h2>
          <p className="text-sm text-slate-500">{test.subheading}</p>
        </div>
      </div>

      {/* Task 1: Clear instruction text ABOVE the video */}
      <div className="bg-sky-50/50 border border-sky-100 rounded-lg p-4 mb-6">
        <p className="text-slate-700 leading-relaxed">
          {renderFormattedInstruction(config.instruction)}
        </p>
      </div>

      {/* Task 2: Context line before demo video */}
      <div className="space-y-4 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm font-medium text-slate-600 italic">
            Watch the demo to see proper form, then perform the exercise and enter your result below:
          </p>
          {test.videoUrl && (
            <Button
              variant="outline"
              size="sm"
              className="flex-shrink-0 bg-white hover:bg-sky-50 border-sky-200 text-sky-700"
              onClick={() => openVideoModal(test.name, test.videoUrl, test.posterUrl)}
            >
              <Video className="mr-2 h-4 w-4" />
              Watch Demo
            </Button>
          )}
        </div>
      </div>

      {/* Task 3: Updated input field labels */}
      <div className="space-y-2 mb-4">
        <label htmlFor={`input-${test.name}`} className="text-sm font-semibold text-slate-700 block">
          {config.inputLabel}
        </label>
        <div className="flex items-center space-x-3">
          <input
            id={`input-${test.name}`}
            type="number"
            min="0"
            placeholder={config.inputLabel}
            value={score || ''}
            onChange={(e) => onScoreChange(test.name, e.target.value)}
            className="flex-grow p-3 bg-slate-50 border border-slate-200 rounded-md outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all placeholder-slate-400 text-slate-800"
          />
        </div>
      </div>

      <Button 
        variant="link" 
        className="text-sky-600 hover:text-sky-500 px-0 py-1 mb-2 text-sm flex items-center"
        onClick={() => onToggleTip(test.name)}
      >
        {showTip ? <ChevronUp className="mr-1 h-4 w-4" /> : <ChevronDown className="mr-1 h-4 w-4" />}
        Show Performance Tips
      </Button>
      
      <AnimatePresence>
        {showTip && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-slate-50 rounded-md p-3 border-l-4 border-sky-400">
              <ul className="list-disc list-inside text-slate-600 text-sm space-y-2">
                {test.tips.map((tip, tipIndex) => (
                  <li key={tipIndex} className="pl-1">{tip}</li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default AssessmentTestCard;