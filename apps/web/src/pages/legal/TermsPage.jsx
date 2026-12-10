import React from 'react';
const TermsPage = () => {
  return <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl md:text-4xl font-bold text-ah-blue mb-2">Terms of Use Athletic Heroes (a product of SEED Tennis)</h1>
      <p className="text-muted-foreground italic mb-8">Last updated: 20 August 2025</p>
      
      <div className="prose max-w-none text-ah-slate space-y-6">
        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">1) Who we are</h2>
          <p>Athletic Heroes is a strength and conditioning training program owned and operated by SEED Tennis Limited (“SEED Tennis”, “we”, “us”, “our”). The program was designed and developed by Hugo Santos (Tennis Coach, Director, SEED Tennis) and Hernan Garcia (Strength & Conditioning NZ Coach). These Terms govern your use of our apps and websites (including subdomains such as videos.athleticheroes.app). By using Athletic Heroes, you agree to these Terms. </p>
          <p>
            <strong>Contact:</strong> admin@seedtennis.co.nz
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">2) Who can use the app</h2>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li><strong>Minors:</strong> Athletic Heroes is designed for young athletes and must be used with a parent/guardian’s consent and supervision where required by law.</li>
            <li>You must provide accurate registration information and keep your login secure.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">3) Safety & medical notice</h2>
          <p>
            Athletic Heroes provides training guidance and educational content only. It is not medical advice. Consult a healthcare professional before starting any new exercise programme, especially if you have injuries or medical conditions. Stop activity if you feel pain, dizziness, or unwell. You are responsible for safe participation.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">4) Your account & security</h2>
          <p>
            Keep your credentials confidential. You are responsible for activity on your account. Tell us promptly if you suspect unauthorised access.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">5) Subscriptions, billing & Stripe</h2>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li>Athletic Heroes access is sold as a monthly, auto-renewing subscription billed by Stripe on behalf of SEED Tennis Limited.</li>
            <li>You authorise recurring charges until you cancel.</li>
            <li>We may update prices; if so, we’ll notify you in advance and the change will apply on your next billing cycle.</li>
            <li>Taxes may apply depending on your location.</li>
            <li><strong>Merchant of record:</strong> SEED Tennis Limited. We do not store full card numbers; Stripe processes payments.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">6) Cancellations & renewals</h2>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li>You can cancel anytime, effective at the end of the current paid month.</li>
            <li>Access remains active through the period you’ve already paid for.</li>
            <li>See our Refund Policy (linked in the footer) for details on refunds (generally not provided).</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">7) Content & intellectual property</h2>
          <p>
            All content (videos, text, graphics, logos, training plans, badges) is owned by SEED Tennis or its licensors and is protected by IP laws. We grant you a personal, non-transferable, revocable licence to use the app for your own training. Do not copy, repost, resell, or exploit the content.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">8) Acceptable use</h2>
          <p>
            Don’t misuse the service. For example, do not:
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li>Upload illegal, harmful, or abusive content.</li>
            <li>Interfere with security or attempt to reverse engineer.</li>
            <li>Share another person’s personal information without consent.</li>
            <li>Use automated tools to scrape content.</li>
          </ul>
          <p>
            We may suspend or terminate accounts that breach these Terms.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">9) Training logs, levels & certificates</h2>
          <p>
            We store logs, assessments, and calculated levels to show progress. Scores and badges are informational only and are not professional certifications or guarantees of performance.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">10) Privacy</h2>
          <p>
            Your use is also governed by our Privacy Policy (see footer link). It explains what we collect, why, and your rights.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">11) Third-party services</h2>
          <p>
            We use third-party providers (e.g., Stripe for payments, hosting, analytics). Their terms and privacy practices may apply where you interact with them.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">12) Disclaimers & liability</h2>
          <p>
            To the fullest extent permitted by law, the service is provided “as is” and “as available”. We do not warrant uninterrupted or error-free operation. To the extent allowed by law, SEED Tennis Limited is not liable for indirect, incidental, or consequential damages arising from your use. Nothing limits liability that cannot be limited by law.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">13) Changes to the service / Terms</h2>
          <p>
            We may update features or these Terms. If changes are material, we’ll notify you in-app or by email. Continued use after changes means you accept the updated Terms.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">14) Governing law</h2>
          <p>
            These Terms are governed by the laws of New Zealand, and the New Zealand courts have jurisdiction, unless a different mandatory law applies where you live.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">15) Contact</h2>
          <p>
            Questions about these Terms: admin@seedtennis.co.nz
          </p>
        </section>
      </div>
    </div>;
};
export default TermsPage;