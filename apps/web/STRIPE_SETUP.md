# Stripe Subscription Setup Guide

This guide details how to configure the Stripe integration for Athletic Heroes using Supabase Edge Functions.

## 1. Stripe Dashboard Setup

1.  **Create an Account/Login**: Go to [dashboard.stripe.com](https://dashboard.stripe.com).
2.  **Get API Keys**:
    *   Navigate to **Developers > API Keys**.
    *   Copy the **Publishable Key** (starts with `pk_test_...` or `pk_live_...`).
    *   Reveal and copy the **Secret Key** (starts with `sk_test_...` or `sk_live_...`).
3.  **Create Products & Prices**:
    *   Go to **Products > Add Product**.
    *   Create a "Monthly Athlete" product.
        *   Price: $29.00 NZD (or your currency).
        *   Billing period: Monthly.
        *   **Important**: Copy the **API ID** for the price (starts with `price_...`). This is `STRIPE_PRICE_ID_MONTHLY`.
    *   Create an "Annual Champion" product.
        *   Price: $290.00 NZD.
        *   Billing period: Yearly.
        *   **Important**: Copy the **API ID** for the price. This is `STRIPE_PRICE_ID_ANNUAL`.

## 2. Supabase Secrets Setup

You must add these secrets to your Supabase project for the Edge Functions to work.

Go to your Supabase Dashboard > **Settings > Edge Functions** (or use the CLI if you have it, but Dashboard is easier). Add the following secrets:

| Secret Name | Value |
| :--- | :--- |
| `STRIPE_SECRET_KEY` | Your Stripe Secret Key (`sk_...`) |
| `STRIPE_PRICE_ID_MONTHLY` | The Price ID for the monthly plan (`price_...`) |
| `STRIPE_PRICE_ID_ANNUAL` | The Price ID for the annual plan (`price_...`) |
| `STRIPE_WEBHOOK_SIGNING_SECRET` | See section 3 below. |
| `SUPABASE_URL` | Automatically available, but good to verify. |
| `SUPABASE_SERVICE_ROLE_KEY` | Automatically available. |

## 3. Webhook Configuration

1.  Go to **Developers > Webhooks** in Stripe Dashboard.
2.  Click **Add endpoint**.
3.  **Endpoint URL**: `https://[YOUR_SUPABASE_PROJECT_ID].supabase.co/functions/v1/handle-stripe-webhook`
    *   Replace `[YOUR_SUPABASE_PROJECT_ID]` with your actual project ID (found in Supabase URL).
4.  **Events to listen for**:
    *   `checkout.session.completed`
    *   `customer.subscription.updated`
    *   `customer.subscription.deleted`
5.  Click **Add endpoint**.
6.  **Signing Secret**: Once created, click "Reveal" under **Signing secret** (starts with `whsec_...`).
7.  Add this value as `STRIPE_WEBHOOK_SIGNING_SECRET` in your Supabase Secrets.

## 4. Frontend Environment Variables

Add these to your local `.env` file and your production environment variables (e.g., Vercel, Netlify):