import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const SignUpForm = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [clubCode, setClubCode] = useState(() => localStorage.getItem('ah_pending_club_code') || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (password !== confirmPassword) {
      setError("Passwords don't match. Please try again.");
      return;
    }

    try {
      setLoading(true);

      const cleanedClubCode = clubCode.trim().toUpperCase();
      if (cleanedClubCode) {
        localStorage.setItem('ah_pending_club_code', cleanedClubCode);
      }

      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            age: parseInt(age),
            ...(cleanedClubCode ? { club_code: cleanedClubCode } : {})
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`
        }
      });

      if (signUpError) throw signUpError;

      if (!data?.user) {
        throw new Error('Sign up failed to create user. Please try again.');
      }

      toast({
        title: "Account Created!",
        description: "Check your email for a confirmation link before you can access Athletic Heroes.",
        duration: 6000,
      });
      
      navigate('/email-confirmation');

    } catch (error) {
      console.error('Sign up error:', error);
      const errorMessage = getErrorMessage(error.message);
      setError(errorMessage);
      toast({
        title: "Sign Up Failed",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getErrorMessage = (errorMessage) => {
    if (errorMessage.includes('User already registered')) {
      return 'This email is already registered. Please try signing in instead.';
    }
    if (errorMessage.includes('Password should be')) {
      return 'Password should be at least 6 characters long.';
    }
    if (errorMessage.includes('valid email')) {
      return 'Please enter a valid email address.';
    }
    return 'An error occurred during sign up. Please try again.';
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Full Name</label>
        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="w-full rounded-md border px-3 py-2 text-foreground"
          required
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Age</label>
        <input
          type="number"
          value={age}
          onChange={(e) => setAge(e.target.value)}
          min="1"
          className="w-full rounded-md border px-3 py-2 text-foreground"
          required
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-md border px-3 py-2 text-foreground"
          required
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-md border px-3 py-2 text-foreground"
          required
          minLength={8}
        />
        <p className="text-xs text-muted-foreground mt-1">
          At least 8 characters, including an uppercase letter, lowercase letter, and a number.
        </p>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Confirm Password</label>
        <input
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="w-full rounded-md border px-3 py-2 text-foreground"
          required
          minLength={8}
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">
          Club / Coach Access Code <span className="text-xs font-normal text-muted-foreground">(optional)</span>
        </label>
        <input
          type="text"
          value={clubCode}
          onChange={(e) => setClubCode(e.target.value.toUpperCase())}
          placeholder="e.g. TEATATU26"
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-foreground font-mono uppercase tracking-wider focus:border-primary focus:outline-none"
        />
        <p className="text-xs text-muted-foreground mt-1">
          Joining through a club or coach? Enter their code to unlock term access with no credit card needed — or leave blank to sign up individually.
        </p>
      </div>

      {error && (
        <div className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-md p-3">
          {error}
        </div>
      )}

      <Button 
        type="submit" 
        className="w-full"
        disabled={loading}
      >
        {loading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Creating Account...
          </>
        ) : (
          'Sign Up'
        )}
      </Button>
    </form>
  );
};

export default SignUpForm;