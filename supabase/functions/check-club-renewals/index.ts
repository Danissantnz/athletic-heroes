import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

Deno.serve(async (req) => {
  try {
    const expectedSecret = Deno.env.get("ADMIN_NOTIFY_SECRET");
    const providedSecret = req.headers.get("x-notify-secret");
    if (!expectedSecret || providedSecret !== expectedSecret) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const admin = createClient(supabaseUrl, serviceKey);

    const in14Days = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

    const { data: expiringClubs, error } = await admin
      .from("clubs")
      .select("id, name, coach_user_id, term_name, term_end_date, committed_seats")
      .eq("active", true)
      .is("renewal_reminder_sent_at", null)
      .lte("term_end_date", in14Days);

    if (error) throw error;

    const notified: string[] = [];
    for (const club of expiringClubs || []) {
      const [{ data: coach }, { count: seatsUsed }] = await Promise.all([
        admin
          .from("profiles")
          .select("full_name, email")
          .eq("id", club.coach_user_id)
          .maybeSingle(),
        admin
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("club_id", club.id),
      ]);

      const endStr = new Date(club.term_end_date).toISOString().slice(0, 10);
      const daysLeft = Math.ceil(
        (new Date(club.term_end_date).getTime() - Date.now()) / (24 * 60 * 60 * 1000),
      );

      await fetch(`${supabaseUrl}/functions/v1/notify-admin-events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-notify-secret": expectedSecret,
        },
        body: JSON.stringify({
          event: "club_renewal_due",
          clubName: club.name,
          email: coach?.email || "Unknown",
          name: coach?.full_name || undefined,
          endsAt: `${endStr} (${daysLeft <= 0 ? "expired" : `${daysLeft} days left`})`,
          seatsUsed: seatsUsed ?? 0,
          committedSeats: club.committed_seats,
          details: `Current Term: ${club.term_name || "Active Term"}`,
        }),
      });

      // Also email the coach directly with clear renewal instructions (replies go to Hugo)
      if (coach?.email) {
        await fetch(`${supabaseUrl}/functions/v1/notify-admin-events`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-notify-secret": expectedSecret,
          },
          body: JSON.stringify({
            event: "club_renewal_coach_notice",
            toEmail: coach.email,
            replyTo: "hugo@seedtennis.co.nz",
            clubName: club.name,
            name: coach.full_name || undefined,
            endsAt: endStr,
            seatsUsed: seatsUsed ?? 0,
            committedSeats: club.committed_seats,
          }),
        });
      }

      await admin
        .from("clubs")
        .update({ renewal_reminder_sent_at: new Date().toISOString() })
        .eq("id", club.id);

      notified.push(club.name);
    }

    return new Response(JSON.stringify({ ok: true, checked: expiringClubs?.length || 0, notified }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("check-club-renewals error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : String(err) }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
});
