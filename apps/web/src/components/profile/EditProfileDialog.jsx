import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { supabase } from '@/lib/supabase';
import { Label } from '@/components/ui/label';
import { Loader2, User, Upload } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getProfilePictureUrl } from '@/lib/getProfilePictureUrl';

const EditProfileDialog = ({ open, onOpenChange, profileData, onProfileUpdate }) => {
    const { user, triggerAssessmentRefresh } = useAuth();
    const [formData, setFormData] = useState({ full_name: '', age: '' });
    const [avatarUrl, setAvatarUrl] = useState(null);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        let isMounted = true;

        if (profileData) {
            setFormData({ full_name: profileData.full_name || '', age: profileData.age || '' });
            
            const loadAvatar = async () => {
                try {
                    if (profileData.avatar_url && typeof profileData.avatar_url === 'string' && profileData.avatar_url.trim() !== '') {
                        const url = await getProfilePictureUrl(profileData.avatar_url);
                        if (isMounted) setAvatarUrl(url);
                    } else {
                        if (isMounted) setAvatarUrl(null);
                    }
                } catch (error) {
                    console.error("Error loading profile avatar in dialog:", error);
                    if (isMounted) setAvatarUrl(null);
                }
            };
            loadAvatar();
        }

        return () => {
            isMounted = false;
        };
    }, [profileData, open]);

    const handleImageUpload = async (event) => {
        try {
            const file = event.target.files?.[0];
            if (!file || !user) return;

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

            const { error: uploadError } = await supabase.storage
                .from('profilepictures')
                .upload(filePath, file);
                
            if (uploadError) throw uploadError;

            const { error: updateError } = await supabase
                .from('profiles')
                .update({ avatar_url: filePath })
                .eq('id', user.id);
                
            if (updateError) throw updateError;
            
            const url = await getProfilePictureUrl(filePath);
            setAvatarUrl(url);
            
            if (onProfileUpdate) onProfileUpdate();
            if (triggerAssessmentRefresh) triggerAssessmentRefresh();
            
            toast({ title: "Success", description: "Profile picture updated successfully." });
        } catch (error) {
            toast({ title: "Upload Failed", description: error.message, variant: "destructive" });
        } finally {
            setUploading(false);
            event.target.value = '';
        }
    };

    const handleProfileUpdate = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            if (!user) throw new Error("User not authenticated");
            const { error } = await supabase.from('profiles').update({ 
                full_name: formData.full_name, 
                age: formData.age, 
                updated_at: new Date().toISOString() 
            }).eq('id', user.id);
            
            if (error) throw error;
            
            onOpenChange(false);
            toast({ title: "Success", description: "Profile updated successfully." });
            if (onProfileUpdate) onProfileUpdate();
        } catch (error) {
            toast({ title: "Error updating profile", description: error.message, variant: "destructive" });
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Edit Profile</DialogTitle>
                </DialogHeader>
                
                <form onSubmit={handleProfileUpdate} className="space-y-6 mt-4">
                    <div className="flex flex-col items-center justify-center mb-6">
                        <label className="cursor-pointer block h-20 w-20 rounded-full overflow-hidden border-2 border-primary relative group flex items-center justify-center bg-secondary">
                            <input 
                                type="file" 
                                className="hidden" 
                                accept="image/*" 
                                onChange={handleImageUpload} 
                                disabled={uploading} 
                            />
                            {avatarUrl ? (
                                <img src={avatarUrl} alt="Current Profile" className="h-full w-full object-cover" />
                            ) : (
                                <User className="h-10 w-10 text-secondary-foreground" />
                            )}
                            <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                {uploading ? <Loader2 className="h-5 w-5 animate-spin text-white" /> : <Upload className="h-5 w-5 text-white" />}
                            </div>
                        </label>
                        <p className="text-xs text-muted-foreground mt-2">
                            Click picture to upload a new one
                        </p>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="full_name">Full Name</Label>
                            <input 
                                id="full_name" 
                                value={formData.full_name} 
                                onChange={(e) => setFormData({...formData, full_name: e.target.value})} 
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 text-foreground" 
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="age">Age</Label>
                            <input 
                                id="age" 
                                type="number" 
                                value={formData.age} 
                                onChange={(e) => setFormData({...formData, age: e.target.value})} 
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 text-foreground" 
                            />
                        </div>
                    </div>
                    
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                        <Button type="submit" disabled={saving}>
                            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                            {saving ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default EditProfileDialog;