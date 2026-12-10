import { supabase } from '@/lib/supabase';

/**
 * Safely retrieves profile picture URLs from Supabase storage.
 * Handles 404 errors gracefully by returning null instead of throwing.
 * @param {string} path - The storage path (e.g., user_id/filename)
 * @returns {Promise<string|null>} The signed URL or null if not found/error
 */
export const getProfilePictureUrl = async (path) => {
    // Task 1: Check to return null immediately if avatar_url is null, undefined, or empty string
    if (!path || typeof path !== 'string' || path.trim() === '') {
        return null;
    }
    
    try {
        const { data, error } = await supabase.storage
            .from('profilepictures')
            .createSignedUrl(path, 3600);
            
        // Gracefully handle 404 or other storage errors
        if (error) {
            console.warn('Storage error or file not found (404), falling back to default avatar:', error.message);
            return null;
        }
        
        return data?.signedUrl || null;
    } catch (err) {
        console.error('Unexpected error fetching profile picture:', err);
        return null; // Always return null on failure to prevent app crashes
    }
};