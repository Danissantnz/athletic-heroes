import { assessmentLevels } from '@/lib/levels-data';

export const initialAssessmentTestsData = [
  {
    name: 'Wall Sit',
    subheading: 'Test your lower body strength and endurance.',
    metric: 'Time (seconds)',
    tips: [
      'Keep your back flat against the wall.',
      'Legs should be at a 90-degree angle.',
      'Keep your core engaged.',
    ],
    videoUrl: 'https://videos.athleticheroes.app/Exercises/wall-sit.mp4',
    posterUrl: 'https://videos.athleticheroes.app/posters/wall-sit.jpg',
    levels: {
      beginner: 30,
      intermediate: 60,
      advanced: 90,
      elite: 120,
    },
  },
  {
    name: 'Plank',
    subheading: 'Measure your core strength and stability.',
    metric: 'Time (seconds)',
    tips: [
      'Maintain a straight line from head to heels.',
      'Engage your core and glutes.',
      'Don\'t let your hips sag.',
    ],
    videoUrl: 'https://videos.athleticheroes.app/Exercises/plank.mp4',
    posterUrl: 'https://videos.athleticheroes.app/posters/plank.jpg',
    levels: {
      beginner: 30,
      intermediate: 60,
      advanced: 90,
      elite: 120,
    },
  },
  {
    name: 'Skipping Rope',
    subheading: 'Assess your coordination and cardiovascular fitness.',
    metric: 'Reps in 60 seconds',
    tips: [
      'Stay on the balls of your feet.',
      'Use your wrists to turn the rope, not your arms.',
      'Maintain a steady rhythm.',
    ],
    videoUrl: 'https://videos.athleticheroes.app/Exercises/skipping-rope.mp4',
    posterUrl: 'https://videos.athleticheroes.app/posters/skipping-rope.jpg',
    levels: {
      beginner: 50,
      intermediate: 80,
      advanced: 120,
      elite: 150,
    },
  },
];

// Calculate a numeric score (1-5) for a single test result
export const getNumericLevel = (testName, score) => {
  const test = initialAssessmentTestsData.find(t => t.name === testName);
  if (!test) return 1; // Default to lowest level if test not found

  const s = parseFloat(score);
  if (isNaN(s)) return 1;

  // Logic: 
  // < Beginner      -> Bronze (1)
  // >= Beginner     -> Silver (2)
  // >= Intermediate -> Gold (3)
  // >= Advanced     -> Platinum (4)
  // >= Elite        -> Diamond (5)

  if (s >= test.levels.elite) return 5;
  if (s >= test.levels.advanced) return 4;
  if (s >= test.levels.intermediate) return 3;
  if (s >= test.levels.beginner) return 2;
  return 1;
};

// Map the average numeric score to a named Tier
export const getMedalTier = (averageNumericLevel) => {
  // We use ranges to determine the overall tier based on the average
  if (averageNumericLevel >= 4.5) return 'Diamond';
  if (averageNumericLevel >= 3.5) return 'Platinum';
  if (averageNumericLevel >= 2.5) return 'Gold';
  if (averageNumericLevel >= 1.5) return 'Silver';
  return 'Bronze';
};

// Helper to get descriptive level name (optional usage)
export const getLevelName = (averageNumericLevel) => {
  const tier = getMedalTier(averageNumericLevel);
  return tier; 
};