import { corsHeaders } from "./cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const OWNER_EMAILS = new Set(["hugo@seedtennis.co.nz"]);

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const stripeRequest = async (
  path: string,
  secretKey: string,
  method = "GET",
  params?: URLSearchParams,
) => {
  const res = await fetch(`https://api.stripe.com/v1${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${secretKey}`,
      ...(params ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    body: params ? params.toString() : undefined,
  });
  const data = await res.json();
  if (!res.ok) {
    console.error("Stripe API error:", path, res.status, data?.error?.message);
    throw new Error(data?.error?.message || "Stripe request failed.");
  }
  return data;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
    if (!supabaseUrl || !serviceKey) return reply({ error: "Server configuration error." }, 503);

    const admin = createClient(supabaseUrl, serviceKey);
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    const { data: auth, error: authError } = await admin.auth.getUser(jwt);
    const caller = auth?.user;

    if (authError || !caller?.email) {
      return reply({ error: "Unauthorized: Please sign in." }, 401);
    }
    if (!OWNER_EMAILS.has(caller.email.toLowerCase())) {
      return reply({ error: "Forbidden: Owner access only." }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "");

    // 1. LIST ALL CLUBS + COACHES + SEAT COUNTS + PERMANENT INVOICE LEDGER
    if (action === "list_overview") {
      const [
        { data: clubs, error: clubsErr },
        { data: coaches, error: coachesErr },
        { data: clubStudents },
        { data: rawInvoices, error: invErr },
        { data: agreements, error: agErr },
      ] = await Promise.all([
        admin.from("clubs").select("*").order("created_at", { ascending: false }),
        admin
          .from("profiles")
          .select("id, full_name, email, role, created_at")
          .eq("role", "coach")
          .order("full_name", { ascending: true }),
        admin.from("profiles").select("id, club_id").not("club_id", "is", null),
        admin.from("club_invoices").select("*").order("sent_at", { ascending: false }),
        admin.from("club_agreements").select("*").order("signed_at", { ascending: false }),
      ]);

      if (clubsErr) throw clubsErr;
      if (coachesErr) throw coachesErr;
      if (invErr) throw invErr;
      if (agErr) throw agErr;

      // Auto-sync live Stripe status for any currently open invoices
      const invoices = [...(rawInvoices || [])];
      if (stripeKey) {
        for (let i = 0; i < invoices.length; i++) {
          const inv = invoices[i];
          if (inv.status === "open" && inv.stripe_invoice_id) {
            try {
              const liveInv = await stripeRequest(
                `/invoices/${encodeURIComponent(inv.stripe_invoice_id)}`,
                stripeKey,
              );
              const liveStatus = String(liveInv.status || inv.status);
              const paidAt =
                liveStatus === "paid" && liveInv.status_transitions?.paid_at
                  ? new Date(liveInv.status_transitions.paid_at * 1000).toISOString()
                  : inv.paid_at;
              if (liveStatus !== inv.status || paidAt !== inv.paid_at) {
                await admin
                  .from("club_invoices")
                  .update({
                    status: liveStatus,
                    paid_at: paidAt,
                    hosted_invoice_url: liveInv.hosted_invoice_url || inv.hosted_invoice_url,
                    updated_at: new Date().toISOString(),
                  })
                  .eq("id", inv.id);
                invoices[i] = {
                  ...inv,
                  status: liveStatus,
                  paid_at: paidAt,
                  hosted_invoice_url: liveInv.hosted_invoice_url || inv.hosted_invoice_url,
                };
              }
            } catch (e) {
              console.error("Invoice sync error:", inv.stripe_invoice_id, e);
            }
          }
        }
      }

      const seatCounts: Record<string, number> = {};
      for (const st of clubStudents || []) {
        if (st.club_id) seatCounts[st.club_id] = (seatCounts[st.club_id] || 0) + 1;
      }

      const coachIds = [...new Set((clubs || []).map((c) => c.coach_user_id).filter(Boolean))];
      const coachMap: Record<string, { full_name: string | null; email: string | null }> = {};
      if (coachIds.length > 0) {
        const { data: coachProfiles } = await admin
          .from("profiles")
          .select("id, full_name, email")
          .in("id", coachIds);
        for (const cp of coachProfiles || []) {
          coachMap[cp.id] = { full_name: cp.full_name, email: cp.email };
        }
      }

      const enrichedClubs = (clubs || []).map((c) => ({
        ...c,
        seats_used: seatCounts[c.id] || 0,
        coach_name: c.coach_user_id ? coachMap[c.coach_user_id]?.full_name || null : null,
        coach_email: c.coach_user_id ? coachMap[c.coach_user_id]?.email || null : null,
      }));

      return reply({ clubs: enrichedClubs, coaches: coaches || [], invoices, agreements: agreements || [] });
    }

    // 2. GRANT OR REVOKE COACH ROLE BY EMAIL
    if (action === "set_coach_role") {
      const targetEmail = String(body.email || "").trim().toLowerCase();
      const makeCoach = Boolean(body.makeCoach);
      if (!targetEmail) return reply({ error: "Please enter a valid email address." }, 400);

      const { data: prof, error: profErr } = await admin
        .from("profiles")
        .select("id, full_name, email, role")
        .ilike("email", targetEmail)
        .maybeSingle();

      if (profErr) throw profErr;
      if (!prof) {
        return reply({ error: `No Athletic Heroes account found for ${targetEmail}. Ask them to sign up first.` }, 404);
      }

      const newRole = makeCoach ? "coach" : "user";
      const { error: updErr } = await admin
        .from("profiles")
        .update({ role: newRole })
        .eq("id", prof.id);
      if (updErr) throw updErr;

      const compSubId = `comp_${prof.id}`;
      if (makeCoach) {
        await admin.from("user_subscriptions").upsert(
          {
            user_id: prof.id,
            stripe_subscription_id: compSubId,
            stripe_customer_id: null,
            status: "active",
            current_period_end: null,
            plan_type: "year",
            created_at: "2025-01-01T00:00:00.000Z",
            updated_at: new Date().toISOString(),
          },
          { onConflict: "stripe_subscription_id" },
        );
      } else {
        // Revoke coach complimentary access
        await admin
          .from("user_subscriptions")
          .update({ status: "canceled", updated_at: new Date().toISOString() })
          .eq("user_id", prof.id)
          .eq("stripe_subscription_id", compSubId);

        // Deactivate (archive, NEVER delete) all clubs owned by this coach and end club-sponsored student access
        const { data: coachClubs } = await admin
          .from("clubs")
          .select("id")
          .eq("coach_user_id", prof.id);

        for (const cl of coachClubs || []) {
          await admin
            .from("clubs")
            .update({ active: false, updated_at: new Date().toISOString() })
            .eq("id", cl.id);

          await admin
            .from("user_subscriptions")
            .update({ status: "canceled", updated_at: new Date().toISOString() })
            .like("stripe_subscription_id", `club_${cl.id}_%`);

          // Unlink students from deactivated club so they cleanly revert to standard users
          await admin
            .from("profiles")
            .update({ club_id: null })
            .eq("club_id", cl.id);
        }
      }

      return reply({ success: true, email: prof.email, role: newRole });
    }

    // 3. APPROVE & ACTIVATE A PENDING CLUB
    if (action === "approve_club") {
      const clubId = String(body.clubId || "").trim();
      const accessCode = String(body.accessCode || "").trim().toUpperCase();
      const committedSeats = Math.max(1, Number(body.committedSeats) || 20);
      const pricePerSeat = Math.max(0, Number(body.pricePerSeat) || 5);
      const currency = String(body.currency || "nzd").toLowerCase();

      if (!clubId) return reply({ error: "Missing clubId." }, 400);

      const updates: Record<string, unknown> = {
        active: true,
        committed_seats: committedSeats,
        price_per_seat: pricePerSeat,
        currency,
      };
      if (accessCode) updates.access_code = accessCode;

      const { data: updated, error: updErr } = await admin
        .from("clubs")
        .update(updates)
        .eq("id", clubId)
        .select("*")
        .single();
      if (updErr) throw updErr;

      // Auto-email the coach with their live Club Code, Invite Link & Coach Portal button
      const notifySecret = Deno.env.get("ADMIN_NOTIFY_SECRET");
      if (notifySecret && updated.coach_user_id) {
        const { data: coachProf } = await admin
          .from("profiles")
          .select("full_name, email")
          .eq("id", updated.coach_user_id)
          .maybeSingle();
        if (coachProf?.email) {
          await fetch(`${supabaseUrl}/functions/v1/notify-admin-events`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-notify-secret": notifySecret },
            body: JSON.stringify({
              event: "club_approved_coach_notice",
              toEmail: coachProf.email,
              replyTo: "hugo@seedtennis.co.nz",
              name: coachProf.full_name || undefined,
              clubName: updated.name,
              accessCode: updated.access_code,
              termName: updated.term_name || "Term 1",
              committedSeats: updated.committed_seats,
              endsAt: updated.term_end_date ? new Date(updated.term_end_date).toISOString().slice(0, 10) : undefined,
            }),
          }).catch((e) => console.error("Coach approval email error:", e));
        }
      }

      return reply({ success: true, club: updated });
    }

    // 3b. EDIT EXISTING CLUB DETAILS MID-TERM
    if (action === "edit_club") {
      const clubId = String(body.clubId || "").trim();
      if (!clubId) return reply({ error: "Missing clubId." }, 400);

      const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (body.name) updates.name = String(body.name).trim();
      if (body.accessCode) updates.access_code = String(body.accessCode).trim().toUpperCase();
      if (body.committedSeats !== undefined) updates.committed_seats = Math.max(1, Number(body.committedSeats) || 20);
      if (body.pricePerSeat !== undefined) updates.price_per_seat = Math.max(0, Number(body.pricePerSeat) || 5);
      if (body.currency) updates.currency = String(body.currency).toLowerCase();
      if (body.termName) updates.term_name = String(body.termName).trim();

      const { data: updated, error: updErr } = await admin
        .from("clubs")
        .update(updates)
        .eq("id", clubId)
        .select("*")
        .single();
      if (updErr) throw updErr;
      return reply({ success: true, club: updated });
    }

    // 3c. ARCHIVE / DEACTIVATE A FINISHED CLUB (preserves invoice history!)
    if (action === "archive_club") {
      const clubId = String(body.clubId || "").trim();
      if (!clubId) return reply({ error: "Missing clubId." }, 400);

      await admin
        .from("clubs")
        .update({ active: false, updated_at: new Date().toISOString() })
        .eq("id", clubId);

      await admin
        .from("user_subscriptions")
        .update({ status: "canceled", updated_at: new Date().toISOString() })
        .like("stripe_subscription_id", `club_${clubId}_%`);

      await admin
        .from("profiles")
        .update({ club_id: null })
        .eq("club_id", clubId);

      return reply({ success: true });
    }

    // 4. RENEW CLUB FOR NEXT TERM (with fresh code + extended dates)
    if (action === "renew_club") {
      const clubId = String(body.clubId || "").trim();
      const termName = String(body.termName || "Next Term").trim();
      const termStartDate = String(body.termStartDate || "").trim();
      const termWeeks = Math.max(1, Math.min(52, Number(body.termWeeks) || 8));
      const committedSeats = Math.max(1, Number(body.committedSeats) || 20);
      const pricePerSeat = Math.max(0, Number(body.pricePerSeat) || 5);
      const accessCode = String(body.accessCode || "").trim().toUpperCase();
      const currency = String(body.currency || "nzd").toLowerCase();

      if (!clubId || !termStartDate) return reply({ error: "Missing clubId or termStartDate." }, 400);
      const startMs = new Date(`${termStartDate}T00:00:00Z`).getTime();
      if (Number.isNaN(startMs)) return reply({ error: "Invalid start date." }, 400);
      const endIso = new Date(startMs + termWeeks * 7 * 24 * 60 * 60 * 1000).toISOString();

      const updates: Record<string, unknown> = {
        active: true,
        term_name: termName,
        term_start_date: termStartDate,
        term_weeks: termWeeks,
        term_end_date: endIso,
        committed_seats: committedSeats,
        price_per_seat: pricePerSeat,
        currency,
        renewal_reminder_sent_at: null,
        mou_signed_at: null,
        mou_agreement_id: null,
        mou_pdf_path: null,
      };
      if (accessCode) updates.access_code = accessCode;

      const { data: updated, error: updErr } = await admin
        .from("clubs")
        .update(updates)
        .eq("id", clubId)
        .select("*")
        .single();
      if (updErr) throw updErr;

      // Immediately extend current_period_end for all continuing students in this club
      await admin
        .from("user_subscriptions")
        .update({ status: "active", current_period_end: endIso, updated_at: new Date().toISOString() })
        .like("stripe_subscription_id", `club_${clubId}_%`);

      return reply({ success: true, club: updated });
    }

    // 5. CREATE & SEND A REAL STRIPE INVOICE TO THE COACH
    if (action === "send_stripe_invoice") {
      if (!stripeKey) return reply({ error: "Stripe is not configured." }, 503);

      const clubId = String(body.clubId || "").trim();
      const seatsToBill = Math.max(1, Number(body.seatsToBill) || 20);
      const pricePerSeat = Math.max(0.5, Number(body.pricePerSeat) || 5);
      const currency = String(body.currency || "nzd").toLowerCase();
      const includeNzGst = body.includeNzGst !== undefined ? Boolean(body.includeNzGst) : currency === "nzd";
      const daysUntilDue = Math.max(1, Math.min(60, Number(body.daysUntilDue) || 7));
      const customDescription = String(body.description || "").trim();
      const NZ_GST_TAX_RATE_ID = "txr_1Ul3VNG9tN9Cwc9aiebyyykw";

      const { data: club, error: clubErr } = await admin
        .from("clubs")
        .select("*")
        .eq("id", clubId)
        .single();
      if (clubErr || !club) return reply({ error: "Club not found." }, 404);

      const { data: coach } = await admin
        .from("profiles")
        .select("full_name, email")
        .eq("id", club.coach_user_id)
        .maybeSingle();

      const coachEmail = String(body.coachEmail || coach?.email || "").trim();
      if (!coachEmail) return reply({ error: "No coach email found for this club." }, 400);

      // Find or create Stripe Customer for the coach
      const existingCusts = await stripeRequest(
        `/customers?email=${encodeURIComponent(coachEmail)}&limit=1`,
        stripeKey,
      );
      let customerId = existingCusts?.data?.[0]?.id;
      if (!customerId) {
        const custParams = new URLSearchParams({
          email: coachEmail,
          name: coach?.full_name || club.name,
          "metadata[club_id]": club.id,
          "metadata[club_name]": club.name,
        });
        const newCust = await stripeRequest("/customers", stripeKey, "POST", custParams);
        customerId = newCust.id;
      }

      // 1. Create Draft Invoice (exclude unrelated pending items; attach NZ 15% GST tax rate when NZ club)
      const invoiceFooter = includeNzGst
        ? "TAX INVOICE • SEED Tennis Limited (New Zealand) • NZBN: 9429048137638 • GST #: 131-868-669 • Athletic Heroes (athleticheroes.app)"
        : "Athletic Heroes — a product of SEED Tennis Limited (New Zealand) • NZBN: 9429048137638 • Zero-rated export supply (0% NZ GST).";

      const invParams = new URLSearchParams({
        customer: customerId,
        collection_method: "send_invoice",
        pending_invoice_items_behavior: "exclude",
        days_until_due: String(daysUntilDue),
        currency,
        footer: invoiceFooter,
        description:
          customDescription ||
          `Athletic Heroes Club Programme — ${club.name} (${club.term_name || "Term"})`,
        "metadata[club_id]": club.id,
        "metadata[club_name]": club.name,
        "metadata[term_name]": club.term_name || "",
        "metadata[nz_gst_applied]": includeNzGst ? "true" : "false",
      });
      if (includeNzGst) {
        invParams.set("default_tax_rates[0]", NZ_GST_TAX_RATE_ID);
      }
      const invoice = await stripeRequest("/invoices", stripeKey, "POST", invParams);

      // 2. Add Invoice Line Item (total amount in cents — works across all Stripe API versions)
      const totalAmountCents = Math.round(seatsToBill * pricePerSeat * 100);
      const itemParams = new URLSearchParams({
        customer: customerId,
        invoice: invoice.id,
        currency,
        amount: String(totalAmountCents),
        description: `Athletic Heroes Student Term Access — ${club.name} (${club.term_name || "Term"}: ${seatsToBill} students × $${pricePerSeat.toFixed(2)} ${currency.toUpperCase()})`,
      });
      await stripeRequest("/invoiceitems", stripeKey, "POST", itemParams);

      // 3. Finalize & Send Invoice via Stripe (emails coach + generates hosted pay link)
      const finalized = await stripeRequest(`/invoices/${invoice.id}/finalize`, stripeKey, "POST", new URLSearchParams());
      const sent = await stripeRequest(`/invoices/${finalized.id}/send`, stripeKey, "POST", new URLSearchParams());

      const hostedUrl = sent.hosted_invoice_url || finalized.hosted_invoice_url || null;
      const nowIso = new Date().toISOString();
      await admin
        .from("clubs")
        .update({
          last_invoice_id: sent.id,
          last_invoice_url: hostedUrl,
          last_invoice_sent_at: nowIso,
          price_per_seat: pricePerSeat,
          currency,
        })
        .eq("id", club.id);

      const finalTotalNumber = sent.total !== undefined
        ? Number((Number(sent.total) / 100).toFixed(2))
        : Number((seatsToBill * pricePerSeat * (includeNzGst ? 1.15 : 1)).toFixed(2));

      // Permanently record in CRM club_invoices ledger (never deleted even if coach/club is revoked)
      await admin.from("club_invoices").upsert(
        {
          club_id: club.id,
          club_name: club.name,
          coach_email: coachEmail,
          coach_name: coach?.full_name || null,
          term_name: club.term_name || null,
          seats_billed: seatsToBill,
          price_per_seat: pricePerSeat,
          total_amount: finalTotalNumber,
          currency,
          stripe_invoice_id: sent.id,
          hosted_invoice_url: hostedUrl,
          status: String(sent.status || "open"),
          sent_at: nowIso,
          updated_at: nowIso,
        },
        { onConflict: "stripe_invoice_id" },
      );

      return reply({
        success: true,
        invoiceId: sent.id,
        invoiceUrl: hostedUrl,
        total: finalTotalNumber.toFixed(2),
        currency: currency.toUpperCase(),
        sentTo: coachEmail,
      });
    }

    // 6. VOID AN UNPAID (OPEN) STRIPE INVOICE
    if (action === "void_stripe_invoice") {
      if (!stripeKey) return reply({ error: "Stripe is not configured." }, 503);
      const stripeInvoiceId = String(body.stripeInvoiceId || "").trim();
      if (!stripeInvoiceId) return reply({ error: "Missing stripeInvoiceId." }, 400);

      const voided = await stripeRequest(
        `/invoices/${encodeURIComponent(stripeInvoiceId)}/void`,
        stripeKey,
        "POST",
        new URLSearchParams(),
      );

      await admin
        .from("club_invoices")
        .update({ status: String(voided.status || "void"), updated_at: new Date().toISOString() })
        .eq("stripe_invoice_id", stripeInvoiceId);

      return reply({ success: true, invoiceId: stripeInvoiceId, status: voided.status || "void" });
    }

    // 7. GET SIGNED DOWNLOAD URL FOR ANY CLUB MOU PDF (OWNER ONLY)
    if (action === "get_mou_download_url") {
      const pdfPath = String(body.pdfPath || "").trim();
      if (!pdfPath) return reply({ error: "Missing pdfPath." }, 400);

      const { data: signed, error: signErr } = await admin.storage
        .from("club-agreements")
        .createSignedUrl(pdfPath, 300);
      if (signErr || !signed?.signedUrl) {
        throw signErr || new Error("Could not generate download link.");
      }
      return reply({ success: true, url: signed.signedUrl });
    }

    return reply({ error: `Unknown action: ${action}` }, 400);
  } catch (err) {
    console.error("owner-club-actions error:", err);
    return reply({ error: err instanceof Error ? err.message : "Action failed." }, 200);
  }
});
