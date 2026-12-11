import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import SignInForm from '@/components/auth/SignInForm';
import AuthShell from '@/components/auth/AuthShell';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

const SignIn = () => {
  const [searchParams] = useSearchParams();
  const [showExpiredAlert, setShowExpiredAlert] = useState(false);

  useEffect(() => {
    if (searchParams.get('expired') === 'true') {
      setShowExpiredAlert(true);
      window.history.replaceState({}, '', '/signin');
    }
  }, [searchParams]);

  return (
    <AuthShell
      title="Welcome Back!"
      subtitle="Sign in to continue your training journey"
      footer={
        <div className="space-y-2 text-center text-sm">
          <p className="text-slate-600">
            Don&apos;t have an account?{' '}
            <Link to="/signup" className="font-semibold text-primary hover:underline">
              Sign up
            </Link>
          </p>
          <p className="text-xs text-slate-500">
            Have a Club Access Code?{' '}
            <Link to="/signup" className="font-medium text-slate-700 hover:text-primary underline">
              Create your account &amp; enter it here
            </Link>
          </p>
        </div>
      }
    >
      {showExpiredAlert && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Your session has expired. Please log in again.
          </AlertDescription>
        </Alert>
      )}

      <SignInForm />
    </AuthShell>
  );
};

export default SignIn;
