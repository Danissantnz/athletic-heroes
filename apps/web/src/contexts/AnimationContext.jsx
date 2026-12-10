import React, { createContext, useState, useContext, useEffect } from 'react';

const AnimationContext = createContext();

export const useAnimation = () => {
  return useContext(AnimationContext);
};

export const AnimationProvider = ({ children }) => {
  const [animationsEnabled, setAnimationsEnabled] = useState(true);

  useEffect(() => {
    const savedPreference = localStorage.getItem('animations-enabled');
    if (savedPreference !== null) {
      setAnimationsEnabled(JSON.parse(savedPreference));
    }
  }, []);

  const handleSetAnimationsEnabled = (enabled) => {
    setAnimationsEnabled(enabled);
    localStorage.setItem('animations-enabled', JSON.stringify(enabled));
  };
  
  const value = {
    animationsEnabled,
    setAnimationsEnabled: handleSetAnimationsEnabled,
    showConfetti: animationsEnabled,
    showShimmer: animationsEnabled,
    showMedalTierModal: animationsEnabled,
  };

  return (
    <AnimationContext.Provider value={value}>
      {children}
    </AnimationContext.Provider>
  );
};