import React from 'react';
const RefundPage = () => {
  return <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl md:text-4xl font-bold text-ah-blue mb-2">Refund Policy Athletic Heroes (a product of SEED Tennis)</h1>
      <p className="text-muted-foreground italic mb-8">Last updated: 20 August 2025</p>

      <div className="prose max-w-none text-ah-slate space-y-6">
        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">1) Overview</h2>
          <p>
            Athletic Heroes is a monthly, auto-renewing subscription delivered by SEED Tennis Limited and billed via Stripe. Because access to the app and content is granted immediately, we generally do not offer refunds.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">2) Cancellations (no refunds for partial months)</h2>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li>You can cancel anytime; your cancellation takes effect at the end of the current paid month.</li>
            <li>We do not refund unused time in a billing period and do not prorate partial months.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">3) When a refund may be granted</h2>
          <p>
            While refunds are not standard, we will consider a refund where:
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li>Duplicate payment was charged in error.</li>
            <li>Fraudulent/unauthorised charge is confirmed by Stripe.</li>
            <li>Technical issue on our side prevented service access for the majority of the billing period and we cannot promptly restore access.</li>
            <li>Required by law (e.g., mandatory consumer protections).</li>
          </ul>
          <p>
            Requests must be submitted within 30 days of the charge with relevant details (email used, date, amount, last 4 digits if applicable).
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">4) How to cancel or request a review</h2>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li><strong>Cancel subscription:</strong> Use the in-app account/billing section or contact us. Cancellation applies to the next renewal date.</li>
            <li><strong>Request a refund review (cases in Section 3):</strong> Email <a href="mailto:admin@seedtennis.co.nz" className="text-ah-magenta font-semibold hover:underline">admin@seedtennis.co.nz</a> with your name, account email, charge date/amount, and reason.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">5) Billing, trials & promotions</h2>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li>If we offer a free trial, you won’t be charged until the trial ends; cancel before the trial ends to avoid billing.</li>
            <li>Promotions/discounts apply only as stated and are not refundable or transferable.</li>
            <li>If a payment fails, we may retry the charge; access may be paused until payment succeeds.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">6) Method of refund</h2>
          <p>
            Approved refunds are issued via Stripe back to the original payment method. Processing times depend on your bank/card issuer.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">7) Changes to this policy</h2>
          <p>
            We may update this policy from time to time. We’ll post the effective date above and, for material changes, notify you in-app or by email.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">8) Contact</h2>
          <p>
            Questions about cancellations or this policy: <a href="mailto:admin@seedtennis.co.nz" className="text-ah-magenta font-semibold hover:underline">admin@seedtennis.co.nz</a>
          </p>
        </section>
      </div>
    </div>;
};
export default RefundPage;