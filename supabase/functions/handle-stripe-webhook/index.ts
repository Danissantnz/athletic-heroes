import { corsHeaders } from "./cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.30.0";
import Stripe from "https://esm.sh/stripe@14.14.0?target=deno";

const ACTIVE_STATUSES = ["active", "trialing"];

const planTypeFromSubscription = (subscription: Stripe.Subscription) => {
  const interval = subscription.items?.data?.[0]?.price?.recurring?.interval;
  return interval === "year" ? "year" : "month";
};

const periodEndIso = (subscription: Stripe.Subscription) => {
  const end =
    subscription.current_period_end ??
    (subscription.status === "trialing" ? subscription.trial_end : null) ??
    // newer Stripe API shapes may nest period end on the item
    (subscription.items?.data?.[0] as { current_period_end?: number } | undefined)
      ?.current_period_end ??
    null;
  return end ? new Date(end * 1000).toISOString() : null;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  console.log("--- STRIPE WEBHOOK RECEIVED (INVOCATION START) ---");

  try {
    const signature = req.headers.get("stripe-signature");
    if (!signature) {
      console.error("Missing stripe-signature header.");
      return new Response(JSON.stringify({ error: "Missing signature" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
    const webhookSecret =
      Deno.env.get("STRIPE_WEBHOOK_SIGNING_SECRET") ||
      Deno.env.get("STRIPE_WEBHOOK_SECRET");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!stripeSecretKey) throw new Error("Missing STRIPE_SECRET_KEY");
    if (!webhookSecret) {
      console.error("CRITICAL: Missing STRIPE_WEBHOOK_SIGNING_SECRET in environment variables.");
      throw new Error("Missing STRIPE_WEBHOOK_SIGNING_SECRET");
    }
    if (!supabaseUrl || !supabaseServiceKey) throw new Error("Missing Supabase configuration");

    const stripe = new Stripe(stripeSecretKey, {
      apiVersion: "2023-10-16",
      httpClient: Stripe.createFetchHttpClient(),
    });

    const bodyText = await req.text();
    let event: Stripe.Event;

    try {
      console.log("(2) Attempting async webhook signature verification...");
      event = await stripe.webhooks.constructEventAsync(bodyText, signature, webhookSecret);
      console.log("(2) SUCCESS: Webhook signature verified successfully.");
    } catch (err) {
      console.error(`(2) ERROR: Webhook signature verification failed: ${(err as Error).message}`);
      return new Response(JSON.stringify({ error: `Webhook Error: ${(err as Error).message}` }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log(`(3) Webhook event parsed. Event Type received: ${event.type}`);

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const ATHLETIC_HEROES_PRODUCTS = new Set(["prod_TaZl4OFIKLaqBy", "prod_TaZkZj6DV5v1AB"]);
    const isAthleticHeroesSub = (sub: Stripe.Subscription) => {
      if (sub.metadata?.user_id) return true;
      return (sub.items?.data || []).some((item) => {
        const prod = item.price?.product;
        const prodId = typeof prod === "string" ? prod : prod?.id;
        return prodId ? ATHLETIC_HEROES_PRODUCTS.has(prodId) : false;
      });
    };

    const getCustomerEmail = async (sub: Stripe.Subscription, fallback?: string | null) => {
      if (fallback) return fallback;
      if (typeof sub.customer === "object" && sub.customer && "email" in sub.customer && sub.customer.email) {
        return sub.customer.email;
      }
      const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer?.id;
      if (!customerId) return null;
      try {
        const cust = await stripe.customers.retrieve(customerId);
        if (!("deleted" in cust) && cust.email) return cust.email;
      } catch {
        // ignore
      }
      return null;
    };

    const notifyAdmins = async (payload: Record<string, unknown>) => {
      try {
        const notifySecret = Deno.env.get("ADMIN_NOTIFY_SECRET");
        if (!notifySecret || !supabaseUrl) return;
        await fetch(`${supabaseUrl}/functions/v1/notify-admin-events`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-notify-secret": notifySecret,
          },
          body: JSON.stringify(payload),
        });
      } catch (err) {
        console.error("Failed to send admin notification:", err);
      }
    };

    const resolveUserId = async (params: {
      metadataUserId?: string | null;
      customerId?: string | null;
      clientReferenceId?: string | null;
      email?: string | null;
    }) => {
      if (params.metadataUserId) return params.metadataUserId;
      if (params.clientReferenceId) return params.clientReferenceId;

      if (params.customerId) {
        const { data } = await supabase
          .from("stripe_customers")
          .select("user_id")
          .eq("stripe_customer_id", params.customerId)
          .maybeSingle();
        if (data?.user_id) return data.user_id;
      }

      if (params.email) {
        const { data: usersData, error } = await supabase.auth.admin.listUsers({
          page: 1,
          perPage: 1000,
        });
        if (!error) {
          const match = usersData.users.find(
            (u) => u.email?.toLowerCase() === params.email!.toLowerCase(),
          );
          if (match) return match.id;
        }
      }

      return null;
    };

    const ensureCustomerLink = async (userId: string, customerId: string) => {
      if (!userId || !customerId) return;
      const { data: existing } = await supabase
        .from("stripe_customers")
        .select("id")
        .eq("user_id", userId)
        .eq("stripe_customer_id", customerId)
        .maybeSingle();
      if (existing) return;
      const { error } = await supabase.from("stripe_customers").insert({
        user_id: userId,
        stripe_customer_id: customerId,
      });
      if (error) console.error("Failed to link stripe customer:", error.message);
    };

    const upsertSubscriptionRow = async (
      userId: string,
      subscription: Stripe.Subscription,
    ) => {
      const customerId =
        typeof subscription.customer === "string"
          ? subscription.customer
          : subscription.customer?.id;

      if (customerId) await ensureCustomerLink(userId, customerId);

      const subscriptionData = {
        user_id: userId,
        stripe_subscription_id: subscription.id,
        stripe_customer_id: customerId ?? null,
        status: subscription.status,
        current_period_end: periodEndIso(subscription),
        plan_type: planTypeFromSubscription(subscription),
        updated_at: new Date().toISOString(),
      };

      console.log(`(4) Database Operation: upsert user_subscriptions for ${subscription.id}`);
      const { error: upsertError } = await supabase.from("user_subscriptions").upsert(
        { ...subscriptionData, created_at: new Date().toISOString() },
        { onConflict: "stripe_subscription_id" },
      );

      if (upsertError) {
        console.error(`(4) DATABASE ERROR: Upsert failed:`, upsertError);
        throw upsertError;
      }
      console.log(`(4) SUCCESS: Database upsert completed for subscription ${subscription.id}`);
    };

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        console.log(
          `[Checkout Completed] id=${session.id} customer=${session.customer} mode=${session.mode}`,
        );

        if (session.mode !== "subscription") break;

        const customerId =
          typeof session.customer === "string"
            ? session.customer
            : session.customer?.id ?? null;

        const userId = await resolveUserId({
          metadataUserId: session.metadata?.user_id ?? null,
          clientReferenceId: session.client_reference_id,
          customerId,
          email: session.customer_details?.email ?? session.customer_email ?? null,
        });

        if (!userId) {
          console.error("checkout.session.completed: could not resolve user_id");
          break;
        }

        if (customerId) await ensureCustomerLink(userId, customerId);

        let subscriptionId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription?.id ?? null;

        if (subscriptionId) {
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          await upsertSubscriptionRow(userId, subscription);
          if (isAthleticHeroesSub(subscription)) {
            const email = await getCustomerEmail(
              subscription,
              session.customer_details?.email ?? session.customer_email ?? null,
            );
            const planLabel = planTypeFromSubscription(subscription) === "year" ? "Annual Plan ($150 NZD/yr)" : "Monthly Plan ($29 NZD/mo)";
            await notifyAdmins({
              event: "subscription_started",
              email: email || "Unknown",
              plan: planLabel,
              status: subscription.status,
              endsAt: periodEndIso(subscription) ?? undefined,
            });
          }
        } else {
          console.error("checkout.session.completed: no subscription id on session");
        }
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        // Retrieve the latest Stripe state so delayed events cannot restore old access.
        const eventSubscription = event.data.object as Stripe.Subscription;
        const subscription = await stripe.subscriptions.retrieve(eventSubscription.id);
        console.log(
          `[Subscription ${event.type}] ID: ${subscription.id}, Customer: ${subscription.customer}, Status: ${subscription.status}`,
        );

        const customerId =
          typeof subscription.customer === "string"
            ? subscription.customer
            : subscription.customer?.id ?? null;

        const userId = await resolveUserId({
          metadataUserId: subscription.metadata?.user_id ?? null,
          customerId,
        });

        if (!userId) {
          console.error(
            `ERROR: Failed to find user_id for customer ${customerId}. Skipping (will rely on client self-heal).`,
          );
          // Do NOT throw — returning 4xx makes Stripe retry forever and still leaves the user locked.
          break;
        }

        await upsertSubscriptionRow(userId, subscription);

        const prevAttrs = event.data.previous_attributes as { cancel_at_period_end?: boolean } | undefined;
        if (
          event.type === "customer.subscription.updated" &&
          subscription.cancel_at_period_end === true &&
          prevAttrs?.cancel_at_period_end === false &&
          isAthleticHeroesSub(subscription)
        ) {
          const email = await getCustomerEmail(subscription);
          const planLabel = planTypeFromSubscription(subscription) === "year" ? "Annual Plan" : "Monthly Plan";
          await notifyAdmins({
            event: "subscription_canceled",
            email: email || "Unknown",
            plan: planLabel,
            status: "canceling at period end",
            endsAt: periodEndIso(subscription) ?? undefined,
            details: "Customer scheduled cancellation at the end of their current trial/billing period.",
          });
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        console.log(`[Subscription Deleted] ID: ${subscription.id}`);

        const { error: deleteError } = await supabase
          .from("user_subscriptions")
          .update({ status: "canceled", updated_at: new Date().toISOString() })
          .eq("stripe_subscription_id", subscription.id);

        if (deleteError) {
          console.error(`(4) DATABASE ERROR: Update failed:`, deleteError);
          throw deleteError;
        }
        console.log(`(4) SUCCESS: Database update completed for canceled subscription ${subscription.id}`);

        if (isAthleticHeroesSub(subscription)) {
          const email = await getCustomerEmail(subscription);
          const planLabel = planTypeFromSubscription(subscription) === "year" ? "Annual Plan" : "Monthly Plan";
          await notifyAdmins({
            event: "subscription_canceled",
            email: email || "Unknown",
            plan: planLabel,
            status: "canceled",
            details: "Subscription ended / canceled immediately.",
          });
        }
        break;
      }

      case "invoice.paid":
      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;
        const subscriptionId =
          typeof invoice.subscription === "string"
            ? invoice.subscription
            : invoice.subscription?.id ?? null;
        const customerId =
          typeof invoice.customer === "string"
            ? invoice.customer
            : invoice.customer?.id ?? null;

        if (!subscriptionId) break;

        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        if (!ACTIVE_STATUSES.includes(subscription.status)) break;

        const userId = await resolveUserId({
          metadataUserId: subscription.metadata?.user_id ?? null,
          customerId,
          email: invoice.customer_email ?? null,
        });
        if (!userId) {
          console.error(`invoice event: could not resolve user for sub ${subscriptionId}`);
          break;
        }
        await upsertSubscriptionRow(userId, subscription);
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    console.log(`(5) SUCCESS: Webhook processed completely.`);
    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error(`(5) ERROR: Webhook processing failed:`, (err as Error).message);
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
