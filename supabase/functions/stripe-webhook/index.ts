import { corsHeaders } from "./cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.30.0";

const ACTIVE_STATUSES = ["active", "trialing"];

const planTypeFromSub = (sub: Record<string, unknown>) => {
  const items = sub.items as { data?: Array<Record<string, unknown>> } | undefined;
  const price = items?.data?.[0]?.price as Record<string, unknown> | undefined;
  const recurring = price?.recurring as { interval?: string } | undefined;
  return recurring?.interval === "year" ? "year" : "month";
};

const periodEndIso = (sub: Record<string, unknown>) => {
  const top = sub.current_period_end as number | undefined;
  const nested = (sub.items as { data?: Array<{ current_period_end?: number }> } | undefined)
    ?.data?.[0]?.current_period_end;
  const end = top ?? (sub.status === "trialing" ? sub.trial_end as number | undefined : undefined) ?? nested ?? null;
  return end ? new Date(end * 1000).toISOString() : null;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // All webhook events must be authenticated before changing subscription access.
    const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
    const webhookSecret =
      Deno.env.get("STRIPE_WEBHOOK_SIGNING_SECRET") ||
      Deno.env.get("STRIPE_WEBHOOK_SECRET");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceKey) {
      return new Response(JSON.stringify({ error: "Missing Supabase configuration" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    let eventType: string | undefined;
    let data: Record<string, unknown> | null = null;

    const signature = req.headers.get("stripe-signature");
    if (signature && webhookSecret && stripeSecretKey) {
      try {
        const Stripe = (await import("https://esm.sh/stripe@14.14.0?target=deno")).default;
        const stripe = new Stripe(stripeSecretKey, {
          apiVersion: "2023-10-16",
          httpClient: Stripe.createFetchHttpClient(),
        });
        const bodyText = await req.text();
        const event = await stripe.webhooks.constructEventAsync(bodyText, signature, webhookSecret);
        eventType = event.type;
        data = event.data?.object as Record<string, unknown>;
      } catch (err) {
        console.error("Webhook signature verification failed:", (err as Error).message);
        return new Response(JSON.stringify({ error: (err as Error).message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    } else {
      return new Response(JSON.stringify({ error: "Webhook signature or configuration missing" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!data) {
      return new Response("No data", { status: 400, headers: corsHeaders });
    }

    const ensureCustomerLink = async (userId: string, customerId: string) => {
      if (!userId || !customerId) return;
      const { data: existingLinks } = await supabase
        .from("stripe_customers")
        .select("id")
        .eq("user_id", userId)
        .eq("stripe_customer_id", customerId);
      if (!existingLinks || existingLinks.length === 0) {
        await supabase.from("stripe_customers").insert({
          user_id: userId,
          stripe_customer_id: customerId,
        });
        console.log(`Linked customer ${customerId} to user ${userId}`);
      }
    };

    const resolveUserId = async () => {
      const metadata = data!.metadata as { user_id?: string } | undefined;
      if (metadata?.user_id) return metadata.user_id;
      if (typeof data!.client_reference_id === "string") return data!.client_reference_id as string;

      const customerId =
        typeof data!.customer === "string"
          ? (data!.customer as string)
          : (data!.customer as { id?: string } | undefined)?.id;

      if (customerId) {
        const { data: link } = await supabase
          .from("stripe_customers")
          .select("user_id")
          .eq("stripe_customer_id", customerId)
          .maybeSingle();
        if (link?.user_id) return link.user_id;
      }

      const email =
        (data!.customer_details as { email?: string } | undefined)?.email ||
        (typeof data!.customer_email === "string" ? (data!.customer_email as string) : null);

      if (email) {
        const { data: usersData } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
        const user = usersData?.users?.find((u) => u.email?.toLowerCase() === email.toLowerCase());
        if (user) return user.id;
      }
      return null;
    };

    const upsertSubscription = async (userId: string, sub: Record<string, unknown>) => {
      const customerId =
        typeof sub.customer === "string"
          ? sub.customer
          : (sub.customer as { id?: string } | undefined)?.id;
      if (customerId) await ensureCustomerLink(userId, customerId);

      const row = {
        user_id: userId,
        stripe_subscription_id: String(sub.id),
        stripe_customer_id: customerId ?? null,
        status: String(sub.status),
        current_period_end: periodEndIso(sub),
        plan_type: planTypeFromSub(sub),
        updated_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from("user_subscriptions")
        .upsert(row, { onConflict: "stripe_subscription_id" });
      if (error) {
        console.error("user_subscriptions upsert failed:", error.message);
        throw error;
      }
      console.log(`Upserted subscription ${sub.id} for user ${userId} status=${sub.status}`);
    };

    const customerId =
      typeof data.customer === "string"
        ? (data.customer as string)
        : (data.customer as { id?: string } | undefined)?.id;

    // Always try to link customer when we can resolve a user
    const targetUserId = await resolveUserId();
    if (targetUserId && customerId) {
      await ensureCustomerLink(targetUserId, customerId);
    }

    if (
      eventType === "checkout.session.completed" ||
      eventType === "customer.subscription.created" ||
      eventType === "customer.subscription.updated" ||
      eventType === "invoice.paid" ||
      eventType === "invoice.payment_succeeded"
    ) {
      let sub: Record<string, unknown> | null = null;

      if (eventType?.startsWith("customer.subscription.") && data.id && stripeSecretKey) {
        const res = await fetch(`https://api.stripe.com/v1/subscriptions/${encodeURIComponent(String(data.id))}`, { headers: { Authorization: `Bearer ${stripeSecretKey}` } });
        if (!res.ok) throw new Error("Failed to retrieve current Stripe subscription");
        sub = await res.json();
      } else if (typeof data.subscription === "string" && stripeSecretKey) {
        const res = await fetch(
          `https://api.stripe.com/v1/subscriptions/${encodeURIComponent(data.subscription as string)}`,
          { headers: { Authorization: `Bearer ${stripeSecretKey}` } },
        );
        if (!res.ok) throw new Error("Failed to retrieve current Stripe subscription");
        sub = await res.json();
      } else if (data.subscription && typeof data.subscription === "object") {
        sub = data.subscription as Record<string, unknown>;
      }

      if (sub?.id && targetUserId) {
        // Only upsert active-ish or explicit subscription events (deleted handled below)
        await upsertSubscription(targetUserId, sub);
      } else if (sub?.id && !targetUserId) {
        console.error(`Could not resolve user for subscription ${sub.id}`);
      }
    }

    if (eventType === "customer.subscription.deleted" && data.id) {
      await supabase
        .from("user_subscriptions")
        .update({ status: "canceled", updated_at: new Date().toISOString() })
        .eq("stripe_subscription_id", String(data.id));
    }

    // Silence unused lint for ACTIVE_STATUSES in case of future filters
    void ACTIVE_STATUSES;

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Webhook error:", err);
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
