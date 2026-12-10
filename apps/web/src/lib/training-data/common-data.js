import React from 'react';

export const categories = [
  { name: 'Strength', color: 'text-red-500', id: 'strength' },
  { name: 'Speed', color: 'text-blue-500', id: 'speed' },
  { name: 'Suppleness', color: 'text-green-500', id: 'suppleness' },
  { name: 'Skill', color: 'text-purple-500', id: 'skill' },
  { name: 'Stamina', color: 'text-orange-500', id: 'stamina' },
  { name: 'Extra Work', color: 'text-yellow-500', id: 'extraWork' } // Added for the new section
];

export const assessments = {
  phase1: [
    {
      name: "Standing Long Jump",
      description: "Test of explosive leg power",
      metric: "centimeters",
      instructions: [
        "Stand behind the line with feet shoulder-width apart",
        "Bend knees and swing arms back",
        "Jump forward as far as possible",
        "Land on both feet without falling forward"
      ]
    },
    {
      name: "20m Sprint",
      description: "Test of acceleration and speed",
      metric: "seconds",
      instructions: [
        "Start in ready position behind the line",
        "Sprint at maximum effort for 20 meters",
        "Keep running through the finish line",
        "Record time to nearest 0.1 seconds"
      ]
    },
    {
      name: "T-Test",
      description: "Test of agility and direction change",
      metric: "seconds",
      instructions: [
        "Set up cones in T formation (10m vertical, 5m horizontal)",
        "Sprint forward to center cone",
        "Side shuffle left to cone",
        "Side shuffle right to far cone",
        "Side shuffle back to center",
        "Run backward to start"
      ]
    }
  ]
  // Add assessments for phase2 and phase3 if they exist
};

export const performanceScoreOptions = [
  { value: 1, label: "1 – Working on it" },
  { value: 2, label: "2 – Getting there" },
  { value: 3, label: "3 – Competent" },
  { value: 4, label: "4 – Excellent" },
];

export const getPerformanceScoreLabel = (value) => {
  const option = performanceScoreOptions.find(opt => opt.value === value);
  return option ? option.label : "N/A";
};