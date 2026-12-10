import { corsHeaders } from "./cors.ts";
import Stripe from 'https://esm.sh/stripe@14.14.0?target=deno';
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', {
      apiVersion: '2023-10-16',
      httpClient: Stripe.createFetchHttpClient(),
    });

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization') } } }
    );

    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) throw new Error('Unauthorized');

    const { stripe_subscription_id } = await req.json();
    if (!stripe_subscription_id) throw new Error('Missing subscription ID');

    // A caller may only cancel a subscription linked to their own account.
    const { data: owned, error: ownershipError } = await supabaseClient
      .from('user_subscriptions').select('id').eq('user_id', user.id)
      .eq('stripe_subscription_id', stripe_subscription_id).maybeSingle();
    if (ownershipError || !owned) throw new Error('Subscription not found');
    const canceledSubscription = await stripe.subscriptions.cancel(stripe_subscription_id);

    const serviceClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );
    const { error: updateError } = await serviceClient.from('user_subscriptions')
      .update({ status: canceledSubscription.status, current_period_end: new Date().toISOString() })
      .eq('user_id', user.id).eq('stripe_subscription_id', stripe_subscription_id);

    if (updateError) {
      console.error('Failed to update DB after Stripe cancellation:', updateError);
      // We still return success for Stripe part, but ideally we'd handle this better
    }

    return new Response(JSON.stringify({ 
      success: true, 
      subscription_id: canceledSubscription.id,
      canceled_at: canceledSubscription.canceled_at
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});