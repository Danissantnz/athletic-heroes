import { 
  phase1ExercisesW14, 
  phase1ExtraWorkW14,
  phase1ExercisesW58,
  phase1ExtraWorkW58
} from './training-data/phase1-data';
import { 
  phase2ExercisesW14, 
  phase2ExtraWorkW14,
  phase2ExercisesW58,
  phase2ExtraWorkW58
} from './training-data/phase2-data';
import { 
  phase3ExercisesW14, 
  phase3ExtraWorkW14,
  phase3ExercisesW58,
  phase3ExtraWorkW58
} from './training-data/phase3-data';
import { EXERCISE_IMAGE_MAP } from './exercise-image-mapping';

// Constants for Supabase Storage
const SUPABASE_PROJECT_URL = 'https://yfcxxmclpyvakgrfposx.supabase.co';
const STORAGE_BUCKET = 'exercise-images';

// Helper to map exercise names locally if needed for display consistency
const mapExerciseName = (exerciseName) => {
  if (exerciseName === '5-0-5') return '5-0-5 Sprint';
  if (exerciseName === 'King Cobra Pose') return 'King Cobra Hold';
  if (exerciseName === '2-km Run') return 'Long Distance Run';
  if (exerciseName === 'Lunges') return 'Acceleration Lunges';
  if (exerciseName === 'Wall Dribble') return 'Two Ball Bouncing';
  if (exerciseName === 'Burpees') return 'Deep Squat Hold';
  if (exerciseName === 'Mountain Climbers') return 'Forward Fold';
  if (exerciseName === 'High Knees') return 'Skipping Rope';
  return exerciseName;
};

// Simplified function to get image URL directly from the mapping file
// NOTE: We are intentionally using direct public storage URLs here instead of a proxy-image
// edge function, because the 'exercise-images' bucket is publicly readable.
// This is faster, cheaper, and avoids potential Edge Function limits or CORS proxy issues.
// 403 errors typically mean the file is missing from storage, which is handled via 'onError' in components.
export const getExerciseImageUrl = (exerciseName) => {
  if (!exerciseName) return null;
  
  const filename = EXERCISE_IMAGE_MAP[exerciseName];
  
  if (!filename) return null;
  
  return `${SUPABASE_PROJECT_URL}/storage/v1/object/public/${STORAGE_BUCKET}/${filename}`;
};

export const getExercises = (phase, weekRange = '1-4') => {
  let exercises = [];
  const p = String(phase);
  const isW58 = weekRange === '5-8';
  
  switch (p) {
    case "1":
      exercises = isW58 ? phase1ExercisesW58 : phase1ExercisesW14;
      break;
    case "2":
      exercises = isW58 ? phase2ExercisesW58 : phase2ExercisesW14;
      break;
    case "3":
      exercises = isW58 ? phase3ExercisesW58 : phase3ExercisesW14;
      break;
    default:
      exercises = phase1ExercisesW14;
  }

  // Defensive fallback if array is somehow undefined
  if (!exercises) exercises = [];

  return exercises.map(exercise => ({
    ...exercise,
    displayName: mapExerciseName(exercise.name), // Keep original name for key lookup, add display name
    // Pre-calculate the image URL here for convenience
    image_url: getExerciseImageUrl(exercise.name)
  }));
};

export const getExtraWorkExercises = (phase, weekRange = '1-4') => {
  let extraWork = [];
  const p = String(phase);
  const isW58 = weekRange === '5-8';

  switch (p) {
    case "1":
      extraWork = isW58 ? phase1ExtraWorkW58 : phase1ExtraWorkW14;
      break;
    case "2":
      extraWork = isW58 ? phase2ExtraWorkW58 : phase2ExtraWorkW14;
      break;
    case "3":
      extraWork = isW58 ? phase3ExtraWorkW58 : phase3ExtraWorkW14;
      break;
    default:
      extraWork = phase1ExtraWorkW14;
  }

  // Defensive fallback
  if (!extraWork) extraWork = [];

  return extraWork.map(exercise => ({
    ...exercise,
    displayName: mapExerciseName(exercise.name),
    image_url: getExerciseImageUrl(exercise.name)
  }));
};