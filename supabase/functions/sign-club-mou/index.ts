import { corsHeaders } from "./cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const base64ToUint8Array = (b64: string): Uint8Array => {
  const clean = b64.includes(",") ? b64.split(",").pop() || "" : b64;
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const notifySecret = Deno.env.get("ADMIN_NOTIFY_SECRET") ?? "";
    if (!supabaseUrl || !serviceKey) return reply({ error: "Server configuration error." }, 503);

    const admin = createClient(supabaseUrl, serviceKey);
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    const { data: auth, error: authError } = await admin.auth.getUser(jwt);
    const caller = auth?.user;
    if (authError || !caller) {
      return reply({ error: "Unauthorized: Please sign in." }, 401);
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "sign_mou");

    // 1. GENERATE SIGNED DOWNLOAD URL FOR COACH'S OWN MOU PDF
    if (action === "get_download_url") {
      const agreementId = String(body.agreementId || "").trim();
      const pdfPathInput = String(body.pdfPath || "").trim();

      let pdfPath = pdfPathInput;
      if (agreementId) {
        const { data: ag, error: agErr } = await admin
          .from("club_agreements")
          .select("id, club_id, coach_user_id, pdf_path")
          .eq("id", agreementId)
          .maybeSingle();
        if (agErr || !ag) return reply({ error: "Agreement not found." }, 404);
        const isOwnerEmail = caller.email?.toLowerCase() === "hugo@seedtennis.co.nz";
        if (!isOwnerEmail && ag.coach_user_id !== caller.id) {
          return reply({ error: "Forbidden." }, 403);
        }
        pdfPath = ag.pdf_path || "";
      } else if (pdfPath) {
        const { data: ag } = await admin
          .from("club_agreements")
          .select("coach_user_id")
          .eq("pdf_path", pdfPath)
          .maybeSingle();
        const isOwnerEmail = caller.email?.toLowerCase() === "hugo@seedtennis.co.nz";
        if (!isOwnerEmail && ag?.coach_user_id !== caller.id) {
          return reply({ error: "Forbidden." }, 403);
        }
      }

      if (!pdfPath) return reply({ error: "No PDF file found for this agreement." }, 404);

      const { data: signed, error: signErr } = await admin.storage
        .from("club-agreements")
        .createSignedUrl(pdfPath, 300);
      if (signErr || !signed?.signedUrl) {
        throw signErr || new Error("Could not generate download link.");
      }

      return reply({ success: true, url: signed.signedUrl });
    }

    // 2. SIGN MOU & SAVE PDF TO PRIVATE STORAGE
    if (action === "sign_mou") {
      const clubId = String(body.clubId || "").trim();
      const typedSignature = String(body.typedSignature || "").trim();
      const coachTitle = String(body.coachTitle || "Head Coach / Club Representative").trim();
      const mouText = String(body.mouText || "").trim();
      const pdfBase64 = String(body.pdfBase64 || "").trim();
      const isNz = Boolean(body.isNz);

      if (!clubId) return reply({ error: "Missing clubId." }, 400);
      if (typedSignature.length < 2) {
        return reply({ error: "Please enter your full name as your electronic signature." }, 400);
      }
      if (!mouText) return reply({ error: "Missing agreement text." }, 400);

      const { data: club, error: clubErr } = await admin
        .from("clubs")
        .select("*")
        .eq("id", clubId)
        .single();
      if (clubErr || !club) return reply({ error: "Club not found." }, 404);

      if (club.coach_user_id !== caller.id) {
        return reply({ error: "Only the assigned club coach can sign this agreement." }, 403);
      }

      const { data: profile } = await admin
        .from("profiles")
        .select("full_name, email")
        .eq("id", caller.id)
        .maybeSingle();

      const coachName = profile?.full_name || typedSignature;
      const coachEmail = profile?.email || caller.email || "";
      const signedAt = new Date().toISOString();
      const signedIp =
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        req.headers.get("cf-connecting-ip") ||
        null;
      const userAgent = req.headers.get("user-agent") || null;

      const agreementId = crypto.randomUUID();
      let pdfPath: string | null = null;

      if (pdfBase64) {
        const pdfBytes = base64ToUint8Array(pdfBase64);
        const safeClub = String(club.name || "club")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 40);
        pdfPath = `${club.id}/${safeClub}-mou-${agreementId.slice(0, 8)}.pdf`;

        const { error: upErr } = await admin.storage
          .from("club-agreements")
          .upload(pdfPath, pdfBytes, {
            contentType: "application/pdf",
            upsert: true,
          });
        if (upErr) {
          console.error("Failed uploading MOU PDF:", upErr);
          throw new Error("Could not save signed PDF. Please try again.");
        }
      }

      const { data: agreement, error: insErr } = await admin
        .from("club_agreements")
        .insert({
          id: agreementId,
          club_id: club.id,
          coach_user_id: caller.id,
          club_name: club.name,
          coach_name: coachName,
          coach_email: coachEmail,
          coach_title: coachTitle,
          country_city: club.country_city || null,
          term_name: club.term_name || null,
          term_start_date: club.term_start_date || null,
          term_end_date: club.term_end_date ? String(club.term_end_date).slice(0, 10) : null,
          term_weeks: club.term_weeks || null,
          committed_seats: club.committed_seats || null,
          price_per_seat: club.price_per_seat || null,
          currency: club.currency || "nzd",
          is_nz: isNz,
          mou_version: "v1.0",
          mou_text: mouText,
          typed_signature: typedSignature,
          signed_at: signedAt,
          signed_ip: signedIp,
          user_agent: userAgent,
          pdf_path: pdfPath,
        })
        .select("*")
        .single();

      if (insErr) throw insErr;

      const { error: clubUpdErr } = await admin
        .from("clubs")
        .update({
          mou_signed_at: signedAt,
          mou_agreement_id: agreementId,
          mou_pdf_path: pdfPath,
        })
        .eq("id", club.id);
      if (clubUpdErr) throw clubUpdErr;

      // Notify Hugo + send confirmation copy to Coach
      if (notifySecret) {
        const notifyUrl = `${supabaseUrl}/functions/v1/notify-admin-events`;
        const summaryDetails = `Signed by ${typedSignature} (${coachTitle}) • Min seats: ${club.committed_seats ?? "?"} • Rate: $${club.price_per_seat ?? 5} ${String(club.currency || "NZD").toUpperCase()}/student${isNz ? " + 15% GST" : " (0% export GST)"}`;
        // 1. Notify Hugo
        fetch(notifyUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-notify-secret": notifySecret },
          body: JSON.stringify({
            event: "club_mou_signed",
            email: coachEmail,
            name: typedSignature,
            clubName: club.name,
            termName: club.term_name || "Term",
            committedSeats: club.committed_seats,
            endsAt: club.term_end_date ? String(club.term_end_date).slice(0, 10) : undefined,
            details: summaryDetails,
          }),
        }).catch(() => {});

        // 2. Confirmation email to Coach
        if (coachEmail && coachEmail.toLowerCase() !== "hugo@seedtennis.co.nz") {
          fetch(notifyUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-notify-secret": notifySecret },
            body: JSON.stringify({
              event: "club_mou_signed",
              toEmail: coachEmail,
              replyTo: "hugo@seedtennis.co.nz",
              email: coachEmail,
              name: typedSignature,
              clubName: club.name,
              termName: club.term_name || "Term",
              committedSeats: club.committed_seats,
              endsAt: club.term_end_date ? String(club.term_end_date).slice(0, 10) : undefined,
              details: summaryDetails,
            }),
          }).catch(() => {});
        }
      }

      return reply({
        success: true,
        agreement,
        mou_signed_at: signedAt,
        mou_pdf_path: pdfPath,
      });
    }

    return reply({ error: `Unknown action: ${action}` }, 400);
  } catch (err) {
    console.error("sign-club-mou error:", err);
    return reply({ error: err instanceof Error ? err.message : "Action failed." }, 200);
  }
});
