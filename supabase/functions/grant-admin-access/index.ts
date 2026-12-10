import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from "./cors.ts";

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Verify caller is authenticated and already an admin
    const authHeader = req.headers.get('Authorization') || ''
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim()
    if (!jwt) {
      return new Response(JSON.stringify({ error: 'Unauthorized: Missing token' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401,
      })
    }

    const { data: callerData, error: callerError } = await supabase.auth.getUser(jwt)
    const caller = callerData?.user
    if (callerError || !caller?.id) {
      return new Response(JSON.stringify({ error: 'Unauthorized: Invalid session' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401,
      })
    }

    const { data: callerProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', caller.id)
      .maybeSingle()

    const isCallerAdmin =
      caller.app_metadata?.role === 'admin' || callerProfile?.role === 'admin'
    if (!isCallerAdmin) {
      return new Response(JSON.stringify({ error: 'Forbidden: Admin access required' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 403,
      })
    }

    const { emails } = await req.json()
    
    if (!emails || !Array.isArray(emails)) {
      throw new Error('Invalid request body. Expected { emails: string[] }')
    }

    const results = []
    
    // Fetch users (limit 1000 for safety, assuming small batch for this tool)
    const { data: { users }, error: listError } = await supabase.auth.admin.listUsers({ per_page: 1000 })
    
    if (listError) throw listError

    for (const email of emails) {
      const user = users.find(u => u.email?.toLowerCase() === email.trim().toLowerCase())
      
      if (user) {
        // 1. Update Auth Metadata (preserve existing app_metadata fields)
        const { error: authError } = await supabase.auth.admin.updateUserById(
          user.id,
          { app_metadata: { ...(user.app_metadata || {}), role: 'admin' } }
        )

        // 2. Update Profiles Table
        const { error: profileError } = await supabase
          .from('profiles')
          .update({ role: 'admin' })
          .eq('id', user.id)

        if (authError || profileError) {
          results.push({ 
            email, 
            success: false, 
            error: (authError || profileError)?.message 
          })
        } else {
          results.push({ email, success: true })
        }
      } else {
        results.push({ email, success: false, error: 'User not found' })
      }
    }

    return new Response(JSON.stringify({ results }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})