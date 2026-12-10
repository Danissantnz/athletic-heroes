import { corsHeaders } from "./cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!supabaseUrl || !serviceKey) {
      return reply({ error: "Server configuration error." }, 503);
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    const { data: auth, error: authError } = await admin.auth.getUser(jwt);
    const user = auth?.user;
    if (authError || !user?.id) {
      return reply({ error: "Please sign in to redeem a club code." }, 401);
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "redeem");

    // Action: coach removes/unlinks a student who did not re-enroll for next term
    if (action === "remove_student") {
      const clubId = String(body.clubId || "").trim();
      const studentId = String(body.studentId || "").trim();
      if (!clubId || !studentId) {
        return reply({ error: "Missing clubId or studentId." }, 400);
      }

      const { data: club, error: clubErr } = await admin
        .from("clubs")
        .select("id, name, coach_user_id")
        .eq("id", clubId)
        .maybeSingle();

      if (clubErr || !club || club.coach_user_id !== user.id) {
        return reply({ error: "Forbidden: You can only manage students in your own club." }, 403);
      }

      const { error: unlinkErr } = await admin
        .from("profiles")
        .update({ club_id: null })
        .eq("id", studentId)
        .eq("club_id", clubId);

      if (unlinkErr) throw unlinkErr;
      return reply({ success: true });
    }

    // Action: coach requests renewal for the next term
    if (action === "renewal_request") {
      const clubId = String(body.clubId || "").trim();
      const nextTermName = String(body.nextTermName || "Next Term").trim();
      const nextStartDate = String(body.nextStartDate || "").trim();
      const nextWeeks = Math.max(1, Math.min(52, Number(body.nextWeeks) || 8));
      const nextSeats = Math.max(1, Number(body.nextSeats) || 20);
      const notes = String(body.notes || "").trim();

      const { data: club } = await admin
        .from("clubs")
        .select("id, name, coach_user_id")
        .eq("id", clubId)
        .maybeSingle();

      if (!club || club.coach_user_id !== user.id) {
        return reply({ error: "Forbidden: Club not found for your account." }, 403);
      }

      const startMs = nextStartDate ? new Date(`${nextStartDate}T00:00:00Z`).getTime() : NaN;
      const endIso = !Number.isNaN(startMs)
        ? new Date(startMs + nextWeeks * 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
        : "TBD";
      const invIso = !Number.isNaN(startMs)
        ? new Date(startMs + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
        : "TBD";

      const notifySecret = Deno.env.get("ADMIN_NOTIFY_SECRET");
      if (notifySecret) {
        const { data: prof } = await admin
          .from("profiles")
          .select("full_name")
          .eq("id", user.id)
          .maybeSingle();

        const details = [
          `Next Term: ${nextTermName} (${nextWeeks} weeks)`,
          `Start: ${nextStartDate || "TBD"} | End: ${endIso}`,
          `Suggested Stripe Invoice (+2 weeks): ${invIso}`,
          notes ? `Notes: ${notes}` : null,
          `To renew: update term_name, term_start_date, term_weeks, term_end_date, and committed_seats on ${club.name} in Supabase clubs table.`,
        ]
          .filter(Boolean)
          .join(" | ");

        await fetch(`${supabaseUrl}/functions/v1/notify-admin-events`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-notify-secret": notifySecret },
          body: JSON.stringify({
            event: "club_renewal_request",
            email: user.email,
            name: prof?.full_name || undefined,
            clubName: club.name,
            committedSeats: nextSeats,
            details,
          }),
        }).catch((e) => console.error("Renewal request notify error:", e));
      }
      return reply({ success: true });
    }

    // Optional action: coach requesting club setup from Coach Portal
    if (action === "coach_inquiry") {
      const clubName = String(body.clubName || "").trim();
      const countryCity = String(body.countryCity || "").trim();
      const termName = String(body.termName || "Term 1").trim();
      const estimatedSeats = Math.max(1, Number(body.estimatedSeats) || 20);
      const termStartDate = String(body.termStartDate || "").trim(); // YYYY-MM-DD
      const termWeeks = Math.max(1, Math.min(52, Number(body.termWeeks) || 8));
      const notes = String(body.message || "").trim();

      if (!clubName) return reply({ error: "Please enter your club or programme name." }, 400);
      if (!termStartDate) return reply({ error: "Please select your programme start date." }, 400);

      const startMs = new Date(`${termStartDate}T00:00:00Z`).getTime();
      if (Number.isNaN(startMs)) return reply({ error: "Invalid start date." }, 400);

      const endDate = new Date(startMs + termWeeks * 7 * 24 * 60 * 60 * 1000);
      const invoiceDate = new Date(startMs + 14 * 24 * 60 * 60 * 1000);
      const endIso = endDate.toISOString();

      // Auto-generate a clean uppercase club access code (e.g. TEATATU482)
      const slug = clubName.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 8) || "CLUB";
      const suffix = String(Math.floor(100 + Math.random() * 900));
      const accessCode = `${slug}${suffix}`;

      const { data: createdClub, error: createClubError } = await admin
        .from("clubs")
        .insert({
          name: clubName,
          coach_user_id: user.id,
          access_code: accessCode,
          committed_seats: estimatedSeats,
          price_per_seat: 5.0,
          term_name: termName,
          term_start_date: termStartDate,
          term_weeks: termWeeks,
          term_end_date: endIso,
          country_city: countryCity || null,
          notes: notes || null,
          active: false, // Pending Hugo's pricing confirmation & 1-click activation
        })
        .select("*")
        .single();

      if (createClubError) throw createClubError;

      const notifySecret = Deno.env.get("ADMIN_NOTIFY_SECRET");
      if (notifySecret) {
        const { data: prof } = await admin
          .from("profiles")
          .select("full_name")
          .eq("id", user.id)
          .maybeSingle();

        const summaryLines = [
          countryCity ? `Location: ${countryCity}` : null,
          `Term: ${termName} (${termWeeks} weeks)`,
          `Start Date: ${termStartDate} | End Date: ${endIso.slice(0, 10)}`,
          `Suggested Stripe Invoice Date (+2 weeks): ${invoiceDate.toISOString().slice(0, 10)}`,
          `Auto-generated Code (pending): ${accessCode}`,
          notes ? `Coach Notes: ${notes}` : null,
          `To activate: open Supabase -> clubs table -> set price_per_seat & toggle active = TRUE.`,
        ]
          .filter(Boolean)
          .join(" | ");

        await fetch(`${supabaseUrl}/functions/v1/notify-admin-events`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-notify-secret": notifySecret },
          body: JSON.stringify({
            event: "club_inquiry",
            email: user.email,
            name: prof?.full_name || undefined,
            clubName,
            committedSeats: estimatedSeats,
            details: summaryLines,
          }),
        }).catch((e) => console.error("Inquiry notify error:", e));
      }
      return reply({ success: true, club: createdClub });
    }

    const rawCode = String(body.code || "").trim().toUpperCase();
    if (!rawCode || rawCode.length < 3) {
      return reply({ error: "Please enter a valid club access code." }, 400);
    }

    const { data: club, error: clubError } = await admin
      .from("clubs")
      .select("id, name, access_code, committed_seats, term_name, term_end_date, active")
      .eq("access_code", rawCode)
      .maybeSingle();

    if (clubError) throw clubError;
    if (!club || !club.active) {
      return reply({ error: "That club code is invalid or no longer active. Please check with your coach." }, 404);
    }

    if (new Date(club.term_end_date).getTime() <= Date.now()) {
      return reply({ error: `This club code for ${club.name} has expired. Please ask your coach for the current term code.` }, 400);
    }

    // Check if user is already linked to this club
    const { data: profile } = await admin
      .from("profiles")
      .select("id, full_name, club_id, role")
      .eq("id", user.id)
      .maybeSingle();

    const alreadyInClub = profile?.club_id === club.id;

    // Link user profile to club
    const { error: linkError } = await admin
      .from("profiles")
      .update({ club_id: club.id, subscription_status: profile?.role === "coach" ? "coach" : "club" })
      .eq("id", user.id);
    if (linkError) throw linkError;

    // Upsert term subscription row (preserving created_at if already existed so phase timelock stays accurate)
    const clubSubId = `club_${club.id}_${user.id}`;
    const { data: existingSub } = await admin
      .from("user_subscriptions")
      .select("id")
      .eq("stripe_subscription_id", clubSubId)
      .maybeSingle();

    if (existingSub?.id) {
      const { error: updErr } = await admin
        .from("user_subscriptions")
        .update({
          status: "active",
          current_period_end: club.term_end_date,
          plan_type: "club",
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingSub.id);
      if (updErr) throw updErr;
    } else {
      const { error: insErr } = await admin.from("user_subscriptions").insert({
        user_id: user.id,
        stripe_subscription_id: clubSubId,
        stripe_customer_id: null,
        status: "active",
        current_period_end: club.term_end_date,
        plan_type: "club",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      if (insErr) throw insErr;
    }

    // Count total students in this club (Option B: allow overage and email Hugo & Hernan!)
    const { count: seatsUsed } = await admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("club_id", club.id);

    const used = seatsUsed ?? 1;
    const isOverage = used > club.committed_seats;

    if (!alreadyInClub) {
      const notifySecret = Deno.env.get("ADMIN_NOTIFY_SECRET");
      if (notifySecret) {
        await fetch(`${supabaseUrl}/functions/v1/notify-admin-events`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-notify-secret": notifySecret },
          body: JSON.stringify({
            event: isOverage ? "club_overage" : "club_joined",
            email: user.email,
            name: profile?.full_name || undefined,
            clubName: club.name,
            seatsUsed: used,
            committedSeats: club.committed_seats,
            endsAt: new Date(club.term_end_date).toISOString().slice(0, 10),
          }),
        }).catch((e) => console.error("Club notify error:", e));
      }
    }

    return reply({
      success: true,
      clubName: club.name,
      termName: club.term_name,
      termEndDate: club.term_end_date,
    });
  } catch (err) {
    console.error("redeem-club-code error:", err);
    return reply({ error: err instanceof Error ? err.message : "Unable to redeem club code." }, 500);
  }
});
