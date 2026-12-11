import nodemailer from "npm:nodemailer@6.9.15";

const LOGO_URL =
  "https://yfcxxmclpyvakgrfposx.supabase.co/storage/v1/object/public/certificate-templates/athletic-heroes-logo.png";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-notify-secret",
};

interface NotifyPayload {
  event: "signup" | "subscription_started" | "subscription_canceled" | "club_joined" | "club_overage" | "club_inquiry" | "club_renewal_due" | "club_renewal_request" | "club_renewal_coach_notice" | "club_approved_coach_notice" | "club_mou_signed" | "test";
  toEmail?: string;
  replyTo?: string;
  email?: string;
  name?: string;
  plan?: string;
  status?: string;
  endsAt?: string;
  details?: string;
  clubName?: string;
  accessCode?: string;
  termName?: string;
  seatsUsed?: number;
  committedSeats?: number;
  timestamp?: string;
}

const escapeHtml = (val: string) =>
  val
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const buildEmail = (p: NotifyPayload) => {
  const userEmail = escapeHtml(p.email || "Unknown email");
  const userName = p.name ? escapeHtml(p.name) : "";
  const when = escapeHtml(p.timestamp || new Date().toUTCString());

  let subject = "Athletic Heroes Admin Alert";
  let badge = "ADMIN ALERT";
  let badgeBg = "#1E293B";
  let badgeColor = "#FFDE00";
  let heading = "Athletic Heroes Notification";
  let rows: Array<[string, string]> = [["Email", userEmail]];

  if (p.event === "signup") {
    subject = `New Athletic Heroes Signup: ${p.email || "New User"}`;
    badge = "NEW SIGNUP";
    badgeBg = "#EC008C";
    badgeColor = "#FFFFFF";
    heading = "New User Registered on Athletic Heroes";
    rows = [
      ["Email", userEmail],
      ...(userName ? [["Name", userName] as [string, string]] : []),
      ["Registered At", when],
    ];
  } else if (p.event === "subscription_started") {
    const isTrial = p.status === "trialing";
    subject = `New Athletic Heroes ${isTrial ? "7-Day Free Trial" : "Subscription"}: ${p.email || "Customer"}`;
    badge = isTrial ? "NEW 7-DAY TRIAL" : "NEW SUBSCRIPTION";
    badgeBg = "#16A34A";
    badgeColor = "#FFFFFF";
    heading = isTrial ? "New 7-Day Free Trial Started" : "New Paid Subscription Started";
    rows = [
      ["Email", userEmail],
      ["Plan", escapeHtml(p.plan || "Athletic Heroes")],
      ["Status", escapeHtml(p.status || "active")],
      ...(p.endsAt ? [[isTrial ? "Trial Ends" : "Renews", escapeHtml(p.endsAt)] as [string, string]] : []),
      ["Time", when],
    ];
  } else if (p.event === "subscription_canceled") {
    subject = `Athletic Heroes Cancellation: ${p.email || "Customer"}`;
    badge = "CANCELLATION";
    badgeBg = "#DC2626";
    badgeColor = "#FFFFFF";
    heading = "Subscription Canceled";
    rows = [
      ["Email", userEmail],
      ...(p.plan ? [["Plan", escapeHtml(p.plan)] as [string, string]] : []),
      ["Status", escapeHtml(p.status || "canceled")],
      ...(p.endsAt ? [["Access Ends", escapeHtml(p.endsAt)] as [string, string]] : []),
      ...(p.details ? [["Note", escapeHtml(p.details)] as [string, string]] : []),
      ["Time", when],
    ];
  } else if (p.event === "club_joined") {
    subject = `New Club Student: ${p.email || "Student"} (${p.clubName || "Club"})`;
    badge = "CLUB STUDENT";
    badgeBg = "#2563EB";
    badgeColor = "#FFFFFF";
    heading = `New Student Joined ${escapeHtml(p.clubName || "Club")}`;
    rows = [
      ["Student Email", userEmail],
      ...(userName ? [["Student Name", userName] as [string, string]] : []),
      ["Club", escapeHtml(p.clubName || "Club")],
      ["Seats Used", `${p.seatsUsed ?? 1} / ${p.committedSeats ?? "?"}`],
      ...(p.endsAt ? [["Term Ends", escapeHtml(p.endsAt)] as [string, string]] : []),
      ["Time", when],
    ];
  } else if (p.event === "club_overage") {
    subject = `SEAT OVERAGE ALERT: ${p.clubName || "Club"} (${p.seatsUsed}/${p.committedSeats} seats)`;
    badge = "SEAT OVERAGE";
    badgeBg = "#EA580C";
    badgeColor = "#FFFFFF";
    heading = `Seat Limit Exceeded for ${escapeHtml(p.clubName || "Club")}`;
    rows = [
      ["Club", escapeHtml(p.clubName || "Club")],
      ["Seats Used", `<strong>${p.seatsUsed} / ${p.committedSeats} committed</strong>`],
      ["New Student", userEmail],
      ...(userName ? [["Student Name", userName] as [string, string]] : []),
      ["Action Needed", "Student was granted access automatically. Invoice coach for extra seat(s) and update committed_seats in Supabase."],
      ["Time", when],
    ];
  } else if (p.event === "club_mou_signed") {
    subject = `Partner Club Agreement (MOU) Signed: ${p.clubName || "Club"} (${p.termName || "Term"})`;
    badge = "MOU SIGNED";
    badgeBg = "#16A34A";
    badgeColor = "#FFFFFF";
    heading = `Partner Club Agreement Signed — ${escapeHtml(p.clubName || "Club")}`;
    rows = [
      ["Club", escapeHtml(p.clubName || "Club")],
      ["Term", escapeHtml(p.termName || "Current Term")],
      ["Signed By", `${userName || userEmail} (${userEmail})`],
      ...(p.committedSeats ? [["Minimum Committed Seats", `${p.committedSeats} students`] as [string, string]] : []),
      ...(p.endsAt ? [["Term Ends", escapeHtml(p.endsAt)] as [string, string]] : []),
      ...(p.details ? [["Summary", escapeHtml(p.details)] as [string, string]] : []),
      ["PDF Copy", "Saved securely in Athletic Heroes — downloadable anytime from Coach Portal & Owner Hub."],
      ["Signed At", when],
    ];
  } else if (p.event === "club_inquiry") {
    subject = `Coach Programme Request: ${p.email || "Coach"}`;
    badge = "COACH REQUEST";
    badgeBg = "#7C3AED";
    badgeColor = "#FFFFFF";
    heading = "Coach Wants to Launch Athletic Heroes for Their Programme";
    rows = [
      ["Coach Email", userEmail],
      ...(userName ? [["Coach Name", userName] as [string, string]] : []),
      ...(p.clubName ? [["Club / Programme", escapeHtml(p.clubName)] as [string, string]] : []),
      ...(p.committedSeats ? [["Estimated Students", String(p.committedSeats)] as [string, string]] : []),
      ...(p.details ? [["Message", escapeHtml(p.details)] as [string, string]] : []),
      ["Time", when],
    ];
  } else if (p.event === "club_renewal_due") {
    subject = `Club Renewal Due Soon: ${p.clubName || "Club"} (Ends ${p.endsAt || "soon"})`;
    badge = "RENEWAL REMINDER";
    badgeBg = "#D97706";
    badgeColor = "#FFFFFF";
    heading = `${escapeHtml(p.clubName || "Club")} Term Is Ending Soon`;
    rows = [
      ["Club", escapeHtml(p.clubName || "Club")],
      ["Coach Email", userEmail],
      ...(userName ? [["Coach Name", userName] as [string, string]] : []),
      ["Term Ends", escapeHtml(p.endsAt || "Soon")],
      ["Seats Used", `${p.seatsUsed ?? 0} / ${p.committedSeats ?? "?"} committed`],
      ...(p.details ? [["Details", escapeHtml(p.details)] as [string, string]] : []),
      ["Next Step", "Email the coach to confirm next term dates & student count, update term_end_date in Supabase, and schedule their Stripe invoice."],
    ];
  } else if (p.event === "club_renewal_request") {
    subject = `Next Term Renewal Request: ${p.clubName || "Club"}`;
    badge = "RENEWAL REQUEST";
    badgeBg = "#059669";
    badgeColor = "#FFFFFF";
    heading = `${escapeHtml(p.clubName || "Club")} Requested Next Term Renewal`;
    rows = [
      ["Club", escapeHtml(p.clubName || "Club")],
      ["Coach Email", userEmail],
      ...(userName ? [["Coach Name", userName] as [string, string]] : []),
      ...(p.committedSeats ? [["Next Term Students", String(p.committedSeats)] as [string, string]] : []),
      ...(p.details ? [["Details", escapeHtml(p.details)] as [string, string]] : []),
      ["Time", when],
    ];
  } else if (p.event === "club_renewal_coach_notice") {
    const coachFirst = userName ? userName.split(" ")[0] : "Coach";
    const clubLabel = escapeHtml(p.clubName || "your club");
    const endLabel = escapeHtml(p.endsAt || "soon");
    const subjectCoach = `Athletic Heroes - Your ${p.clubName || "Club"} Term Ends Soon (${p.endsAt || "14 Days"})`;
    const htmlCoach = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background-color:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E293B;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F1F5F9;padding:28px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#FFFFFF;border-radius:14px;overflow:hidden;border:1px solid #E2E8F0;">
            <tr>
              <td align="center" style="padding:24px 24px 14px;background-color:#FFFFFF;border-bottom:3px solid #FFDE00;">
                <img src="${LOGO_URL}" alt="Athletic Heroes" width="120" style="display:block;height:auto;border:0;" />
              </td>
            </tr>
            <tr>
              <td style="padding:28px 28px 20px;text-align:left;">
                <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:800;letter-spacing:0.6px;background-color:#EC008C;color:#FFFFFF;margin-bottom:12px;">TERM RENEWAL</span>
                <h1 style="margin:0 0 12px;font-size:21px;line-height:1.3;font-weight:800;color:#1E293B;">Hi ${coachFirst}, your ${clubLabel} term is coming to an end</h1>
                <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">
                  Your current Athletic Heroes term for <strong>${clubLabel}</strong> ends on <strong>${endLabel}</strong> (currently ${p.seatsUsed ?? 0} of ${p.committedSeats ?? "?"} seats used).
                </p>
                <div style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:16px;margin:16px 0;">
                  <div style="font-size:13px;font-weight:700;color:#1E293B;margin-bottom:8px;">How next-term renewal works (3 simple steps):</div>
                  <ol style="margin:0;padding-left:18px;font-size:13px;line-height:1.7;color:#334155;">
                    <li><strong>Update your roster:</strong> Open your Coach Portal and remove any students who aren&rsquo;t continuing next term to free up seats.</li>
                    <li><strong>Confirm next term:</strong> Click <strong>Renew for Next Term</strong> in your Coach Portal (or simply reply to this email) to confirm your next term dates &amp; student count with Hugo.</li>
                    <li><strong>Automatic renewal + fresh code:</strong> Every student you keep on your roster stays unlocked automatically (no action needed from returning parents!), and we&rsquo;ll give you a <strong>new Club Access Code</strong> for incoming students so old codes can&rsquo;t be shared.</li>
                  </ol>
                </div>
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:24px auto 8px;">
                  <tr>
                    <td align="center" bgcolor="#1E293B" style="border-radius:8px;">
                      <a href="https://athleticheroes.app/coach" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:700;color:#FFDE00;text-decoration:none;border-radius:8px;">Open Coach Portal</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:16px 0 0;font-size:13px;line-height:1.6;color:#64748B;">
                  Have questions? Simply reply to this email or contact Hugo directly at <a href="mailto:hugo@seedtennis.co.nz" style="color:#EC008C;">hugo@seedtennis.co.nz</a>.
                </p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:16px 24px;background-color:#F8FAFC;border-top:1px solid #E2E8F0;font-size:12px;line-height:1.6;color:#64748B;">
                <strong>Athletic Heroes</strong> &bull; Youth Athletic Development<br/>
                <a href="https://athleticheroes.app" style="color:#EC008C;text-decoration:none;">athleticheroes.app</a>
                <div style="margin-top:8px;padding-top:8px;border-top:1px solid #E2E8F0;font-size:11px;color:#64748B;">
                  Athletic Heroes is a product of <strong>SEED Tennis Limited</strong> (New Zealand) &bull;
                  <a href="https://seedtennis.co.nz" style="color:#1E293B;text-decoration:underline;">seedtennis.co.nz</a>
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
    return { subject: subjectCoach, html: htmlCoach };
  } else if (p.event === "club_approved_coach_notice") {
    const coachFirst = userName ? userName.split(" ")[0] : "Coach";
    const clubLabel = escapeHtml(p.clubName || "your club");
    const codeLabel = escapeHtml(p.accessCode || "");
    const termLabel = escapeHtml(p.termName || "this term");
    const endLabel = escapeHtml(p.endsAt || "");
    const inviteLink = `https://athleticheroes.app/join/${encodeURIComponent(p.accessCode || "")}`;
    const subjectApproved = `Athletic Heroes - Your ${p.clubName || "Club"} Programme Is Live! (Code: ${p.accessCode || ""})`;
    const htmlApproved = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background-color:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E293B;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F1F5F9;padding:28px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#FFFFFF;border-radius:14px;overflow:hidden;border:1px solid #E2E8F0;">
            <tr>
              <td align="center" style="padding:24px 24px 14px;background-color:#FFFFFF;border-bottom:3px solid #FFDE00;">
                <img src="${LOGO_URL}" alt="Athletic Heroes" width="120" style="display:block;height:auto;border:0;" />
              </td>
            </tr>
            <tr>
              <td style="padding:28px 28px 20px;text-align:left;">
                <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:800;letter-spacing:0.6px;background-color:#16A34A;color:#FFFFFF;margin-bottom:12px;">CLUB APPROVED</span>
                <h1 style="margin:0 0 12px;font-size:21px;line-height:1.3;font-weight:800;color:#1E293B;">Welcome aboard, ${coachFirst}! ${clubLabel} is now live</h1>
                <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">
                  Your Athletic Heroes club programme for <strong>${clubLabel}</strong> (${termLabel}, up to <strong>${p.committedSeats ?? 20} students</strong>${endLabel ? `, access through ${endLabel}` : ""}) is officially active!
                </p>
                <div style="background-color:#F8FAFC;border:2px dashed #EC008C;border-radius:10px;padding:16px;margin:16px 0;text-align:center;">
                  <div style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#64748B;font-weight:700;">Your Club Access Code</div>
                  <div style="font-size:26px;font-family:monospace;font-weight:800;letter-spacing:3px;color:#1E293B;margin:6px 0;">${codeLabel}</div>
                  <div style="font-size:12px;color:#334155;">Direct parent signup link:<br/><a href="${inviteLink}" style="color:#EC008C;font-weight:600;">${inviteLink}</a></div>
                </div>
                <p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#334155;">
                  <strong>Next steps:</strong> Open your <strong>Coach Portal</strong> to download your printable <strong>QR Code Poster</strong> for your club noticeboard, copy the ready-to-send parent WhatsApp/Email message, track student progress, and print co-branded certificates!
                </p>
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:22px auto 8px;">
                  <tr>
                    <td align="center" bgcolor="#1E293B" style="border-radius:8px;">
                      <a href="https://athleticheroes.app/coach" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:700;color:#FFDE00;text-decoration:none;border-radius:8px;">Open Your Coach Portal</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:16px 0 0;font-size:12px;line-height:1.6;color:#64748B;">
                  Questions? Simply reply to this email (replies go straight to Hugo at hugo@seedtennis.co.nz).
                </p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:16px 24px;background-color:#F8FAFC;border-top:1px solid #E2E8F0;font-size:12px;line-height:1.6;color:#64748B;">
                <strong>Athletic Heroes</strong> &bull; Youth Athletic Development<br/>
                <a href="https://athleticheroes.app" style="color:#EC008C;text-decoration:none;">athleticheroes.app</a>
                <div style="margin-top:8px;padding-top:8px;border-top:1px solid #E2E8F0;font-size:11px;color:#64748B;">
                  Athletic Heroes is a product of <strong>SEED Tennis Limited</strong> (New Zealand) &bull;
                  <a href="https://seedtennis.co.nz" style="color:#1E293B;text-decoration:underline;">seedtennis.co.nz</a>
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
    return { subject: subjectApproved, html: htmlApproved };
  } else if (p.event === "test") {
    subject = "Athletic Heroes - Admin Notifications Are Live!";
    badge = "TEST ALERT";
    heading = "Admin Notifications Connected Successfully";
    rows = [
      ["Recipients", "hugo@seedtennis.co.nz, hernan.garcia@hotmail.co.nz"],
      ["Triggers Active", "New Signups, New 7-Day Trials / Subscriptions, Cancellations"],
      ["Time", when],
    ];
  }

  const rowsHtml = rows
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding:8px 0;font-size:13px;color:#64748B;width:130px;vertical-align:top;"><strong>${label}:</strong></td>
          <td style="padding:8px 0;font-size:14px;color:#1E293B;vertical-align:top;">${val}</td>
        </tr>`,
    )
    .join("");

  const replyButton =
    p.email && p.event !== "test"
      ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:24px auto 8px;">
          <tr>
            <td align="center" bgcolor="#1E293B" style="border-radius:8px;">
              <a href="mailto:${encodeURIComponent(p.email)}?subject=${encodeURIComponent("Welcome to Athletic Heroes!")}" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:700;color:#FFDE00;text-decoration:none;border-radius:8px;">Send Welcome / Follow-Up Email</a>
            </td>
          </tr>
        </table>`
      : "";

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background-color:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E293B;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F1F5F9;padding:28px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#FFFFFF;border-radius:14px;overflow:hidden;border:1px solid #E2E8F0;">
            <tr>
              <td align="center" style="padding:24px 24px 14px;background-color:#FFFFFF;border-bottom:3px solid #FFDE00;">
                <img src="${LOGO_URL}" alt="Athletic Heroes" width="120" style="display:block;height:auto;border:0;" />
              </td>
            </tr>
            <tr>
              <td style="padding:28px 28px 20px;">
                <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:800;letter-spacing:0.6px;background-color:${badgeBg};color:${badgeColor};margin-bottom:12px;">${badge}</span>
                <h1 style="margin:0 0 16px;font-size:20px;line-height:1.3;font-weight:800;color:#1E293B;">${heading}</h1>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:1px solid #E2E8F0;border-bottom:1px solid #E2E8F0;padding:8px 0;">
                  ${rowsHtml}
                </table>
                ${replyButton}
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:16px 24px;background-color:#F8FAFC;border-top:1px solid #E2E8F0;font-size:12px;line-height:1.6;color:#64748B;">
                <strong>Athletic Heroes</strong> &bull; Youth Athletic Development<br/>
                <a href="https://athleticheroes.app" style="color:#EC008C;text-decoration:none;">athleticheroes.app</a>
                <div style="margin-top:8px;padding-top:8px;border-top:1px solid #E2E8F0;font-size:11px;color:#64748B;">
                  Athletic Heroes is a product of <strong>SEED Tennis Limited</strong> (New Zealand) &bull;
                  <a href="https://seedtennis.co.nz" style="color:#1E293B;text-decoration:underline;">seedtennis.co.nz</a>
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html };
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const expectedSecret = Deno.env.get("ADMIN_NOTIFY_SECRET");
    const providedSecret = req.headers.get("x-notify-secret");
    if (!expectedSecret || providedSecret !== expectedSecret) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const smtpHost = Deno.env.get("SMTP_HOST") || "smtp.hostinger.com";
    const smtpPort = Number(Deno.env.get("SMTP_PORT") || "465");
    const smtpUser = Deno.env.get("SMTP_USER") || "noreply@athleticheroes.app";
    const smtpPass = Deno.env.get("SMTP_PASS");
    const recipients =
      Deno.env.get("ADMIN_NOTIFY_EMAILS") ||
      "hugo@seedtennis.co.nz";

    if (!smtpPass) {
      throw new Error("Missing SMTP_PASS secret");
    }

    const payload = (await req.json()) as NotifyPayload;
    const { subject, html } = buildEmail(payload);

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass },
    });

    const info = await transporter.sendMail({
      from: `Athletic Heroes <${smtpUser}>`,
      to: payload.toEmail || recipients,
      ...(payload.replyTo ? { replyTo: payload.replyTo } : {}),
      subject,
      html,
    });

    console.log("Admin notification sent:", info.messageId, subject);
    return new Response(JSON.stringify({ ok: true, messageId: info.messageId }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("notify-admin-events error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : String(err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
