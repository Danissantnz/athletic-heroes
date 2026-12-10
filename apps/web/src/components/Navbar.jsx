import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, User, Crown, AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from './ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscription } from '@/hooks/useSubscription';
import { supabase } from '@/lib/supabase';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';

const Navbar = () => {
  const { user, signOut, emailConfirmed } = useAuth();
  const { isSubscriptionActive, loading: subLoading } = useSubscription();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [profile, setProfile] = useState(null);
  const [avatarUrl, setAvatarUrl] = useState(null);

  const logoUrl = "https://horizons-cdn.hostinger.com/b115bb1d-b2b6-4f7c-897c-60ae75aef387/04b63609c4fc0b4841ddc7c6f562b93f.png";

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  useEffect(() => {
    if (profile?.avatar_url) {
      getSignedUrl(profile.avatar_url);
    }
  }, [profile?.avatar_url]);

  const getSignedUrl = async (path) => {
    try {
      const { data, error } = await supabase.storage
        .from('profilepictures')
        .createSignedUrl(path, 3600); 

      if (error) throw error;
      setAvatarUrl(data.signedUrl);
    } catch (error) {
      console.error('Error getting signed URL:', error);
      setAvatarUrl(null);
    }
  };

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('full_name, avatar_url')
        .eq('id', user.id)
        .single();

      if (error) throw error;
      setProfile(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  const handleSignOut = async () => {
    try {
      toast({ title: "Logging out...", duration: 2000 });
      await signOut();
      toast({ title: "Logged out successfully" });
    } catch (error) {
      console.error("Logout process encountered an error:", error);
    } finally {
      navigate('/signin');
    }
  };

  const getFirstName = () => {
    if (profile?.full_name) {
      return profile.full_name.split(' ')[0];
    }
    return '';
  };

  return (
    <nav className="border-b bg-ah-white shadow-soft">
      <div className="flex h-16 items-center justify-between px-4 md:px-6">
        <div className="flex items-center space-x-3">
            <Link to="/" className="flex-shrink-0">
              <img alt="Athletic Heroes Logo" className="h-10 w-auto" src={logoUrl} />
            </Link>
            <div className="hidden min-[360px]:flex items-center gap-2">
              <span className="text-muted-foreground font-medium truncate">
                Welcome, {getFirstName() || 'Athlete'}!
              </span>
              
              {!emailConfirmed && (
                <Link to="/email-confirmation">
                  <Badge variant="destructive" className="flex items-center gap-1 cursor-pointer hover:bg-red-600">
                    <AlertTriangle className="w-3 h-3" />
                    Email Not Confirmed
                  </Badge>
                </Link>
              )}

              {emailConfirmed && (
                subLoading ? (
                  <Badge variant="outline" className="text-muted-foreground flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" /> Checking...
                  </Badge>
                ) : isSubscriptionActive ? (
                  <Badge variant="secondary" className="bg-ah-yellow/20 text-ah-yellow-dark hover:bg-ah-yellow/30 border-ah-yellow/50">
                    <Crown className="w-3 h-3 mr-1" /> Premium
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-muted-foreground">
                    Free
                  </Badge>
                )
              )}
            </div>
        </div>
        <div className="flex items-center space-x-2 sm:space-x-4">
          <Link to="/profile">
            <div className="h-9 w-9 rounded-full overflow-hidden border-2 border-ah-magenta">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="Profile"
                  className="h-full w-full object-cover"
                  onError={() => setAvatarUrl(null)}
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center bg-ah-slate/10">
                  <User className="h-4 w-4 text-ah-slate" />
                </div>
              )}
            </div>
          </Link>
          <Button 
            variant="ghost" 
            size="icon"
            onClick={handleSignOut}
            className="text-ah-slate hover:bg-ah-magenta/10 hover:text-ah-magenta"
          >
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;