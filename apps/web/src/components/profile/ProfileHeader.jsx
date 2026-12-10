import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/supabase';
import { User, Upload, Loader2, Edit } from 'lucide-react';
import { getProfilePictureUrl } from '@/lib/getProfilePictureUrl';
import EditProfileDialog from './EditProfileDialog';
import { Button } from '@/components/ui/button';

const ProfileHeader = ({ profile, onProfileUpdate }) => {
    const { user, triggerAssessmentRefresh } = useAuth();
    const { toast } = useToast();
    const [avatarUrl, setAvatarUrl] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [editDialogOpen, setEditDialogOpen] = useState(false);

    useEffect(() => {
        let isMounted = true;

        const loadAvatar = async () => {
            try {
                // Ensure we only fetch if a valid avatar_url string exists
                if (profile?.avatar_url && typeof profile.avatar_url === 'string' && profile.avatar_url.trim() !== '') {
                    const url = await getProfilePictureUrl(profile.avatar_url);
                    if (isMounted) {
                        setAvatarUrl(url); // Will be null if 404, gracefully falling back
                    }
                } else {
                    if (isMounted) {
                        setAvatarUrl(null); // Immediately render default
                    }
                }
            } catch (error) {
                console.error("Error fetching avatar in header:", error);
                if (isMounted) {
                    setAvatarUrl(null); // Fall back on error
                }
            }
        };
        
        loadAvatar();

        return () => {
            isMounted = false;
        };
    }, [profile?.avatar_url]); // Strict dependency to prevent infinite loops

    const handleImageUpload = async (event) => {
        try {
            const file = event.target.files?.[0];
            if (!file || !user) return;

            // 100KB file size validation
            if (file.size > 102400) {
                toast({ 
                    title: "File too large", 
                    description: "Profile picture must be smaller than 100KB. Please choose a smaller image.", 
                    variant: "destructive" 
                });
                event.target.value = '';
                return;
            }

            setUploading(true);

            const fileExt = file.name.split('.').pop();
            const filePath = `${user.id}/${Date.now()}.${fileExt}`;

            const { error: uploadError } = await supabase.storage.from('profilepictures').upload(filePath, file);
            if (uploadError) throw uploadError;

            const { error: updateError } = await supabase.from('profiles').update({ avatar_url: filePath }).eq('id', user.id);
            if (updateError) throw updateError;
            
            if (onProfileUpdate) onProfileUpdate();
            if (triggerAssessmentRefresh) triggerAssessmentRefresh();
            toast({ title: "Success", description: "Profile picture updated." });
        } catch (error) {
            toast({ title: "Error uploading image", description: error.message, variant: "destructive" });
        } finally {
            setUploading(false);
            event.target.value = '';
        }
    };

    return (
        <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-4">
            <div className="relative">
                <label className="cursor-pointer block h-24 w-24 rounded-full overflow-hidden border-[var(--avatar-ring-width,2px)] border-primary relative group">
                    <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} disabled={uploading} />
                    {avatarUrl ? (
                        <img src={avatarUrl} alt="Profile" className="h-full w-full object-cover" />
                    ) : (
                        <div className="h-full w-full bg-secondary flex items-center justify-center text-secondary-foreground">
                            <User className="h-12 w-12"/>
                        </div>
                    )}
                    <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        {uploading ? <Loader2 className="h-6 w-6 animate-spin text-white" /> : <Upload className="h-6 w-6 text-white" />}
                    </div>
                </label>
            </div>
            <div className="text-center sm:text-left flex-1">
                <h1 className="text-2xl font-bold">{profile?.full_name || 'Athletic Hero'}</h1>
                <p className="text-muted-foreground">{user?.email}</p>
                <p className="text-sm text-muted-foreground">{profile?.age ? `${profile.age} years old` : 'Age not set'}</p>
                <div className="mt-3">
                    <Button variant="outline" size="sm" onClick={() => setEditDialogOpen(true)}>
                        <Edit className="w-4 h-4 mr-2" />
                        Edit Profile
                    </Button>
                </div>
            </div>

            <EditProfileDialog 
                open={editDialogOpen} 
                onOpenChange={setEditDialogOpen} 
                profileData={profile} 
                onProfileUpdate={onProfileUpdate} 
            />
        </div>
    );
};

export default ProfileHeader;