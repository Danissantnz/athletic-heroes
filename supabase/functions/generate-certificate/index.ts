import { corsHeaders } from "./cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { user_id } = await req.json().catch(() => ({}));

    if (!user_id) {
      return new Response(JSON.stringify({ error: "user_id is required" }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Initialize Supabase client with service role to access private buckets if necessary
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || "";
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || "";
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch the template from storage
    const { data: templateData, error: downloadError } = await supabaseAdmin
      .storage
      .from('certificate-templates')
      .download('phase-1-certificate.jpg');

    if (downloadError || !templateData) {
      console.error("Template download error:", downloadError);
      return new Response(JSON.stringify({ error: "Failed to download certificate template" }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Return the image binary data directly
    return new Response(templateData, {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'image/jpeg',
        'Content-Disposition': 'attachment; filename="certificate.jpg"',
      },
    });

  } catch (error) {
    console.error("Certificate generation error:", error);
    return new Response(JSON.stringify({ error: error.message || "Internal Server Error" }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});