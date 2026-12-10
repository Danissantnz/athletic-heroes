import React from 'react';

export const parseTimeToSeconds = (timeString) => {
  if (typeof timeString === 'number') return timeString;
  if (typeof timeString !== 'string') return NaN;

  const parts = timeString.split(':');
  if (parts.length === 2) {
    const minutes = parseInt(parts[0], 10);
    const seconds = parseInt(parts[1], 10);
    if (!isNaN(minutes) && !isNaN(seconds)) {
      return (minutes * 60) + seconds;
    }
  } else if (parts.length === 1) {
    const seconds = parseFloat(parts[0]);
    if (!isNaN(seconds)) return seconds;
  }
  return NaN;
};

export const testCriteria = {
  'Single Leg Hold (Right Eyes Closed)': { bronze: 0, silver: 11, gold: 20, platinum: 30 },
  'Single Leg Hold (Left Eyes Closed)': { bronze: 0, silver: 11, gold: 20, platinum: 30 },
  'Wall Sit': { bronze: 0, silver: 46, gold: 91, platinum: 180 },
  'Plank': { bronze: 0, silver: 46, gold: 91, platinum: 180 },
  'Push-Ups (1-Minute Test)': { bronze: 0, silver: 10, gold: 20, platinum: 30 },
  '10m Sprint': { bronze: 2.51, silver: 2.5, gold: 2.0, platinum: 1.70, inverse: true }, // bronze >2.5, silver 2.0-2.49, gold 1.71-1.99, plat <=1.70
  'One Minute Skipping': { bronze: 0, silver: 101, gold: 140, platinum: 161 }, // Skipping / Double Skips
  'Double Skips (In a Row)': { bronze: 0, silver: 101, gold: 140, platinum: 161 }, // Assuming same as One Minute Skipping based on table
  '5-0-5 Test (Right Side)': { bronze: 3.01, silver: 3.0, gold: 2.6, platinum: 2.29, inverse: true }, // bronze >3.0, silver 2.6-2.99, gold 2.3-2.59, plat <=2.29
  '5-0-5 Test (Left Side)': { bronze: 3.01, silver: 3.0, gold: 2.6, platinum: 2.29, inverse: true },
  '2.4km Run': { bronze: 901, silver: 900, gold: 690, platinum: 599, inverse: true }, // >15:00 (900s), 11:30(690s)-14:59(899s), 10:00(600s)-11:29(689s), <=9:59(599s)
  'Forward Fold': { bronze: 1, silver: 2, gold: 3, platinum: 4 }, // 1: Above Ankles, 2: Touches Toes, 3: Palms to Floor, 4: Full Body Fold
  'Middle Split': { bronze: 1, silver: 2, gold: 3, platinum: 4 }, // 1: Outside Arms, 2: Within Arms, 3: Almost Flat, 4: Full Flat Split
  'All-Round Flexibility Test': { bronze: 1, silver: 2, gold: 3, platinum: 4 } // 1: Poor, 2: Moderate, 3: Good, 4: Excellent
};

export const getLevelAndColorForTest = (testName, value) => {
  const criteria = testCriteria[testName];
  if (!criteria) return { level: 'N/A', colorClass: 'text-gray-500' };

  let numericValue = parseFloat(value);

  if (testName === '2.4km Run' && typeof value === 'string' && value.includes(':')) {
    numericValue = parseTimeToSeconds(value);
  }
  
  if (isNaN(numericValue)) return { level: 'N/A', colorClass: 'text-gray-500' };

  let levelName = 'N/A';

  if (criteria.inverse) {
    if (numericValue <= criteria.platinum) levelName = 'Platinum';
    else if (numericValue < criteria.gold) levelName = 'Gold'; // Use < for upper bound exclusive
    else if (numericValue < criteria.silver) levelName = 'Silver';
    else if (numericValue < criteria.bronze) levelName = 'Bronze';
    else levelName = 'Below Bronze'; // For values greater than bronze threshold in inverse
  } else {
    if (numericValue >= criteria.platinum) levelName = 'Platinum';
    else if (numericValue >= criteria.gold) levelName = 'Gold';
    else if (numericValue >= criteria.silver) levelName = 'Silver';
    else if (numericValue >= criteria.bronze) levelName = 'Bronze';
    else levelName = 'Below Bronze'; // For values less than bronze threshold
  }
  
  // Adjust for specific inverse text logic from table
  if (criteria.inverse) {
    if (testName === '10m Sprint') {
        if (numericValue <= 1.70) levelName = 'Platinum';
        else if (numericValue <= 1.99) levelName = 'Gold';
        else if (numericValue <= 2.49) levelName = 'Silver'; // Corrected from 2.4 to 2.49
        else if (numericValue > 2.49) levelName = 'Bronze'; // Corrected from 2.5
        else levelName = 'Below Bronze';
    } else if (testName === '5-0-5 Test (Right Side)' || testName === '5-0-5 Test (Left Side)') {
        if (numericValue <= 2.29) levelName = 'Platinum';
        else if (numericValue <= 2.59) levelName = 'Gold';
        else if (numericValue <= 2.99) levelName = 'Silver';
        else if (numericValue > 2.99) levelName = 'Bronze';
        else levelName = 'Below Bronze';
    } else if (testName === '2.4km Run') {
        if (numericValue <= 599) levelName = 'Platinum'; // <=9:59
        else if (numericValue <= 689) levelName = 'Gold'; // 10:00-11:29
        else if (numericValue <= 899) levelName = 'Silver'; // 11:30-14:59
        else if (numericValue > 899) levelName = 'Bronze'; // >15:00
        else levelName = 'Below Bronze';
    }
  }


  let colorClass = 'text-gray-500';
  switch (levelName) {
    case 'Bronze':
      colorClass = 'text-bronze';
      break;
    case 'Silver':
      colorClass = 'text-silver';
      break;
    case 'Gold':
      colorClass = 'text-gold';
      break;
    case 'Platinum':
      colorClass = 'text-platinum';
      break;
    case 'Below Bronze':
      colorClass = 'text-red-500';
      break;
  }
  return { level: levelName, colorClass };
};