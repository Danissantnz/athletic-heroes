import { corsHeaders } from "./cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const ACTIVE_STATUSES = ["active", "trialing"];

const jsonResponse = (payload: unknown, status = 200) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const stripeRequest = async (
  path: string,
  secretKey: string,
  method = "GET",
  body?: URLSearchParams,
) => {
  const res = await fetch(`https://api.stripe.com/v1${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${secretKey}`,
      ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    body: body ? body.toString() : undefined,
  });
  const text = await res.text();
  let data: Record<string, unknown> | null = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok || !data) {
    console.error(`Stripe ${method} ${path} failed: ${res.status} ${text}`);
    throw new Error("Stripe subscription verification is temporarily unavailable.");
  }
  return data;
};

const planTypeFromSubscription = (sub: Record<string, unknown>) => {
  const items = sub.items as { data?: Array<Record<string, unknown>> } | undefined;
  const price = items?.data?.[0]?.price as Record<string, unknown> | undefined;
  const recurring = price?.recurring as { interval?: string } | undefined;
  return recurring?.interval === "year" ? "year" : "month";
};

const periodEndFromSubscription = (sub: Record<string, unknown>) => {
  const top = sub.current_period_end as number | undefined;
  if (top) return top;
  if (sub.status === "trialing" && sub.trial_end) return sub.trial_end as number;
  const items = sub.items as { data?: Array<Record<string, unknown>> } | undefined;
  return (items?.data?.[0]?.current_period_end as number | undefined) ?? null;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return jsonResponse({ error: "Unauthorized: Missing Authorization header" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
    const anonKey =
      Deno.env.get("SUPABASE_ANON_KEY") ??
      Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ??
      "";

    if (!supabaseUrl || !serviceRoleKey) {
      console.error("Missing Supabase configuration");
      return jsonResponse({ error: "Server configuration error" }, 500);
    }

    // Prefer service-role JWT validation — more reliable than anon getUser in Edge.
    const admin = createClient(supabaseUrl, serviceRoleKey);
    const jwt = authHeader.replace(/^Bearer\s+/i, "").trim();
    let user: { id: string; email?: string | null; email_confirmed_at?: string | null } | null = null;

    if (jwt) {
      const { data: userData, error: userError } = await admin.auth.getUser(jwt);
      if (!userError && userData?.user) {
        user = userData.user;
      } else {
        console.error("admin.auth.getUser failed:", userError?.message);
      }
    }

    // Fallback: user-scoped client (covers older runtimes / alternate auth headers)
    if (!user && anonKey) {
      const userClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: userData, error: userError } = await userClient.auth.getUser();
      if (!userError && userData?.user) {
        user = userData.user;
      } else {
        console.error("anon auth.getUser failed:", userError?.message);
      }
    }

    if (!user?.id) {
      return jsonResponse({ error: "Unauthorized: Session invalid or expired" }, 401);
    }

    // Complimentary coach access & club-sponsored student access
    const { data: userProfile } = await admin
      .from("profiles")
      .select("role, club_id")
      .eq("id", user.id)
      .maybeSingle();

    const compSubId = `comp_${user.id}`;
    if (userProfile?.role === "coach") {
      const compRow = {
        user_id: user.id,
        stripe_subscription_id: compSubId,
        stripe_customer_id: null,
        status: "active",
        current_period_end: null,
        plan_type: "year",
        created_at: "2025-01-01T00:00:00.000Z",
        updated_at: new Date().toISOString(),
      };
      const { error: compError } = await admin
        .from("user_subscriptions")
        .upsert(compRow, { onConflict: "stripe_subscription_id" });
      if (compError) console.error("Complimentary coach upsert error:", compError.message);
      const { data: compSub } = await admin
        .from("user_subscriptions")
        .select("id, status, plan_type, current_period_end, stripe_subscription_id, stripe_customer_id")
        .eq("stripe_subscription_id", compSubId)
        .maybeSingle();
      return jsonResponse({
        hasActiveSubscription: true,
        subscription: compSub ?? compRow,
        synced: true,
      });
    } else {
      // If coach role was revoked, mark any complimentary row canceled so it doesn't linger.
      await admin
        .from("user_subscriptions")
        .update({ status: "canceled", updated_at: new Date().toISOString() })
        .eq("user_id", user.id)
        .eq("stripe_subscription_id", compSubId)
        .in("status", ACTIVE_STATUSES);
    }

    // Club-sponsored student access: stays active automatically until clubs.term_end_date
    if (userProfile?.club_id) {
      const { data: club } = await admin
        .from("clubs")
        .select("id, name, active, term_end_date")
        .eq("id", userProfile.club_id)
        .maybeSingle();

      const clubSubId = `club_${userProfile.club_id}_${user.id}`;
      const clubIsActive = !!(club && club.active && new Date(club.term_end_date).getTime() > Date.now());

      if (clubIsActive) {
        const { data: existingClubSub } = await admin
          .from("user_subscriptions")
          .select("id")
          .eq("stripe_subscription_id", clubSubId)
          .maybeSingle();

        if (existingClubSub?.id) {
          await admin
            .from("user_subscriptions")
            .update({
              status: "active",
              current_period_end: club!.term_end_date,
              plan_type: "club",
              updated_at: new Date().toISOString(),
            })
            .eq("id", existingClubSub.id);
        } else {
          await admin.from("user_subscriptions").insert({
            user_id: user.id,
            stripe_subscription_id: clubSubId,
            stripe_customer_id: null,
            status: "active",
            current_period_end: club!.term_end_date,
            plan_type: "club",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
        }

        const { data: activeClubSub } = await admin
          .from("user_subscriptions")
          .select("id, status, plan_type, current_period_end, stripe_subscription_id, stripe_customer_id")
          .eq("stripe_subscription_id", clubSubId)
          .maybeSingle();

        return jsonResponse({
          hasActiveSubscription: true,
          subscription: activeClubSub,
          synced: true,
        });
      } else {
        // Club term expired or deactivated — mark club subscription row canceled
        await admin
          .from("user_subscriptions")
          .update({ status: "canceled", updated_at: new Date().toISOString() })
          .eq("user_id", user.id)
          .eq("stripe_subscription_id", clubSubId)
          .in("status", ACTIVE_STATUSES);
      }
    } else {
      // User is not linked to any club — cancel any lingering club_ rows
      await admin
        .from("user_subscriptions")
        .update({ status: "canceled", updated_at: new Date().toISOString() })
        .eq("user_id", user.id)
        .like("stripe_subscription_id", "club_%")
        .in("status", ACTIVE_STATUSES);
    }

    let body: { sessionId?: string } = {};
    if (req.method === "POST") {
      try {
        const parsed = await req.json();
        if (parsed && typeof parsed === "object") body = parsed;
      } catch {
        // empty / non-JSON body is fine
      }
    }

    const readActiveSubscription = async () => {
      const { data, error } = await admin
        .from("user_subscriptions")
        .select("id, status, plan_type, current_period_end, stripe_subscription_id, stripe_customer_id")
        .eq("user_id", user!.id)
        .in("status", ACTIVE_STATUSES)
        .or(`current_period_end.is.null,current_period_end.gt.${new Date().toISOString()}`)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) {
        console.error("readActiveSubscription error:", error.message);
        throw error;
      }
      return data;
    };

    // Stripe is authoritative; refresh even when a local active row exists.
    if (!stripeSecretKey) {
      console.error("Stripe sync skipped: missing STRIPE_SECRET_KEY");
      return jsonResponse({
        hasActiveSubscription: false,
        subscription: null,
        synced: false,
        reason: "stripe_not_configured",
      });
    }

    let synced = false;
    let checkoutPending = false;
    let checkoutInvalid = false;
    let checkoutConfirmed = false;
    const customerIds = new Set<string>();
    const ensureCustomerLink = async (customerId: string) => {
      if (!customerId) return;
      customerIds.add(customerId);
      const { data: existingLink } = await admin
        .from("stripe_customers")
        .select("id")
        .eq("user_id", user!.id)
        .eq("stripe_customer_id", customerId)
        .maybeSingle();
      if (existingLink) return;
      const { error: linkError } = await admin.from("stripe_customers").insert({
        user_id: user!.id,
        stripe_customer_id: customerId,
      });
      if (linkError) {
        console.error("Failed to link Stripe customer:", linkError.message);
      }
    };

    const upsertSubscription = async (sub: Record<string, unknown>) => {
      // A Stripe subscription must never be reassigned to another app account.
      const { data: owner, error: ownerError } = await admin.from("user_subscriptions").select("user_id").eq("stripe_subscription_id", String(sub.id)).maybeSingle();
      if (ownerError) throw ownerError;
      if (owner && owner.user_id !== user!.id) {
        console.error("Subscription belongs to a different account");
        return false;
      }
      const periodEnd = periodEndFromSubscription(sub);
      const customerId =
        typeof sub.customer === "string"
          ? sub.customer
          : (sub.customer as { id?: string } | undefined)?.id;

      if (customerId) await ensureCustomerLink(customerId);

      const row = {
        user_id: user!.id,
        stripe_subscription_id: String(sub.id),
        stripe_customer_id: customerId ?? null,
        status: String(sub.status),
        current_period_end: periodEnd
          ? new Date(periodEnd * 1000).toISOString()
          : null,
        plan_type: planTypeFromSubscription(sub),
        updated_at: new Date().toISOString(),
      };

      const { error: upsertError } = await admin.from("user_subscriptions").upsert(row, {
        onConflict: "stripe_subscription_id",
      });

      if (upsertError) {
        console.error("Failed to upsert subscription:", upsertError.message, upsertError);
        // Fallback: try update-then-insert for older constraint edge cases
        const { data: existingSub } = await admin
          .from("user_subscriptions")
          .select("id")
          .eq("stripe_subscription_id", String(sub.id))
          .maybeSingle();
        if (existingSub?.id) {
          const { error: updateError } = await admin
            .from("user_subscriptions")
            .update(row)
            .eq("id", existingSub.id);
          if (updateError) {
            console.error("Fallback update failed:", updateError.message);
            throw updateError;
          }
        } else {
          const { error: insertError } = await admin
            .from("user_subscriptions")
            .insert({ ...row, created_at: new Date().toISOString() });
          if (insertError) {
            console.error("Fallback insert failed:", insertError.message);
            throw insertError;
          }
        }
      }

      console.log(`Synced subscription ${sub.id} (${sub.status}) for user ${user!.id}`);
      return ACTIVE_STATUSES.includes(String(sub.status));
    };

    try {
      // 2a. If Checkout returned a session_id, resolve that subscription first.
      if (body.sessionId && String(body.sessionId).startsWith("cs_")) {
        const session = await stripeRequest(
          `/checkout/sessions/${encodeURIComponent(String(body.sessionId))}`,
          stripeSecretKey,
        );
        // Never trust an arbitrary checkout session ID supplied by a browser.
        // Only sessions created for the authenticated account can link a customer.
        if (session && (session.client_reference_id === user.id || (session.metadata as { user_id?: string } | undefined)?.user_id === user.id)) {
          const sessionCustomer =
            typeof session.customer === "string"
              ? session.customer
              : (session.customer as { id?: string } | undefined)?.id;
          if (sessionCustomer) await ensureCustomerLink(sessionCustomer);

          // Prefer expanding subscription object; fall back to retrieve by id.
          let sub: Record<string, unknown> | null = null;
          if (session.subscription && typeof session.subscription === "object") {
            sub = session.subscription as Record<string, unknown>;
          } else if (typeof session.subscription === "string") {
            sub = await stripeRequest(
              `/subscriptions/${encodeURIComponent(session.subscription)}`,
              stripeSecretKey,
            );
          }

          // Payment may still be finalizing — treat paid checkout without sub as pending.
          if (sub && session.status === "complete") {
            checkoutConfirmed = await upsertSubscription(sub);
            if (checkoutConfirmed) synced = true;
          } else {
            checkoutPending = true;
          }
        } else {
          checkoutInvalid = true;
        }
      }

      // 2b. Linked Stripe customers for this user.
      const { data: links, error: linksError } = await admin
        .from("stripe_customers")
        .select("stripe_customer_id")
        .eq("user_id", user.id);
      if (linksError) throw linksError;
      for (const link of links || []) {
        if (link.stripe_customer_id) customerIds.add(link.stripe_customer_id);
      }

      const { data: knownSubscriptions, error: knownError } = await admin.from("user_subscriptions").select("stripe_subscription_id").eq("user_id", user.id);
      if (knownError) throw knownError;
      for (const known of knownSubscriptions || []) {
        const sid = String(known.stripe_subscription_id || "");
        if (!sid || sid.startsWith("comp_") || sid.startsWith("club_")) continue;
        const sub = await stripeRequest(`/subscriptions/${encodeURIComponent(sid)}`, stripeSecretKey);
        if (sub && await upsertSubscription(sub)) synced = true;
      }

      // 2c. Always also match Stripe customers by account email (covers legacy /
      //     mismatched links and checkouts that never wrote stripe_customers).
      if (user.email && user.email_confirmed_at) {
        const customers = await stripeRequest(
          `/customers?email=${encodeURIComponent(user.email)}&limit=100`,
          stripeSecretKey,
        );
        for (const customer of (customers?.data as Array<{ id: string }> | undefined) || []) {
          await ensureCustomerLink(customer.id);
        }
      }

      // 2d. Pull subscriptions for every known customer id.
      for (const customerId of customerIds) {
        const subscriptions = await stripeRequest(
          `/subscriptions?customer=${encodeURIComponent(customerId)}&status=all&limit=100`,
          stripeSecretKey,
        );
        for (const sub of (subscriptions?.data as Array<Record<string, unknown>> | undefined) || []) {
          if (await upsertSubscription(sub)) synced = true;
        }
      }
    } catch (syncError) {
      // Do not report a cached row as newly verified when Stripe is unavailable.
      console.error("Stripe sync failed:", syncError);
      return jsonResponse({ hasActiveSubscription: false, synced: false, error: "Unable to verify your subscription with Stripe. Please try again." });
    }

    if (checkoutPending || checkoutInvalid || (body.sessionId && !checkoutConfirmed)) return jsonResponse({ hasActiveSubscription: false, synced: false, error: checkoutInvalid ? "Checkout does not belong to this account." : "Checkout is still being confirmed. Please try again." });
    const subscription = await readActiveSubscription();
    // No row becomes verified merely because it exists in the database.
    return jsonResponse({
      hasActiveSubscription: synced && !!subscription,
      subscription: synced ? subscription ?? null : null,
      synced,
    });
  } catch (error) {
    console.error("Function Error:", error);
    // Return 200 with error payload so the client can show a message instead of
    // treating this as a hard FunctionsHttpError dead-end during post-checkout poll.
    return jsonResponse({
      hasActiveSubscription: false,
      subscription: null,
      synced: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }
});
