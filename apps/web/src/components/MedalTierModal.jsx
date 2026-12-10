import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, Gem } from 'lucide-react';

const getMedalColors = (tier) => {
  switch (tier) {
    case 'Bronze':
      return { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-600', iconColor: 'text-orange-600' };
    case 'Silver':
      return { bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-400', iconColor: 'text-slate-500' };
    case 'Gold':
      return { bg: 'bg-yellow-100', text: 'text-yellow-700', border: 'border-yellow-500', iconColor: 'text-yellow-600' };
    case 'Platinum':
      return { bg: 'bg-cyan-50', text: 'text-cyan-800', border: 'border-cyan-400', iconColor: 'text-cyan-500' };
    case 'Diamond':
      return { bg: 'bg-blue-50', text: 'text-blue-800', border: 'border-blue-500', iconColor: 'text-blue-600' };
    default:
      return { bg: 'bg-gray-100', text: 'text-gray-600', border: 'border-gray-500', iconColor: 'text-gray-500' };
  }
};

const MedalTierModal = ({ isOpen, tier }) => {
  const { bg, text, border, iconColor } = getMedalColors(tier);
  const Icon = tier === 'Diamond' ? Gem : Award;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.3 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -50, scale: 0.5 }}
          transition={{ type: 'spring', damping: 20, stiffness: 300 }}
          className={`fixed bottom-5 right-5 z-50 flex items-center p-4 rounded-xl shadow-2xl ${bg} ${border} border-2`}
        >
          <motion.div
            animate={{ 
              rotate: [0, -10, 10, -10, 10, 0], 
              scale: [1, 1.2, 1] 
            }}
            transition={{ duration: 0.8, ease: 'easeInOut' }}
            className={`p-2 rounded-full bg-white/50 backdrop-blur-sm shadow-sm ${iconColor}`}
          >
            <Icon className="h-8 w-8" />
          </motion.div>
          <div className="ml-3">
            <p className={`text-lg font-bold ${text}`}>Nice Work!</p>
            <p className={`text-sm font-medium ${text} opacity-90`}>You've achieved {tier} level!</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default MedalTierModal;