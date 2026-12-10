import React from 'react';
import { Link } from 'react-router-dom';
import SignUpForm from '@/components/auth/SignUpForm';

const SignUp = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="max-w-md w-full space-y-8 p-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold">Create Your Account</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Start your athletic journey today
          </p>
        </div>
        <SignUpForm />
        <p className="text-center text-sm">
          Already have an account?{' '}
          <Link to="/signin" className="text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default SignUp;