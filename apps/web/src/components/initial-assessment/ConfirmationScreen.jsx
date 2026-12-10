import React from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';

const ConfirmationScreen = ({ finalLevel, onStartTraining, isNavigating }) => {
  const displayLevel = finalLevel && finalLevel !== 'TBD' ? finalLevel : 'Bronze';
  if (!finalLevel || finalLevel === 'TBD') {
    console.warn("ConfirmationScreen: finalLevel is missing or TBD. Defaulting to Bronze.");
  }

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-green-500 via-teal-500 to-sky-600 text-white p-6 text-center"
    >
      <CheckCircle className="h-24 w-24 text-white mb-6" />
      <h1 className="text-4xl font-bold mb-4">🎉 You’re Ready to Begin!</h1>
      <p className="text-2xl mb-2">
        Your Starting Level: <span className="font-semibold text-yellow-300">{displayLevel}</span>
      </p>
      <p className="text-xl mb-8">You’ll begin with Phase 1 – Harnessing Power.</p>
      <Button
        onClick={onStartTraining}
        disabled={isNavigating}
        className="bg-white text-sky-600 hover:bg-sky-100 text-lg px-8 py-3 rounded-lg shadow-lg transition-transform transform hover:scale-105"
        size="lg"
      >
        {isNavigating ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : null}
        Start Training
      </Button>
    </motion.div>
  );
};

export default ConfirmationScreen;