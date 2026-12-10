import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Settings, Pencil, Lock, LogOut, CreditCard, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useAnimation } from '@/contexts/AnimationContext';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscription } from '@/hooks/useSubscription';
import { useToast } from '@/components/ui/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from '@/lib/customSupabaseClient';
import CollapsibleSection from './CollapsibleSection';
import EditProfileDialog from './EditProfileDialog';
import ChangePasswordDialog from './ChangePasswordDialog';

const SettingsSection = ({ profile, onProfileUpdate }) => {
    const { signOut, user, isCoach } = useAuth();
    const { isSubscribed, subscription } = useSubscription();
    const subId = subscription?.stripe_subscription_id || '';
    const isCompCoach = isCoach || subId.startsWith('comp_');
    const isClubSub = !isCompCoach && subId.startsWith('club_');
    const hasValidRenewalDate = Boolean(
        subscription?.current_period_end &&
        new Date(subscription.current_period_end).getFullYear() > 1971
    );
    const navigate = useNavigate();
    const { toast } = useToast();
    const { animationsEnabled, setAnimationsEnabled } = useAnimation();
    const [editMode, setEditMode] = useState(false);
    const [changePasswordMode, setChangePasswordMode] = useState(false);
    const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
    const [cancelling, setCancelling] = useState(false);

    const handleSignOut = async () => {
        await signOut();
        navigate('/signin');
    };

    const handleCancelSubscription = async () => {
        if (!user) return;
        setCancelling(true);
        try {
            const { data, error } = await supabase.functions.invoke('create-billing-portal-session', {
                body: { userId: user.id }
            });

            if (error) {
                throw error;
            }
            
            if (!data?.portalUrl) {
                throw new Error(data?.error || 'Failed to create billing portal session');
            }

            // Redirect to Stripe Customer Portal
            window.location.href = data.portalUrl;
            
        } catch (error) {
            console.error('Error opening billing portal:', error);
            toast({
                title: "Error",
                description: "Unable to access the billing portal. Please try again later.",
                variant: "destructive"
            });
            setCancelling(false);
            setCancelDialogOpen(false);
        }
    };

    return (
        <>
            <CollapsibleSection title="Profile Settings" icon={Settings}>
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <Label htmlFor="animation-switch" className="flex items-center gap-2 font-semibold">
                            <Settings className="h-4 w-4" />
                            Enable Animations
                        </Label>
                        <Switch
                            id="animation-switch"
                            checked={animationsEnabled}
                            onCheckedChange={setAnimationsEnabled}
                        />
                    </div>
                    
                    <div className="rounded-lg border p-4 bg-muted/20 space-y-3">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <CreditCard className="h-4 w-4 text-primary" />
                                <span className="font-semibold text-sm">Subscription Status</span>
                            </div>
                            <span className={`text-xs font-bold px-2 py-1 rounded-full ${isSubscribed ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                                {isCompCoach ? 'PARTNER COACH' : isClubSub ? 'CLUB ACCESS' : isSubscribed ? 'ACTIVE' : 'FREE / INACTIVE'}
                            </span>
                        </div>
                        
                        {isCompCoach ? (
                            <div className="text-xs text-muted-foreground">
                                <p>Complimentary Partner Coach access — all 3 phases unlocked.</p>
                            </div>
                        ) : isClubSub ? (
                            <div className="text-xs text-muted-foreground">
                                <p>
                                    Club Programme access
                                    {hasValidRenewalDate ? ` — active until ${new Date(subscription.current_period_end).toLocaleDateString()}` : ''}.
                                </p>
                            </div>
                        ) : isSubscribed && hasValidRenewalDate ? (
                            <div className="text-xs text-muted-foreground">
                                <p>Renews: {new Date(subscription.current_period_end).toLocaleDateString()}</p>
                            </div>
                        ) : null}
                        
                        <div className="flex gap-2 mt-2">
                             <Button variant="outline" size="sm" asChild className="flex-1">
                                <Link to={isCompCoach ? '/coach' : '/subscription'}>
                                    {isCompCoach ? 'Open Coach Portal' : isSubscribed ? 'Manage Plan' : 'Upgrade Now'}
                                </Link>
                            </Button>
                            
                            {isSubscribed && !isCompCoach && !isClubSub && (
                                <Button 
                                    variant="destructive" 
                                    size="sm" 
                                    onClick={() => setCancelDialogOpen(true)}
                                    className="flex-1"
                                    disabled={cancelling}
                                >
                                    {cancelling ? 'Loading...' : 'Cancel'}
                                </Button>
                            )}
                        </div>
                    </div>

                    <Button variant="outline" onClick={() => setEditMode(true)} className="w-full justify-start">
                        <Pencil className="mr-2 h-4 w-4" /> Edit Profile
                    </Button>
                    <Button variant="outline" onClick={() => setChangePasswordMode(true)} className="w-full justify-start">
                        <Lock className="mr-2 h-4 w-4" /> Change Password
                    </Button>
                     <Button variant="destructive" onClick={handleSignOut} className="w-full justify-start">
                        <LogOut className="mr-2 h-4 w-4" /> Sign Out
                    </Button>
                </div>
            </CollapsibleSection>

            <EditProfileDialog 
                open={editMode} 
                onOpenChange={setEditMode} 
                profileData={profile}
                onProfileUpdate={onProfileUpdate}
            />
            <ChangePasswordDialog 
                open={changePasswordMode} 
                onOpenChange={setChangePasswordMode} 
            />

            <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Manage Subscription?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You will be redirected to the secure Stripe billing portal to manage or cancel your subscription.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={cancelling}>Go Back</AlertDialogCancel>
                        <AlertDialogAction 
                            onClick={(e) => {
                                e.preventDefault();
                                handleCancelSubscription();
                            }} 
                            className="bg-destructive hover:bg-destructive/90"
                            disabled={cancelling}
                        >
                            {cancelling ? 'Redirecting...' : 'Yes, Manage'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};

export default SettingsSection;