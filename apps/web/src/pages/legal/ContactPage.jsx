import React from 'react';

const ContactPage = () => {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold text-ah-blue mb-6">Contact Us</h1>
      <div className="prose max-w-none text-ah-slate">
        <p>
          Have questions or need support? We're here to help!
        </p>
        <p>
          For any inquiries, please email us at: <a href="mailto:admin@seedtennis.co.nz" className="text-ah-magenta font-semibold hover:underline">admin@seedtennis.co.nz</a>
        </p>
        <p>
          You can also reach us by phone: <span className="text-ah-magenta font-semibold">+64 22 311 3216</span>
        </p>
        <p>
          We aim to respond to all inquiries within 24-48 hours.
        </p>
      </div>
    </div>
  );
};

export default ContactPage;