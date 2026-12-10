import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/ui/use-toast';
import { Loader2 } from 'lucide-react';

const AuthCallback = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [status, setStatus] = useState('verifying'); // verifying, success, error

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        // Parse URL parameters for PKCE flow (code) or implicit flow (hash)
        const url = new URL(window.location.href);
        const code = url.searchParams.get('code');
        
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const errorDescription = url.searchParams.get('error_description') || hashParams.get('error_description');
        const errorParam = url.searchParams.get('error') || hashParams.get('error');

        if (errorParam || errorDescription) {
          throw new Error(errorDescription || errorParam || 'Authentication failed');
        }

        // If using PKCE flow, exchange the code for a session
        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) throw exchangeError;
        }

        // Retrieve the established session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) throw sessionError;

        if (!session) {
          throw new Error('No session found. Please try logging in directly.');
        }

        const user = session.user;

        if (user) {
          // Ensure profile exists or is updated upon successful email confirmation
          const { error: profileError } = await supabase
            .from('profiles')
            .upsert([
              {
                id: user.id,
                full_name: user.user_metadata?.full_name || 'Hero',
                age: user.user_metadata?.age || null,
                current_phase: 1,
                updated_at: new Date().toISOString(),
              }
            ], { onConflict: 'id' });

          if (profileError) {
            console.error('Error creating/updating profile during callback:', profileError);
            // Non-blocking error, continue to login
          }

          setStatus('success');
          toast({
            title: "Email Verified!",
            description: "Your account is fully activated. Logging you in...",
          });

          // Give a short delay to see the success state before redirecting
          setTimeout(() => {
            navigate('/start-here', { replace: true });
          }, 1500);
        } else {
          throw new Error('User data missing from session');
        }
      } catch (err) {
        console.error('Auth callback error:', err);
        setStatus('error');
        toast({
          title: "Verification Failed",
          description: err.message || "Could not verify your account. The link may be expired or invalid.",
          variant: "destructive"
        });
        
        setTimeout(() => {
          navigate('/signin', { replace: true });
        }, 3000);
      }
    };

    handleAuthCallback();
  }, [navigate, toast]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="text-center p-8 max-w-md w-full bg-card border rounded-lg shadow-sm">
        {status === 'verifying' && (
          <div className="space-y-4">
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
            <h2 className="text-2xl font-bold">Verifying your account...</h2>
            <p className="text-muted-foreground text-sm">Please wait while we confirm your email address. Do not close this window.</p>
          </div>
        )}
        
        {status === 'success' && (
          <div className="space-y-4 animate-in fade-in zoom-in duration-300">
            <div className="h-12 w-12 rounded-full bg-green-100 text-green-600 flex items-center justify-center mx-auto mb-4">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-green-700">Verification Complete!</h2>
            <p className="text-muted-foreground text-sm">Taking you to your dashboard...</p>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-4 animate-in fade-in zoom-in duration-300">
            <div className="h-12 w-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-red-700">Verification Failed</h2>
            <p className="text-muted-foreground text-sm">Redirecting you to sign in...</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuthCallback;