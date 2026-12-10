# Stripe Webhook Configuration & Testing Guide

This document outlines the correct configuration and testing steps for the Supabase Edge Function handling Stripe Webhooks.

## Correct Webhook URL Format

The webhook URL configured in your Stripe Dashboard MUST follow this format:
`https://[YOUR-SUPABASE-PROJECT-ID].supabase.co/functions/v1/handle-stripe-webhook`

**DO NOT** use your custom domain (e.g., `https://athleticheroes.app/functions/...`) for the webhook endpoint as it may bypass the necessary Edge Function routing or fail authentication.

## Step-by-Step Testing Guide

### 1. Get your Supabase project ID
1. Log in to your Supabase Dashboard.
2. Select your project.
3. Check the URL in your browser: `https://supabase.com/dashboard/project/[YOUR-PROJECT-ID]`
4. Copy the `[YOUR-PROJECT-ID]` part.

### 2. Update webhook URL in Stripe Dashboard
1. Log in to your [Stripe Dashboard](https://dashboard.stripe.com/).
2. Ensure "Test mode" is enabled (top right corner).
3. Navigate to **Developers > Webhooks**.
4. Click **Add endpoint** (or edit an existing one).
5. Set the **Endpoint URL** to: `https://[YOUR-PROJECT-ID].supabase.co/functions/v1/handle-stripe-webhook`
6. Select events to listen to: `payment_intent.succeeded`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`.
7. Click **Save** or **Add endpoint**.
8. Click "Reveal" under **Signing secret** and copy the value. Ensure this is saved in Supabase Secrets as `STRIPE_WEBHOOK_SIGNING_SECRET`.

### 3. Resend test event from Stripe
1. In the Stripe Dashboard under your Webhook settings, click the **"Send test event"** button.
2. Select `customer.subscription.created` (or any subscription event).
3. Click **"Send test event"**.

### 4. Check Supabase function logs
1. Go to your Supabase Dashboard > **Edge Functions**.
2. Click on `handle-stripe-webhook`.
3. Open the **Logs** tab.
4. Verify you see the invocation logs:
   - `--- STRIPE WEBHOOK RECEIVED (INVOCATION START) ---`
   - `(2) SUCCESS: Webhook signature verified successfully.`
   - `(3) Webhook event parsed. Event Type received: customer.subscription.created`
   - `(4) SUCCESS: Database upsert completed...`

### 5. Verify data in user_subscriptions table
1. Go to Supabase Dashboard > **Table Editor**.
2. Select the `user_subscriptions` table.
3. Verify that a new record was created or an existing record was updated with the correct `stripe_subscription_id` and `status`.

## Manual Testing (cURL)

You can use the Stripe CLI to trigger events locally or to your remote endpoint: