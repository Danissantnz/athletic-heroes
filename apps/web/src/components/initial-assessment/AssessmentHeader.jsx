import React from 'react';
import { motion } from 'framer-motion';

const AssessmentHeader = () => {
  const logoUrl = "https://storage.googleapis.com/hostinger-horizons-assets-prod/b115bb1d-b2b6-4f7c-897c-60ae75aef387/8c7f0d5c219cca8ee3d382475b3f239b.png";

  return (
    <motion.div 
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="text-center mb-10"
    >
      <img 
        src={logoUrl} 
        alt="Athletic Heroes Logo" 
        className="h-auto w-32 mx-auto mb-6" 
      />
      <h1 className="text-4xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-sky-600 via-sky-500 to-cyan-500">
        Initial Superpower Assessment
      </h1>
      <p className="text-slate-600 text-lg">
        Let's find your starting point to unlock your athletic potential!
      </p>
    </motion.div>
  );
};

export default AssessmentHeader;