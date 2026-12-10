import { corsHeaders } from "./cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  let admin: ReturnType<typeof createClient> | null = null;
  let claimedUserId = "";
  let token = "";
  try {
    const secret = Deno.env.get("STRIPE_SECRET_KEY");
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!secret || !url || !serviceKey) return reply({ error: "Checkout is temporarily unavailable. Please try again later." }, 503);
    admin = createClient(url, serviceKey);
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    const { data: auth, error: authError } = await admin.auth.getUser(jwt);
    const user = auth?.user;
    if (authError || !user?.id || !user.email || !user.email_confirmed_at) return reply({ error: "Please sign in with a confirmed email to continue." }, 401);

    const body = await req.json();
    const priceId = String(body.priceId || "");
    const allowed = [Deno.env.get("STRIPE_PRICE_ID_MONTHLY"), Deno.env.get("STRIPE_PRICE_ID_ANNUAL")].filter(Boolean);
    const { data: plan, error: planError } = await admin.from("pricing").select("stripe_price_id").eq("stripe_price_id", priceId).maybeSingle();
    if (planError) throw planError;
    if (!priceId || (!allowed.includes(priceId) && !plan)) return reply({ error: "That plan is unavailable. Please refresh and try again." }, 400);

    const origin = req.headers.get("origin");
    if (!origin || !["http:", "https:"].includes(new URL(origin).protocol)) return reply({ error: "Invalid checkout return address." }, 400);
    const returnBase = `${origin}/subscription`;

    const stripe = async (path: string, method = "GET", params?: URLSearchParams, idempotencyKey?: string) => {
      const res = await fetch(`https://api.stripe.com/v1${path}`, {
        method,
        headers: { Authorization: `Bearer ${secret}`, ...(params ? { "Content-Type": "application/x-www-form-urlencoded" } : {}), ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}) },
        body: params?.toString(),
      });
      const data = await res.json();
      if (!res.ok) { console.error("Stripe request failed", path, res.status, data.error?.message); throw new Error("We couldn’t verify checkout with Stripe. Please try again shortly."); }
      return data;
    };
    const listAll = async (path: string, query: URLSearchParams) => {
      const items: Record<string, any>[] = [];
      for (;;) {
        const page = await stripe(`${path}?${query}`);
        items.push(...page.data);
        if (!page.has_more) return items;
        if (!page.data.length) throw new Error("We couldn’t verify subscription history. Please try again.");
        query.set("starting_after", page.data[page.data.length - 1].id);
      }
    };

    // A per-account lease serializes checkout creation. A completed/open Stripe
    // session is reused or expired before a different plan can be selected.
    token = crypto.randomUUID();
    const leaseUntil = new Date(Date.now() + 120000).toISOString();
    const { error: insertError } = await admin.from("checkout_session_reservations").insert({ user_id: user.id, reservation_token: token, expires_at: leaseUntil, lease_until: leaseUntil });
    let previous: { reservation_token: string; expires_at: string; lease_until: string | null; checkout_session_id: string | null; price_id: string | null; checkout_url: string | null; trial_offered: boolean | null } | null = null;
    if (insertError) {
      if (insertError.code !== "23505") throw insertError;
      const { data, error } = await admin.from("checkout_session_reservations").select("reservation_token,expires_at,lease_until,checkout_session_id,price_id,checkout_url,trial_offered").eq("user_id", user.id).single();
      if (error) throw error;
      previous = data;
      if (previous!.lease_until && new Date(previous!.lease_until).getTime() > Date.now()) return reply({ error: "Checkout is being prepared. Please try again in a moment." }, 409);
      const { data: claimed, error: claimError } = await admin.from("checkout_session_reservations").update({ reservation_token: token, lease_until: leaseUntil }).eq("user_id", user.id).eq("reservation_token", previous!.reservation_token).select("user_id").maybeSingle();
      if (claimError) throw claimError;
      if (!claimed) return reply({ error: "Checkout is being prepared. Please try again in a moment." }, 409);
    }
    claimedUserId = user.id;
    let previousSession: Record<string, any> | null = null;
    if (previous?.checkout_session_id) previousSession = await stripe(`/checkout/sessions/${encodeURIComponent(previous.checkout_session_id)}`);

    const { data: links, error: linkError } = await admin.from("stripe_customers").select("stripe_customer_id").eq("user_id", user.id).order("created_at", { ascending: false });
    if (linkError) throw linkError;
    const { data: history, error: historyError } = await admin.from("user_subscriptions").select("stripe_customer_id, stripe_subscription_id").eq("user_id", user.id);
    if (historyError) throw historyError;
    const customers = await listAll("/customers", new URLSearchParams({ email: user.email, limit: "100" }));
    const ids = new Set<string>();
    for (const row of links || []) if (row.stripe_customer_id) ids.add(row.stripe_customer_id);
    for (const row of history || []) if (row.stripe_customer_id) ids.add(row.stripe_customer_id);
    for (const customer of customers) if (!customer.deleted) ids.add(customer.id);
    let hasUsedTrial = false;
    for (const row of history || []) {
      const sid = String(row.stripe_subscription_id || "");
      if (!sid || sid.startsWith("comp_") || sid.startsWith("club_")) continue;
      const sub = await stripe(`/subscriptions/${encodeURIComponent(sid)}`);
      if (sub.trial_start || sub.trial_end) hasUsedTrial = true;
      if (["active", "trialing", "past_due", "unpaid", "incomplete", "paused"].includes(String(sub.status))) throw new Error("A subscription already exists for this account. Please refresh access or manage it in the billing portal instead.");
    }
    for (const id of ids) {
      const subs = await listAll("/subscriptions", new URLSearchParams({ customer: id, status: "all", limit: "100" }));
      if (subs.some((sub) => Boolean(sub.trial_start || sub.trial_end))) hasUsedTrial = true;
      if (subs.some((sub) => ["active", "trialing", "past_due", "unpaid", "incomplete", "paused"].includes(String(sub.status)))) {
        throw new Error("A subscription already exists for this account. Please refresh access or manage it in the billing portal instead.");
      }
    }
    // Check history before reusing an open session, in case another checkout completed.
    if (previousSession?.status === "open" && previous?.price_id === priceId && previous.trial_offered === !hasUsedTrial && previousSession.url) {
      const { error } = await admin.from("checkout_session_reservations").update({ checkout_url: previousSession.url, checkout_session_id: previousSession.id, price_id: priceId, expires_at: new Date(previousSession.expires_at * 1000).toISOString(), lease_until: null }).eq("user_id", user.id).eq("reservation_token", token);
      if (error) throw error;
      claimedUserId = "";
      return reply({ sessionUrl: previousSession.url });
    }
    // Recover safely if Stripe created a session but the response or database write failed.
    // Only expire sessions created for this account, never other customers' checkouts.
    for (const id of ids) {
      const openSessions = await listAll("/checkout/sessions", new URLSearchParams({ customer: id, status: "open", limit: "100" }));
      for (const open of openSessions) {
        if (open.client_reference_id === user.id && open.mode === "subscription") {
          await stripe(`/checkout/sessions/${encodeURIComponent(open.id)}/expire`, "POST", new URLSearchParams());
        }
      }
    }
    if (previousSession?.status === "open" && !ids.has(String(previousSession.customer))) {
      await stripe(`/checkout/sessions/${encodeURIComponent(previousSession.id)}/expire`, "POST", new URLSearchParams());
    }
    let customerId = links?.[0]?.stripe_customer_id || customers.find((customer) => !customer.deleted)?.id;
    if (!customerId) {
      const params = new URLSearchParams({ email: user.email, "metadata[user_id]": user.id });
      const customer = await stripe("/customers", "POST", params, `ah-customer-${user.id}`);
      customerId = customer.id;
    }
    if (!links?.some((link) => link.stripe_customer_id === customerId)) {
      const { error } = await admin.from("stripe_customers").insert({ user_id: user.id, stripe_customer_id: customerId });
      if (error) throw error;
    }
    const params = new URLSearchParams({
      success_url: `${returnBase}?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${returnBase}?canceled=true`, mode: "subscription", customer: customerId,
      "line_items[0][price]": priceId, "line_items[0][quantity]": "1",
      client_reference_id: user.id, "metadata[user_id]": user.id,
      "subscription_data[metadata][user_id]": user.id, allow_promotion_codes: "true",
      payment_method_collection: "always",
    });
    if (!hasUsedTrial) params.set("subscription_data[trial_period_days]", "7");
    const session = await stripe("/checkout/sessions", "POST", params, `ah-checkout-${token}`);
    if (!session.url || !session.id || !session.expires_at) throw new Error("Stripe did not return a checkout link. Please try again.");
    const { error: saveError } = await admin.from("checkout_session_reservations").update({ checkout_session_id: session.id, checkout_url: session.url, price_id: priceId, trial_offered: !hasUsedTrial, expires_at: new Date(session.expires_at * 1000).toISOString(), lease_until: null }).eq("user_id", user.id).eq("reservation_token", token);
    if (saveError) {
      // Do not leave a usable untracked session that could be opened alongside another.
      await stripe(`/checkout/sessions/${encodeURIComponent(session.id)}/expire`, "POST", new URLSearchParams());
      throw saveError;
    }
    claimedUserId = "";
    return reply({ sessionUrl: session.url });
  } catch (err) {
    console.error("Checkout error:", err);
    if (admin && claimedUserId && token) {
      // Preserve any prior session reference after failures; release only a fresh lease.
      const { data: row } = await admin.from("checkout_session_reservations").select("checkout_session_id").eq("user_id", claimedUserId).eq("reservation_token", token).maybeSingle();
      if (row?.checkout_session_id) await admin.from("checkout_session_reservations").update({ lease_until: null }).eq("user_id", claimedUserId).eq("reservation_token", token);
      else await admin.from("checkout_session_reservations").delete().eq("user_id", claimedUserId).eq("reservation_token", token);
    }
    return reply({ error: err instanceof Error ? err.message : "Unable to start checkout. Please try again." }, 400);
  }
});