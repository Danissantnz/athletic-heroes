import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, CheckCircle2, AlertCircle, Ticket } from 'lucide-react';

const JoinClub = () => {
  const { code } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const normalizedCode = (code || '').trim().toUpperCase();

  const [status, setStatus] = useState('idle'); // idle | redeeming | success | error
  const [message, setMessage] = useState('');
  const [clubName, setClubName] = useState('');

  useEffect(() => {
    if (normalizedCode) {
      localStorage.setItem('ah_pending_club_code', normalizedCode);
    }
  }, [normalizedCode]);

  useEffect(() => {
    const redeem = async () => {
      if (authLoading || !user || !normalizedCode) return;
      setStatus('redeeming');
      try {
        const { data, error } = await supabase.functions.invoke('redeem-club-code', {
          body: { code: normalizedCode },
        });
        if (error || data?.error) {
          throw new Error(data?.error || error?.message || 'Unable to redeem club code.');
        }
        localStorage.removeItem('ah_pending_club_code');
        setClubName(data.clubName || 'your club');
        setStatus('success');
        window.dispatchEvent(new Event('auth-subscription-refresh'));
        setTimeout(() => navigate('/profile', { replace: true }), 1800);
      } catch (err) {
        setStatus('error');
        setMessage(err.message);
      }
    };

    redeem();
  }, [authLoading, user, normalizedCode, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded-full bg-ah-magenta/10 flex items-center justify-center">
            <Ticket className="h-6 w-6 text-ah-magenta" />
          </div>
          <CardTitle className="text-2xl">Join with Club Code</CardTitle>
          <CardDescription>
            Code: <span className="font-mono font-bold text-ah-slate">{normalizedCode || '—'}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-center">
          {authLoading || status === 'redeeming' ? (
            <div className="py-6 flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-ah-magenta" />
              <p className="text-sm text-muted-foreground">Activating your club term access...</p>
            </div>
          ) : !user ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Create your free Athletic Heroes account (or sign in) to automatically unlock your club’s term access — <strong>no credit card required</strong>.
              </p>
              <div className="flex flex-col gap-2">
                <Button asChild className="w-full">
                  <Link to="/signup">Create Account</Link>
                </Button>
                <Button asChild variant="outline" className="w-full">
                  <Link to="/signin">Already have an account? Sign In</Link>
                </Button>
              </div>
            </div>
          ) : status === 'success' ? (
            <div className="py-4 space-y-2">
              <CheckCircle2 className="h-10 w-10 text-green-600 mx-auto" />
              <h3 className="font-semibold text-lg text-green-800">Welcome to {clubName}!</h3>
              <p className="text-sm text-muted-foreground">Your term access is active. Redirecting you into the app...</p>
            </div>
          ) : status === 'error' ? (
            <div className="py-4 space-y-4">
              <AlertCircle className="h-10 w-10 text-red-500 mx-auto" />
              <p className="text-sm text-red-600">{message}</p>
              <Button onClick={() => navigate('/subscription')} variant="outline" className="w-full">
                Go to Subscription Page
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
};

export default JoinClub;
