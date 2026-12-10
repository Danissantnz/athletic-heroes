import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import SignInForm from '@/components/auth/SignInForm';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

const SignIn = () => {
  const [searchParams] = useSearchParams();
  const [showExpiredAlert, setShowExpiredAlert] = useState(false);

  useEffect(() => {
    if (searchParams.get('expired') === 'true') {
      setShowExpiredAlert(true);
      // Clean up the URL parameter without refreshing the page
      window.history.replaceState({}, '', '/signin');
    }
  }, [searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="max-w-md w-full space-y-8 p-8">
        <div className="text-center">
          <div className="flex justify-center mb-6">
            <img 
              src="https://storage.googleapis.com/hostinger-horizons-assets-prod/b115bb1d-b2b6-4f7c-897c-60ae75aef387/61b37efdecdc0b4f9dd373cb18771d66.png"
              alt="Athletic Heroes Logo"
              className="w-[140px] h-auto"
            />
          </div>
          <h2 className="text-3xl font-bold">Welcome Back!</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign in to continue your training journey
          </p>
        </div>

        {showExpiredAlert && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Your session has expired. Please log in again.
            </AlertDescription>
          </Alert>
        )}

        <SignInForm />
        
        <p className="text-center text-sm">
          Don't have an account?{' '}
          <Link to="/signup" className="text-primary hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
};

export default SignIn;