import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Mail, Loader2, ArrowRight } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';

const EmailConfirmationPage = () => {
  const { user, emailConfirmed } = useAuth();
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  // If they are already confirmed, redirect them to the app
  if (emailConfirmed) {
    return <Navigate to="/" replace />;
  }

  const handleResendEmail = async () => {
    if (!user?.email) return;
    
    setLoading(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: user.email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`
        }
      });

      if (error) throw error;

      toast({
        title: "Email Sent!",
        description: "A new confirmation link has been sent to your email address.",
      });
    } catch (error) {
      console.error('Error resending email:', error);
      toast({
        title: "Failed to send email",
        description: error.message || "Please try again later.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="max-w-md w-full bg-card border rounded-lg shadow-sm p-8 text-center">
        <div className="h-16 w-16 bg-sky-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <Mail className="h-8 w-8 text-sky-600" />
        </div>
        
        <h2 className="text-2xl font-bold mb-4">Confirm Your Email</h2>
        
        <p className="text-muted-foreground mb-6">
          Check your email for a confirmation link. You must confirm your email to access Athletic Heroes.
        </p>

        <div className="bg-sky-50 text-sky-800 rounded-md p-4 mb-6 text-sm text-left">
          We sent a link to <strong className="font-semibold">{user?.email}</strong>. 
          Click it to verify your account.
        </div>

        <div className="space-y-4">
          <Button 
            onClick={handleResendEmail} 
            disabled={loading}
            className="w-full"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              'Resend Confirmation Email'
            )}
          </Button>

          <Button 
            variant="outline" 
            onClick={() => {
              // Reload page to re-check auth state easily
              window.location.reload();
            }}
            className="w-full"
          >
            I've confirmed my email <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default EmailConfirmationPage;