import React from 'react';
import { Lightbulb } from 'lucide-react';
import { motion } from 'framer-motion';

const AssessmentTips = () => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="bg-sky-50/70 backdrop-blur-sm p-6 mb-10 border-[var(--frame-width)] border-[var(--brand-magenta)] rounded-[var(--frame-radius)]"
    >
      <div className="flex items-start space-x-3">
        <Lightbulb className="h-8 w-8 text-yellow-500 flex-shrink-0 mt-1" />
        <div>
          <h2 className="text-xl font-semibold text-sky-700 mb-2">Why This Assessment Matters</h2>
          <p className="text-slate-600 text-sm leading-relaxed">
            Please complete this assessment carefully and responsibly. Be sure to read the performance tips and watch the demo videos under each exercise to perform them to the best of your ability.
            <br /><br />
            Based on your results, you’ll be guided to start the program at the level that’s right for you. This ensures your training is personalized, safe, and effective, so you can get the most out of every session.
          </p>
        </div>
      </div>
    </motion.div>
  );
};

export default AssessmentTips;