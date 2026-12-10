import { corsHeaders } from "./cors.ts";

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const monthly = Deno.env.get('STRIPE_PRICE_ID_MONTHLY');
    const annual = Deno.env.get('STRIPE_PRICE_ID_ANNUAL');

    return new Response(JSON.stringify({ monthly, annual }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message || 'Failed to fetch prices' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});