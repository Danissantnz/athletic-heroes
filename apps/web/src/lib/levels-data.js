export const assessmentLevels = {
  beginner: { name: 'Beginner', description: 'Just starting the journey to unlocking your superpowers!' },
  intermediate: { name: 'Intermediate', description: 'You are developing your skills and showing great potential.' },
  advanced: { name: 'Advanced', description: 'You have honed your abilities and are a formidable hero.' },
  elite: { name: 'Elite', description: 'You are among the best, a true master of your powers.' },
};

export const levelsData = [
    // Holds
    {
      test: 'Single Leg Hold (s)',
      category: 'Holds',
      bronze: '0–10',
      silver: '11–19',
      gold: '20–29',
      platinum: '30+'
    },
    {
      test: 'Wall Sit (s)',
      category: 'Holds',
      bronze: '0–45',
      silver: '46–90',
      gold: '91–179',
      platinum: '180+'
    },
    {
      test: 'Plank (s)',
      category: 'Holds',
      bronze: '0–45',
      silver: '46–90',
      gold: '91–179',
      platinum: '180+'
    },
    // Timed Runs
    {
      test: '10m Sprint (s)',
      category: 'Timed Runs',
      bronze: '>2.5',
      silver: '2.0–2.4', 
      gold: '1.71–1.99',
      platinum: '≤1.70'
    },
    {
      test: '5-0-5 Sprint (s)', 
      category: 'Timed Runs',
      bronze: '>3.0',
      silver: '2.6–2.99',
      gold: '2.3–2.59',
      platinum: '≤2.29'
    },
    {
      test: '2.4km Run (min:sec)',
      category: 'Timed Runs',
      bronze: '>15:00',
      silver: '11:30–14:59',
      gold: '10:00–11:29',
      platinum: '≤9:59'
    },
    // 1-Minute Reps
    {
      test: 'Push-Ups (1 min)',
      category: '1-Minute Reps',
      bronze: '0–9',
      silver: '10–19',
      gold: '20–29',
      platinum: '30+'
    },
    {
      test: 'Skipping (1-Minute Test)',
      category: '1-Minute Reps',
      bronze: '0–100',
      silver: '101–139',
      gold: '140–160',
      platinum: '161+'
    },
    // Consecutive Reps
    {
      test: 'Double Skips in a Row (Phase 2 Assessment)',
      category: 'Consecutive Reps',
      bronze: '1–9',
      silver: '10–19',
      gold: '20–29', 
      platinum: '30+'
    },
    // Flexibility Scores
    {
      test: 'Forward Fold',
      category: 'Flexibility Scores',
      bronze: 'Above ankles',
      silver: 'Touches toes',
      gold: 'Palms to floor',
      platinum: 'Full body fold'
    },
    {
      test: 'Middle Split',
      category: 'Flexibility Scores',
      bronze: 'Outside arms',
      silver: 'Within arms',
      gold: 'Almost flat',
      platinum: 'Full split'
    },
    {
      test: 'All-Round Flexibility',
      category: 'Flexibility Scores',
      bronze: 'Poor',
      silver: 'Moderate',
      gold: 'Good',
      platinum: 'Excellent'
    }
  ];