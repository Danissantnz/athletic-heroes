import React from 'react';
import { Link } from 'react-router-dom';
import SignUpForm from '@/components/auth/SignUpForm';
import AuthShell from '@/components/auth/AuthShell';

const SignUp = () => {
  return (
    <AuthShell
      title="Create Your Account"
      subtitle="Start your athletic journey today — tennis, padel & pickleball"
      footer={
        <p className="text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/signin" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <SignUpForm />
    </AuthShell>
  );
};

export default SignUp;
