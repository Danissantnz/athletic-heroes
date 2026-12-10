import React from 'react';
const PrivacyPage = () => {
  return <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl md:text-4xl font-bold text-ah-blue mb-2">Athletic Heroes (a product of SEED Tennis) Privacy Policy</h1>
      <p className="text-muted-foreground italic mb-8"></p>
      
      <div className="prose max-w-none text-ah-slate space-y-6">
        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">1) Who we are</h2>
          <p>Athletic Heroes is a strength and conditioning training program owned and operated by SEED Tennis Limited (“SEED Tennis”, “we”, “us”, “our”). The program was designed and developed by Hugo Santos (Tennis Coach, Director, SEED Tennis) and Hernan Garcia (Strength & Conditioning NZ Coach)  This policy explains how we collect, use, share, and protect personal information when you use our apps and websites, including subdomains used for media (e.g., athleticheroes.app and videos.athleticheroes.app).</p>
          <p>
            <strong>Contact:</strong> admin@seedtennis.co.nz
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">2) What this policy covers</h2>
          <p>
            This policy applies to players, parents/guardians, coaches, and visitors who use Athletic Heroes. By using our services, you agree to this policy.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">3) Information we collect</h2>
          
          <h3 className="text-xl font-semibold text-ah-slate mt-4">Information you (or a parent/guardian) provide</h3>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li><strong>Account/Profile:</strong> name, display name, email, password, age group or date of birth (for juniors), parent/guardian contact if applicable.</li>
            <li><strong>Training & Assessments:</strong> exercise selections, reps/seconds, performance scores (1–4), super-ability averages, medal/level outcomes, certificates earned, attempts history (where enabled).</li>
            <li><strong>Communications:</strong> messages you send us (support, feedback), quiz responses (if enabled).</li>
          </ul>

          <h3 className="text-xl font-semibold text-ah-slate mt-4">Automatically collected</h3>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li><strong>Device/Usage:</strong> IP address, browser/app version, device type, pages/screens viewed, buttons tapped, crash/diagnostic logs.</li>
            <li><strong>Cookies/Local storage:</strong> used for login sessions, preferences, and performance.</li>
          </ul>

          <h3 className="text-xl font-semibold text-ah-slate mt-4">Payments</h3>
          <p>
            Processed by Stripe on behalf of SEED Tennis Limited. We do not collect or store full credit-card numbers on our servers. Your card data is sent directly to Stripe. Your statement may show “SEED TENNIS”.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">4) How we use your information</h2>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li><strong>Provide the service:</strong> create/manage accounts, authenticate users, save logs/assessments, compute super-ability levels and medals, generate certificates, show history and dashboards.</li>
            <li><strong>Improve the service:</strong> analytics, quality, safety, troubleshooting, and new features.</li>
            <li><strong>Communications:</strong> essential notices (account, security, receipts); with consent, occasional tips or updates (you can unsubscribe).</li>
            <li><strong>Compliance & safety:</strong> detect/prevent misuse; meet legal obligations.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">5) Legal bases (where applicable)</h2>
          <p>
            We rely on one or more of: consent; performance of a contract (providing the app); legitimate interests (running and improving the program); legal obligations.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">6) How we share information</h2>
          <p>
            We do not sell personal data. We share only as needed to operate the app:
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li><strong>Service providers (hosting, database, authentication, analytics, email, media delivery, and Stripe for payments).</strong> They must keep data confidential and use it only to provide their services to us.</li>
            <li><strong>Coaches/club admins</strong> linked to your account, to view training progress and assessments.</li>
            <li><strong>Authorities or legal requests,</strong> where required by law or to protect rights and safety.</li>
          </ul>
          <p>
            If we ever reorganise our services, information may be transferred consistent with this policy.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">7) International transfers</h2>
          <p>
            Service providers may process data in other countries. We take steps to protect your data consistent with this policy and applicable law.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">8) Security</h2>
          <p>
            We use technical and organisational measures to protect personal information (encryption in transit, access controls, least-privilege admin). No system is 100% secure; please keep your login confidential and contact us if you suspect unauthorised access.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">9) Retention</h2>
          <p>
            We keep personal information only as long as necessary to provide the service and for legitimate business or legal purposes. If you close your account, we will delete or anonymise personal data within a reasonable period, except where we must retain certain records (e.g., transaction records).
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">10) Children, parents, and guardians</h2>
          <p>
            Athletic Heroes serves young athletes with adult oversight. Where required by local law, a parent/guardian must create or approve the account for a child user. Parents/guardians can review, update, or request deletion of a child’s information by emailing admin@seedtennis.co.nz.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">11) Your rights & choices</h2>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li><strong>Access/Correction/Deletion:</strong> You (or your parent/guardian) can request a copy of your data, ask us to correct it, or delete it.</li>
            <li><strong>Marketing opt-out:</strong> Use the unsubscribe link in emails or contact us.</li>
            <li><strong>Cookies:</strong> You can block cookies in your browser; some features may not work properly without them.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">12) Cookies and similar technologies</h2>
          <p>
            We use cookies/local storage to keep you signed in, remember preferences, and help the app run smoothly. You can manage cookies in your browser settings.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">13) Third-party links and content</h2>
          <p>
            Our apps may link to third-party sites (e.g., hosted videos or help pages). Their practices are their own; we encourage you to review their privacy policies.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">14) Payments handled by Stripe</h2>
          <p>
            Payments are securely processed by Stripe on behalf of SEED Tennis Limited. We do not store your full card details. For information on how Stripe processes data, see Stripe’s own privacy notice.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">15) Changes to this policy</h2>
          <p>
            We may update this policy from time to time. We’ll post the new effective date above and, if changes are significant, we’ll notify you in-app or by email.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">16) Contact us</h2>
          <p>
            Questions or privacy requests: admin@seedtennis.co.nz  +64223113216
          </p>
        </section>

        <div className="mt-8 pt-8 border-t border-gray-200 space-y-2">
          <p>We collect only what’s needed: your profile and your training/assessment results.</p>
          <p>We don’t sell your data.</p>
          <p>Stripe handles payments; we never store your card number.</p>
          <p>You (or your parent/guardian) can ask to see, fix, or delete your info: admin@seedtennis.co.nz</p>
        </div>
      </div>
    </div>;
};
export default PrivacyPage;