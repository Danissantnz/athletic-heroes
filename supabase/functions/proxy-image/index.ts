import { corsHeaders } from "./cors.ts";

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const targetUrl = url.searchParams.get('url');

    if (!targetUrl) {
      console.error("Missing 'url' query parameter");
      return new Response(JSON.stringify({ error: 'Missing url parameter' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Only allow proxying images from trusted Athletic Heroes asset hosts (prevents SSRF/abuse)
    const ALLOWED_HOSTS = new Set([
      'yfcxxmclpyvakgrfposx.supabase.co',
      'horizons-cdn.hostinger.com',
      'athleticheroes.app',
      'www.athleticheroes.app',
      'storage.googleapis.com',
    ]);
    let parsedTarget: URL;
    try {
      parsedTarget = new URL(targetUrl);
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid url parameter' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
    if (
      parsedTarget.protocol !== 'https:' ||
      !ALLOWED_HOSTS.has(parsedTarget.hostname.toLowerCase()) ||
      (parsedTarget.hostname.toLowerCase() === 'storage.googleapis.com' &&
        !parsedTarget.pathname.startsWith('/hostinger-horizons-assets-prod/'))
    ) {
      return new Response(JSON.stringify({ error: 'Forbidden image host' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    console.log(`Attempting to proxy image: ${targetUrl}`);

    // Fetch the image from the target URL
    const imageResponse = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        // Some servers reject requests without a user-agent
        'User-Agent': 'Supabase Edge Function/Proxy Image',
        'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8'
      }
    });

    if (!imageResponse.ok) {
      console.error(`Proxy failed. Status: ${imageResponse.status} ${imageResponse.statusText} for URL: ${targetUrl}`);
      // Return a structured error response
      return new Response(JSON.stringify({ 
        error: `Failed to fetch image: ${imageResponse.statusText}`,
        status: imageResponse.status 
      }), {
        status: imageResponse.status === 403 ? 403 : 400, // Pass through 403s explicitly
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Successfully fetched, return the blob with original content type
    const contentType = imageResponse.headers.get('content-type') || 'application/octet-stream';
    const body = await imageResponse.blob();

    console.log(`Successfully proxied image. Content-Type: ${contentType}, Size: ${body.size} bytes`);

    return new Response(body, {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400' // Cache for 24 hours
      },
    });

  } catch (error) {
    console.error('Proxy edge function encountered a critical error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error', details: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});