import { corsHeaders } from "./cors.ts";
import Stripe from 'https://esm.sh/stripe@14.14.0?target=deno';
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing Authorization header');
    }

    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', {
      apiVersion: '2023-10-16',
      httpClient: Stripe.createFetchHttpClient(),
    });

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: auth, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !auth.user) return new Response(JSON.stringify({ error: 'Please sign in.' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 });
    const userId = auth.user.id;
    // Prefer the customer attached to the current subscription, then a linked customer.
    const { data: currentSub } = await supabaseClient.from('user_subscriptions')
      .select('stripe_customer_id').eq('user_id', userId).in('status', ['active', 'trialing', 'past_due', 'unpaid'])
      .order('created_at', { ascending: false }).limit(1).maybeSingle();
    const { data: linkedCustomer, error: customerError } = await supabaseClient
      .from('stripe_customers')
      .select('stripe_customer_id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    const customerData = currentSub?.stripe_customer_id ? currentSub : linkedCustomer;

    if ((!customerData && customerError) || !customerData?.stripe_customer_id) {
      return new Response(JSON.stringify({ error: 'Stripe customer ID not found for this user' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 404,
      });
    }

    const customerId = customerData.stripe_customer_id;
    const returnUrl = req.headers.get('referer') || req.headers.get('origin') || 'http://localhost:3000';

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });

    return new Response(JSON.stringify({ portalUrl: session.url }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Billing portal session error:', error);
    return new Response(JSON.stringify({ error: error.message || 'Failed to create billing portal session' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});