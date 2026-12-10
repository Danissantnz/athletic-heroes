import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, AlertCircle } from 'lucide-react';
import ForgotPasswordDialog from './ForgotPasswordDialog';

const SignInForm = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const { data, error } = await signIn(email, password);
      
      if (error) throw error;
      
      // Additional validation to ensure we have a valid session
      if (!data?.session?.access_token) {
        throw new Error('Authentication successful but no access token received.');
      }
      
      if (data?.user) {
        toast({
          title: "Success!",
          description: "You have been successfully logged in.",
        });
        navigate('/');
      }
    } catch (error) {
      console.error('Sign in error:', error.message);
      
      let displayError = 'Invalid email or password. Please try again.';
      let errorTitle = "Login Failed";
      
      // Specific handling for unconfirmed email
      if (error.message === 'Email not confirmed' || error.message.includes('Email not confirmed')) {
        displayError = 'Please verify your email address before signing in. Check your inbox for the confirmation link.';
        errorTitle = "Email Verification Required";
      } else if (error.message.includes('Invalid login credentials')) {
        displayError = 'Invalid email or password. Please try again.';
      } else if (error.message.includes('no access token')) {
        displayError = 'Login failed due to a system error. Please try again later.';
      }

      toast({
        title: errorTitle,
        description: displayError,
        variant: "destructive",
      });
      setError(displayError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border px-3 py-2"
            disabled={loading}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border px-3 py-2"
            disabled={loading}
            required
          />
          <button
            type="button"
            onClick={() => setShowForgotPassword(true)}
            className="text-sm text-primary hover:underline mt-1"
          >
            Forgot password?
          </button>
        </div>
        
        {error && (
          <div className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-md p-3 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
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
              Signing In...
            </>
          ) : (
            'Sign In'
          )}
        </Button>
      </form>

      <ForgotPasswordDialog 
        open={showForgotPassword} 
        onOpenChange={setShowForgotPassword}
      />
    </>
  );
};

export default SignInForm;