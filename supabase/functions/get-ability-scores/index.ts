import { corsHeaders } from "./cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing authorization header' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const token = authHeader.replace('Bearer ', '');
    if (!token) {
      return new Response(JSON.stringify({ error: 'Invalid token format' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    let userId = null;
    try {
      // Extract the payload (middle part) of the JWT
      const payloadBase64Url = token.split('.')[1];
      if (!payloadBase64Url) throw new Error("Invalid JWT structure");
      
      // Convert base64url to standard base64
      const payloadBase64 = payloadBase64Url.replace(/-/g, '+').replace(/_/g, '/');
      
      // Decode base64 to string and parse as JSON
      const decodedPayload = JSON.parse(atob(payloadBase64));
      userId = decodedPayload.sub;
      
      if (!userId) {
        throw new Error("Missing 'sub' claim in token");
      }
    } catch (e) {
      return new Response(JSON.stringify({ error: 'Invalid token format', details: e.message }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    
    // Create a Supabase admin client to call the RPC
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Call the RPC function with the manually extracted user ID
    const { data, error } = await supabaseAdmin.rpc('get_user_ability_summary', { p_user_id: userId });

    if (error) {
      console.error("RPC Error:", error);
      return new Response(JSON.stringify({ error: 'Database error', details: error }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Format the response to match the expected frontend format: 
    // { "Strength": { score: 4, last_logged_at: "..." }, ... }
    const formattedData = {};
    if (data) {
       data.forEach(item => {
           if(item.category) {
               formattedData[item.category] = {
                   score: item.score,
                   last_logged_at: item.last_logged_at
               };
           }
       });
    }

    return new Response(JSON.stringify(formattedData), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(JSON.stringify({ error: 'Internal server error', details: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});