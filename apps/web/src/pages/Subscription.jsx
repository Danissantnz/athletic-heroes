import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Check, Shield, Zap, Star, Loader2, CreditCard, AlertCircle, Link as LinkIcon, ExternalLink, RefreshCw, Ticket, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscription } from '@/hooks/useSubscription';
import { usePricing } from '@/hooks/usePricing';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Input } from '@/components/ui/input';
import { format } from 'date-fns';
import { fetchStripePrices } from '@/lib/stripe-config';

const MAX_CONFIRM_ATTEMPTS = 8;
const CONFIRM_POLL_MS = 2000;

const Subscription = () => {
  const { user, isAdmin, isCoach } = useAuth();
  const { isSubscribed, allSubscriptions, refreshSubscription, loading: subscriptionLoading, error: subscriptionError } = useSubscription();
  const { pricingPlans, loading: pricingLoading, error: pricingError } = usePricing();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [managing, setManaging] = useState(false);
  const [processingType, setProcessingType] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [livePrices, setLivePrices] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [confirmFailed, setConfirmFailed] = useState(false);
  const [checkoutSessionId, setCheckoutSessionId] = useState(null);
  const confirmRunRef = useRef(0);

  // Club / Coach access code state
  const [clubCode, setClubCode] = useState(() => localStorage.getItem('ah_pending_club_code') || '');
  const [redeemingCode, setRedeemingCode] = useState(false);

  const handleRedeemClubCode = async (e) => {
    e.preventDefault();
    const cleaned = clubCode.trim().toUpperCase();
    if (!cleaned) return;
    setRedeemingCode(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase.functions.invoke('redeem-club-code', {
        body: { code: cleaned },
      });
      if (error || data?.error) {
        throw new Error(data?.error || error?.message || 'Unable to redeem club code.');
      }
      localStorage.removeItem('ah_pending_club_code');
      setClubCode('');
      toast({
        title: `Welcome to ${data.clubName}!`,
        description: 'Your club term access is now active — no credit card required.',
      });
      await refreshSubscription();
      window.dispatchEvent(new Event('auth-subscription-refresh'));
    } catch (err) {
      setErrorMsg(err.message);
      toast({
        title: 'Club Code Error',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setRedeemingCode(false);
    }
  };

  // Admin linking state
  const [linkInput, setLinkInput] = useState('');
  const [linkUserId, setLinkUserId] = useState('');
  const [isLinking, setIsLinking] = useState(false);

  const runConfirmationPoll = async (sessionId) => {
    const runId = ++confirmRunRef.current;
    setConfirming(true);
    setConfirmFailed(false);
    setCheckoutSessionId(sessionId || null);

    let activated = false;
    let confirmedSubscription = null;
    try {
      for (let attempt = 0; attempt < MAX_CONFIRM_ATTEMPTS; attempt++) {
        // Abort if a newer confirmation run started or the component unmounted this run.
        if (confirmRunRef.current !== runId) return;

        const activeSub = await refreshSubscription(sessionId || null);
        activated = !!activeSub;
        if (activated) { confirmedSubscription = activeSub; break; }

        if (attempt < MAX_CONFIRM_ATTEMPTS - 1) {
          await new Promise((resolve) => setTimeout(resolve, CONFIRM_POLL_MS));
        }
      }
    } catch (err) {
      console.error('Subscription confirmation poll failed:', err);
    }

    // Only the latest run may update UI
    if (confirmRunRef.current !== runId) return;

    setConfirming(false);
    if (activated) {
      setConfirmFailed(false);
      toast({
        title: confirmedSubscription?.status === 'trialing' ? 'Your free trial is active!' : 'Subscription active!',
        description: 'Your subscription has been confirmed by Stripe. Premium content is now unlocked.',
        variant: 'default',
      });
      // Clear any leftover success params without retriggering confirmation
      window.history.replaceState({}, document.title, window.location.pathname);
    } else {
      setConfirmFailed(true);
      toast({
        title: 'Still confirming your subscription',
        description:
          'We couldn’t confirm your subscription yet. Tap “Check status again” below, or try again in a moment.',
        variant: 'default',
      });
    }
  };

  useEffect(() => {
    // Fetch live prices from secrets to override potentially stale DB entries
    fetchStripePrices(true).then((prices) => {
      if (prices) setLivePrices(prices);
    });

    if (user) setLinkUserId(user.id);

    const query = new URLSearchParams(window.location.search);
    const success = query.get('success') === 'true';
    const sessionId = query.get('session_id');
    const canceled = query.get('canceled') === 'true';

    if (success) {
      // Strip query immediately so effect re-runs / remounts cannot loop forever,
      // but keep session_id in component state for the poll + manual retry.
      window.history.replaceState({}, document.title, window.location.pathname);
      runConfirmationPoll(sessionId);
    } else if (canceled) {
      toast({ title: 'Cancelled', description: 'Checkout was cancelled.', variant: 'default' });
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    return () => {
      // Invalidate in-flight poll on unmount only — do not leave confirming stuck.
      confirmRunRef.current += 1;
    };
    // Intentionally run once on mount for return-from-Stripe handling.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const handleRetryConfirmation = () => {
    runConfirmationPoll(checkoutSessionId);
  };

  const handleSubscribe = async (stripePriceId) => {
    if (!user) {
      toast({ title: 'Authentication Required', description: 'Please log in.', variant: 'destructive' });
      return;
    }

    setProcessingType(stripePriceId);
    setLoading(true);
    setErrorMsg(null);
    setConfirmFailed(false);

    try {
      const { data, error } = await supabase.functions.invoke('create-checkout-session', {
        body: {
          priceId: stripePriceId,
        },
      });

      if (error) {
        let message = 'Unable to start checkout. Please try again.';
        try {
          const details = await error.context?.json();
          if (details?.error) message = details.error;
        } catch { /* Keep the friendly fallback. */ }
        throw new Error(message);
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      if (data?.sessionUrl) {
        window.location.href = data.sessionUrl;
      } else {
        throw new Error('Missing checkout URL.');
      }
    } catch (error) {
      console.error(`Checkout error:`, error);
      setErrorMsg(error.message || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
      setProcessingType(null);
    }
  };

  const handleManageSubscription = async () => {
    if (!user) return;
    setManaging(true);
    try {
      const { data, error } = await supabase.functions.invoke('create-billing-portal-session', {
        body: { userId: user.id },
      });

      if (error) throw error;
      if (!data?.portalUrl) throw new Error(data?.error || 'Failed to create billing portal session');

      window.location.href = data.portalUrl;
    } catch (error) {
      console.error('Error opening billing portal:', error);
      toast({
        title: 'Error',
        description: 'Unable to access the billing portal. Please try again later.',
        variant: 'destructive',
      });
    } finally {
      setManaging(false);
    }
  };

  const handleAdminLink = async () => {
    if (!linkInput || !linkUserId) return;
    setIsLinking(true);
    try {
      const customerIds = linkInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const { data, error } = await supabase.functions.invoke('link-stripe-customers', {
        body: { userId: linkUserId, customerIds },
      });
      if (error) throw error;
      if (data.error) throw new Error(data.error);

      toast({ title: 'Success', description: data.message, variant: 'default' });
      setLinkInput('');
      refreshSubscription();
    } catch (error) {
      toast({ title: 'Linking Failed', description: error.message, variant: 'destructive' });
    } finally {
      setIsLinking(false);
    }
  };

  const getFeatureIcon = (index) => {
    if (index === 0) return <Zap className="h-4 w-4 text-ah-magenta flex-shrink-0" />;
    if (index === 1) return <Star className="h-4 w-4 text-ah-magenta flex-shrink-0" />;
    return <Shield className="h-4 w-4 text-ah-magenta flex-shrink-0" />;
  };

  const formatBillingDate = (dateString) => {
    if (!dateString) return 'No active subscription';
    try {
      return format(new Date(dateString), 'MMMM d, yyyy');
    } catch (e) {
      return 'Invalid Date';
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <div className="text-center mb-12 space-y-4">
        <h1 className="text-4xl font-bold tracking-tight">Unlock Your Full Potential</h1>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Get access to all training phases, advanced metrics, and the complete Athletic Heroes journey.
        </p>
      </div>

      {isAdmin && (
        <Card className="mb-8 border-amber-500/50 bg-amber-500/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Shield className="h-5 w-5 text-amber-500" />
              Admin: Link Stripe Customers
            </CardTitle>
            <CardDescription>Manually link legacy Stripe customer IDs to a user account.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                placeholder="User ID (defaults to you)"
                value={linkUserId}
                onChange={(e) => setLinkUserId(e.target.value)}
                className="bg-background text-foreground"
              />
              <Input
                placeholder="cus_123, cus_456"
                value={linkInput}
                onChange={(e) => setLinkInput(e.target.value)}
                className="bg-background text-foreground"
              />
              <Button onClick={handleAdminLink} disabled={isLinking || !linkInput} className="shrink-0">
                {isLinking ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <LinkIcon className="h-4 w-4 mr-2" />}
                Link IDs
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {confirming && (
        <Alert className="mb-8 max-w-2xl mx-auto border-primary/30 bg-primary/5">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          <AlertTitle>Confirming your subscription…</AlertTitle>
          <AlertDescription>
            We&apos;re checking your subscription with Stripe. This usually takes a few seconds.
          </AlertDescription>
        </Alert>
      )}

      {confirmFailed && !confirming && (
        <Alert className="mb-8 max-w-2xl mx-auto border-amber-300 bg-amber-50">
          <AlertCircle className="h-4 w-4 text-amber-600" />
          <AlertTitle className="text-amber-900">Subscription not confirmed yet</AlertTitle>
          <AlertDescription className="text-amber-800 space-y-3">
            <p>
              We couldn&apos;t confirm an active subscription on this account yet. Stay signed in with the same email you used at checkout, then check again. If the problem continues, contact support before trying checkout again.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRetryConfirmation}
              className="border-amber-400 bg-white hover:bg-amber-100"
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Check status again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {errorMsg && (
        <Alert variant="destructive" className="mb-8 max-w-2xl mx-auto">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{errorMsg}</AlertDescription>
        </Alert>
      )}

      {subscriptionError && (
        <Alert variant="destructive" className="mb-8 max-w-2xl mx-auto">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Subscription verification unavailable</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>We couldn’t verify your account with Stripe. Please try again before starting checkout.</p>
            <Button type="button" variant="outline" size="sm" onClick={() => refreshSubscription()} disabled={subscriptionLoading}>Check status again</Button>
          </AlertDescription>
        </Alert>
      )}

      {pricingError && (
        <Alert variant="destructive" className="mb-8 max-w-2xl mx-auto">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Pricing unavailable</AlertTitle>
          <AlertDescription>{pricingError}</AlertDescription>
        </Alert>
      )}

      {isSubscribed && allSubscriptions && allSubscriptions.length > 0 && (
        <div className="mb-12 space-y-4">
          {allSubscriptions.map((sub, idx) => {
            const billingDate = formatBillingDate(sub.current_period_end);
            const isCompCoach = isCoach || String(sub.stripe_subscription_id || '').startsWith('comp_');
            const isClubSub = sub.plan_type === 'club' || String(sub.stripe_subscription_id || '').startsWith('club_');
            return (
              <div
                key={sub.id || idx}
                className="bg-primary/10 border border-primary/20 rounded-lg p-6 flex flex-col sm:flex-row items-center justify-between gap-4"
              >
                <div>
                  <h3 className="font-semibold text-lg flex items-center gap-2">
                    <Check className="h-5 w-5 text-green-500" />
                    {isCompCoach
                      ? 'Partner Coach Account Active'
                      : isClubSub
                        ? 'Club Term Membership Active'
                        : sub.status === 'trialing'
                          ? '7-Day Free Trial Active'
                          : `Active Subscription (${sub.plan_type || sub.planType || 'Premium'})`}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {isCompCoach
                      ? 'Full complimentary access to all 3 phases and the Coach Portal.'
                      : isClubSub
                        ? <>Club term access ends: <span className="font-medium text-foreground">{billingDate}</span></>
                        : <>{sub.status === 'trialing' ? 'Trial ends / first billing date' : 'Current period ends'}: <span className="font-medium text-foreground">{billingDate}</span></>}
                  </p>
                  {isAdmin && sub._customerId && (
                    <p className="text-xs text-muted-foreground mt-1 opacity-70">
                      Source Customer ID: {sub._customerId}
                    </p>
                  )}
                </div>
                {isCompCoach ? (
                  <Button asChild variant="default" className="shrink-0 w-full sm:w-auto">
                    <Link to="/coach">
                      <Users className="mr-2 h-4 w-4" />
                      Open Coach Portal
                    </Link>
                  </Button>
                ) : !isClubSub ? (
                  <Button
                    onClick={handleManageSubscription}
                    disabled={managing}
                    variant="outline"
                    className="shrink-0 w-full sm:w-auto border-primary/20 hover:bg-primary/10"
                  >
                    {managing ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <ExternalLink className="mr-2 h-4 w-4" />
                    )}
                    Manage Subscription
                  </Button>
                ) : null}
              </div>
            );
          })}

          {allSubscriptions.length > 1 && (
            <Alert className="bg-amber-50 border-amber-200">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              <AlertTitle className="text-amber-800">Multiple Subscriptions Detected</AlertTitle>
              <AlertDescription className="text-amber-700">
                We found active subscriptions across multiple linked accounts. Please contact support if you need to
                consolidate them.
              </AlertDescription>
            </Alert>
          )}
        </div>
      )}

      {!isSubscribed && !isCoach && (
        <Card className="mb-10 max-w-4xl mx-auto border-2 border-ah-magenta/25 bg-ah-magenta/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Ticket className="h-5 w-5 text-ah-magenta" />
              Have a Club or Coach Access Code?
            </CardTitle>
            <CardDescription>
              If your tennis club or coach enrolled your child in Athletic Heroes for the term, enter your club code below — no credit card required.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleRedeemClubCode} className="flex flex-col sm:flex-row gap-3">
              <Input
                placeholder="Enter club code (e.g. TEATATU26)"
                value={clubCode}
                onChange={(e) => setClubCode(e.target.value.toUpperCase())}
                className="bg-white font-mono uppercase tracking-wider"
                disabled={redeemingCode}
              />
              <Button type="submit" disabled={redeemingCode || !clubCode.trim()} className="shrink-0">
                {redeemingCode ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                Unlock Club Access
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {pricingLoading ? (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-8 items-start max-w-4xl mx-auto">
          {pricingPlans.map((plan, index) => {
            const isAnnual = plan.billing_period === 'year';

            // Determine if this is the currently active plan
            const isCurrentPlan =
              isSubscribed &&
              allSubscriptions.some(
                (s) =>
                  s.plan_type === plan.billing_period ||
                  s.planType === plan.billing_period ||
                  s.plan_id === plan.id,
              );

            // Get dynamic price ID from edge function if available, fallback to DB value
            let dynamicPriceId = plan.stripe_price_id;
            if (livePrices) {
              if (isAnnual && livePrices.annual) {
                dynamicPriceId = livePrices.annual;
              } else if (!isAnnual && livePrices.monthly) {
                dynamicPriceId = livePrices.monthly;
              }
            }

            // Logic for the button text and state
            let buttonText = 'Continue to Secure Checkout';
            let buttonVariant = 'default';
            let isDisabled = loading || !!processingType || confirming || subscriptionLoading || (!!subscriptionError && !isSubscribed);
            let onClick = () => handleSubscribe(dynamicPriceId);

            if (isSubscribed) {
              if (isCurrentPlan) {
                buttonText = 'Already Subscribed';
                buttonVariant = 'secondary';
                isDisabled = true;
                onClick = undefined;
              } else {
                buttonText = 'Manage or Change Plan';
                buttonVariant = 'outline';
                isDisabled = managing;
                onClick = handleManageSubscription;
              }
            }

            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card
                  className={`relative overflow-hidden transition-all duration-300 h-full flex flex-col ${
                    isCurrentPlan
                      ? 'border-primary shadow-md ring-1 ring-primary'
                      : 'hover:border-primary/40 hover:shadow-sm'
                  }`}
                >
                  {isAnnual && (
                    <div className="absolute top-0 right-0 bg-ah-yellow text-black text-xs font-bold px-3 py-1 rounded-bl-lg">
                      BEST VALUE
                    </div>
                  )}
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 mb-2">
                      {isAnnual ? (
                        <Star className="h-5 w-5 text-ah-yellow" />
                      ) : (
                        <Zap className="h-5 w-5 text-primary" />
                      )}
                      {plan.plan_name}
                    </CardTitle>
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-bold">${plan.price}</span>
                      <span className="text-muted-foreground font-normal text-sm">
                        NZD / {isAnnual ? 'year' : 'month'}
                      </span>
                    </div>
                    <CardDescription className="pt-2 text-sm">{plan.description}</CardDescription>
                    {!isSubscribed && <p className="text-sm font-medium text-primary pt-2">7 days free for eligible new subscribers</p>}
                  </CardHeader>
                  <CardContent className="space-y-4 flex-grow">
                    <div className="h-px w-full bg-border/60 mb-4" />
                    <ul className="space-y-3 text-sm">
                      {plan.features &&
                        plan.features.map((feature, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <div className="mt-0.5">{getFeatureIcon(i)}</div>
                            <span className="text-foreground/90">{feature}</span>
                          </li>
                        ))}
                    </ul>
                  </CardContent>
                  <CardFooter className="pt-4 border-t border-border/40 mt-auto">
                    <Button
                      className="w-full"
                      variant={buttonVariant}
                      onClick={onClick}
                      disabled={isDisabled}
                    >
                      {processingType === dynamicPriceId ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : isCurrentPlan ? (
                        <Check className="mr-2 h-4 w-4" />
                      ) : (
                        <CreditCard className="mr-2 h-4 w-4" />
                      )}
                      {buttonText}
                    </Button>
                  </CardFooter>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {!isSubscribed && (
        <div className="mt-8 text-center">
          <Button variant="outline" onClick={handleManageSubscription} disabled={managing}>
            {managing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Already have a subscription? Manage billing
          </Button>
        </div>
      )}
      <div className="mt-16 text-center text-sm text-muted-foreground max-w-xl mx-auto">
        <p>
          Eligible new subscribers receive a 7-day free trial. A payment method is required; after the trial, your selected plan renews at its listed price and billing interval unless you cancel before the trial ends. Previous subscribers may not be eligible; Stripe checkout will show your final terms. Cancel or manage your plan at any time.
        </p>
      </div>
    </div>
  );
};

export default Subscription;
