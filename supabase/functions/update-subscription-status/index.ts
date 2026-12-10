import { corsHeaders } from "./cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  try {
    const url = Deno.env.get("SUPABASE_URL") || "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY") || "";
    if (!url || !serviceKey || !stripeKey) return reply({ error: "Subscription verification is unavailable." }, 503);
    const admin = createClient(url, serviceKey);
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    const { data: auth, error: authError } = await admin.auth.getUser(jwt);
    if (authError || !auth.user) return reply({ error: "Please sign in." }, 401);
    const { stripe_subscription_id } = await req.json();
    if (!stripe_subscription_id) return reply({ error: "Missing subscription ID." }, 400);
    const { data: row, error: lookupError } = await admin.from("user_subscriptions").select("id").eq("user_id", auth.user.id).eq("stripe_subscription_id", stripe_subscription_id).maybeSingle();
    if (lookupError) throw lookupError;
    if (!row) return reply({ error: "Subscription not found." }, 404);
    const res = await fetch(`https://api.stripe.com/v1/subscriptions/${encodeURIComponent(stripe_subscription_id)}`, { headers: { Authorization: `Bearer ${stripeKey}` } });
    if (!res.ok) return reply({ error: "Unable to verify subscription with Stripe." }, 502);
    const sub = await res.json();
    const end = sub.current_period_end ?? (sub.status === "trialing" ? sub.trial_end : null) ?? sub.items?.data?.[0]?.current_period_end;
    const { error } = await admin.from("user_subscriptions").update({ status: sub.status, current_period_end: end ? new Date(end * 1000).toISOString() : null }).eq("id", row.id).eq("user_id", auth.user.id);
    if (error) throw error;
    return reply({ success: true });
  } catch (err) {
    console.error("Subscription status update failed", err);
    return reply({ error: "Unable to verify subscription. Please try again." }, 500);
  }
});