import { loadStripe } from '@stripe/stripe-js';
import { supabase } from './customSupabaseClient';

const STRIPE_PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder';

export const stripePromise = loadStripe(STRIPE_PUBLISHABLE_KEY);

/**
 * Fetches dynamic Stripe prices directly from Supabase Secrets
 * via the get-stripe-prices edge function to avoid hardcoded IDs.
 */
export const fetchStripePrices = async (forceRefresh = false) => {
  try {
    // Pass timestamp to bypass any edge caching
    const { data, error } = await supabase.functions.invoke('get-stripe-prices', {
      body: { t: forceRefresh ? Date.now() : undefined }
    });
    
    if (error) {
      throw error;
    }
    
    return data;
  } catch (err) {
    console.error('Error fetching dynamic stripe prices:', err);
    return null;
  }
};

/**
 * This helper is no longer used for initiating checkout directly from the client.
 * Checkout session creation is now handled by the 'create-checkout-session' Edge Function.
 */
export const createCheckoutSession = async (priceId, customerEmail) => {
  console.warn("createCheckoutSession (client-side) is deprecated. Using Edge Function for checkout.");
  return { error: { message: "Client-side checkout creation is deprecated. Please use the server-side edge function." } };
};