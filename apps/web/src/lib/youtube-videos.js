// YouTube video mapping for exercise/assessment demo videos.
//
// YouTube is the PREFERRED playback source for the entries below. The existing
// Hostinger MP4 URLs in the training-data / assessment-data files are kept
// untouched and used as a fallback if the YouTube embed cannot load.
//
// Keys are the exact exercise/assessment `name` values (the raw name, not the
// display name) — the same value passed as the `title` prop to <VideoModal>.
// Add more entries here as YouTube links are provided; nothing else needs to
// change for them to take effect.

export const YOUTUBE_VIDEO_MAP = {
  // First batch
  '5-0-5 Sprint': 'https://youtu.be/nynmCZx6M24',
  'Acceleration Lunges': 'https://youtu.be/_AlIU9LxIF0',
  'Two Ball Bouncing': 'https://youtu.be/IEN6Qvl36jk',
  'Acceleration to square stance hold': 'https://youtu.be/c4uwMQeHYmU',
  'Archer Push-Ups': 'https://youtu.be/8LclM2KNsOU',
  'Lateral deceleration lunges': 'https://youtu.be/mRUV9J5fXcw',
  'Deceleration lunges': 'https://www.youtube.com/watch?v=G8p0klabD_s',
  'Two Forward/Back Sprints': 'https://youtu.be/UtbwuISFTZ8',
  '5-0-5 Side-On Start': 'https://youtu.be/c4FquVfLZI4',
  'Forward Fold': 'https://youtu.be/gWsL_N5bJ6Q',
  'Forward Split Hold': 'https://youtu.be/0ICN3YlAUTw',
  'V-Sit-Up to Hollow Roll': 'https://youtu.be/XqDNND4szEk',
  'King Cobra Hold': 'https://youtu.be/bNp6Qx_SeEs',
  'Landing focused jumps': 'https://youtu.be/SijvuKqqWZw',
  'Lateral + Two Forward/Back Sprints': 'https://youtu.be/O8wTIeqNlc8',
  'Lateral Acceleration Lunges': 'https://youtu.be/7SX7mkiYuSE',
  'Lateral acceleration to lunge hold': 'https://youtu.be/6HTemN-MhTU',
  'Pistol Squat': 'https://youtu.be/nM2BXVaLQ5Y',
  'Plank Lift Offs': 'https://youtu.be/jtVccd31PDc',
  'Plank': 'https://youtu.be/_6WtcHHlMz8',
  'Lateral High Knees': 'https://youtu.be/0GBIuwHZBp8',

  // Second batch
  'Lateral + Forward and Back Hops': 'https://youtu.be/_vgVRhU1wQY',
  'Lateral Sprint': 'https://youtu.be/6Rcz3FHNUGY',
  'Leg raises': 'https://youtu.be/7lIy8w520-8',
  'Long Distance Run': 'https://youtu.be/8ClmNhuHXIk',
  'Medicine Ball Slams': 'https://youtu.be/k4VGk3w_fN8',
  'Medicine Ball Squat to Press': 'https://youtu.be/V8FHhBpGjT4',
  'Middle split': 'https://youtu.be/CWd2uYHy3MU',
  'Pancake': 'https://youtu.be/QyafMVshr1M',
  'Single leg balance hold': 'https://youtu.be/68BIPo-fGrk',
  'Single leg Wall Sit': 'https://youtu.be/PSjVLjrYSaU',
  'Skipping Rope': 'https://youtu.be/aWNHwq--WfE',
  'Sprint': 'https://youtu.be/CqdlIEOWSnc',
  'Squat': 'https://youtu.be/gZ3VCMLac0g',
  'Push-Ups': 'https://youtu.be/VikJgY19Hz8',
  // "Shoulder steps" has front-view, side, and front-and-side variants; the
  // exercise's hosted video is the front-and-side clip, so use that variant.
  'Shoulder steps': 'https://youtu.be/u7JWiTdwjDE',
  // "Windscreen wipers" likewise has front/side/front-and-side variants; use
  // the front-and-side variant to match the hosted MP4.
  'Windscreen wipers': 'https://youtu.be/6LOYk93nJw8',
  'T-step to lunge hold': 'https://youtu.be/1PuS0fMjnOw',
  'T-step to square stance hold': 'https://youtu.be/Wkpius6Octc',
  'V-Sit-Ups': 'https://youtu.be/K5vjholTlGc',
  'Wall Sit': 'https://youtu.be/AeTjvTiluok',
  // "Shoulder taps" (plural) matches the exercise name; singular variant ignored.
  'Shoulder taps': 'https://youtu.be/Vnq4vnLNc-k',
  'Shrimp Squat': 'https://youtu.be/5waH3QH33VU',
  'Side lunge': 'https://youtu.be/qq6vxNN0cz4',
  'Double Skips (In a Row)': 'https://youtu.be/YF_vvacKKOM',
};

// Extract a YouTube video ID from any common URL shape:
//   https://youtu.be/VIDEO_ID
//   https://www.youtube.com/watch?v=VIDEO_ID
//   https://youtube.com/shorts/VIDEO_ID
//   https://www.youtube.com/embed/VIDEO_ID
// Returns null if the input is not a recognizable YouTube URL.
export const parseYouTubeId = (url) => {
  if (!url || typeof url !== 'string') return null;
  try {
    // youtu.be/<id>
    const shortMatch = url.match(/youtu\.be\/([A-Za-z0-9_-]{6,})/);
    if (shortMatch) return shortMatch[1];

    // youtube.com/watch?v=<id>
    const watchMatch = url.match(/[?&]v=([A-Za-z0-9_-]{6,})/);
    if (watchMatch) return watchMatch[1];

    // youtube.com/shorts/<id> or /embed/<id>
    const pathMatch = url.match(/youtube\.com\/(?:shorts|embed)\/([A-Za-z0-9_-]{6,})/);
    if (pathMatch) return pathMatch[1];
  } catch {
    return null;
  }
  return null;
};

export const isYouTubeUrl = (url) => !!parseYouTubeId(url);

// Build a privacy-friendly embed URL that autoplays (muted, to satisfy browser
// autoplay policies — the user can unmute via the player controls, mirroring
// the existing MP4 player behavior).
export const getYouTubeEmbedUrl = (url) => {
  const id = parseYouTubeId(url);
  if (!id) return null;
  const params = new URLSearchParams({
    rel: '0',
    autoplay: '1',
    mute: '1',
    playsinline: '1',
    modestbranding: '1',
  });
  return `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`;
};

// Look up the configured YouTube URL for a given exercise/assessment name.
export const getYouTubeUrlForName = (name) => {
  if (!name) return null;
  return YOUTUBE_VIDEO_MAP[name] || null;
};

// Resolve the best YouTube embed URL for a modal invocation. Prefers an
// explicit name mapping; falls back to detecting a YouTube URL passed directly
// as the videoUrl. Returns null when no YouTube source is available (in which
// case the caller should use the hosted MP4 as before).
export const resolveYouTubeEmbedUrl = (name, videoUrl) => {
  const mapped = getYouTubeUrlForName(name);
  if (mapped) return getYouTubeEmbedUrl(mapped);
  if (videoUrl && isYouTubeUrl(videoUrl)) return getYouTubeEmbedUrl(videoUrl);
  return null;
};
