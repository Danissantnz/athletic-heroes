import React, { useState } from 'react';
import { useLocation, Link, Outlet } from 'react-router-dom';
import { useSubscription } from '@/hooks/useSubscription';
import { Lock, Loader2, Sparkles, ShieldCheck, AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const ProtectedSubscriptionRoute = ({ children }) => {
  const { hasAccess, loading: subLoading, error: subError, refreshSubscription } = useSubscription();
  const { isAdmin } = useAuth();
  const location = useLocation();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefreshAccess = async () => {
    setRefreshing(true);
    try {
      await refreshSubscription();
    } finally {
      setRefreshing(false);
    }
  };

  if (subLoading || refreshing) {
    return (
      <div className="flex items-center justify-center min-h-[50vh] w-full">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  // If user does not have premium access (and not admin), show upgrade screen
  if (!hasAccess) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] px-4 animate-in fade-in zoom-in duration-300 w-full">
        {subError && (
          <Alert variant="destructive" className="max-w-md w-full mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Notice</AlertTitle>
            <AlertDescription>
              We couldn’t verify your subscription right now. Please try refreshing access again shortly.
            </AlertDescription>
          </Alert>
        )}

        <Card className="w-full max-w-md shadow-xl border-2 border-primary/20">
          <CardHeader className="text-center space-y-4">
            <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-2">
              <Lock className="h-8 w-8 text-primary" />
            </div>
            <CardTitle className="text-2xl font-bold">Premium Feature</CardTitle>
            <CardDescription className="text-lg">
              This content is available exclusively to Athletic Heroes subscribers with an active subscription.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-muted/50 rounded-lg p-4 space-y-3">
              <div className="flex items-center gap-3">
                <Sparkles className="h-5 w-5 text-amber-500" />
                <span className="text-sm font-medium">Full access to training phases</span>
              </div>
            </div>
            <Button asChild className="w-full h-12 text-lg" size="lg">
              <Link to="/subscription" state={{ from: location }}>Unlock Access Now</Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleRefreshAccess}
              disabled={refreshing}
            >
              {refreshing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="mr-2 h-4 w-4" />
              )}
              I already paid — refresh access
            </Button>
            <div className="text-center">
              <Link to="/profile" className="text-sm text-muted-foreground hover:text-foreground underline">Back to Profile</Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
      {isAdmin && (
        <div className="fixed bottom-4 right-4 z-50 pointer-events-none opacity-50">
          <div className="flex items-center gap-1 bg-black/80 text-white text-xs px-2 py-1 rounded-full border border-amber-500/30">
            <ShieldCheck className="w-3 h-3 text-amber-500" /> Admin Access
          </div>
        </div>
      )}
      {children || <Outlet />}
    </>
  );
};

export default ProtectedSubscriptionRoute;