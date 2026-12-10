import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { supabase } from '@/lib/supabase';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';

const ChangePasswordDialog = ({ open, onOpenChange }) => {
    const [passwordData, setPasswordData] = useState({ new_password: '' });
    const [saving, setSaving] = useState(false);
    const { toast } = useToast();

    const handleChangePassword = async (e) => {
        e.preventDefault();
        if (passwordData.new_password.length < 6) {
            toast({ title: "Password too short", description: "Please use at least 6 characters.", variant: "destructive" });
            return;
        }
        setSaving(true);
        try {
            const { error } = await supabase.auth.updateUser({ password: passwordData.new_password });
            if (error) throw error;
            setPasswordData({ new_password: '' });
            onOpenChange(false);
            toast({ title: "Success", description: "Password updated successfully." });
        } catch (error) {
            toast({ title: "Error updating password", description: error.message, variant: "destructive" });
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Change Password</DialogTitle>
                    <DialogDescription>Enter a new password for your account.</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleChangePassword} className="space-y-4">
                    <div>
                        <Label htmlFor="new_password">New Password</Label>
                        <input id="new_password" type="password" value={passwordData.new_password} onChange={(e) => setPasswordData({ new_password: e.target.value })} className="w-full p-2 mt-1 bg-input text-foreground rounded" />
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                        <Button type="submit" disabled={saving || passwordData.new_password.length < 6}>{saving ? <Loader2 className="animate-spin" /> : 'Save Password'}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default ChangePasswordDialog;