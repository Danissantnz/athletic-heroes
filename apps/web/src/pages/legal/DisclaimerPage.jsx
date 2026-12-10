import React from 'react';

const DisclaimerPage = () => {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold text-ah-blue mb-6">Disclaimer</h1>
      <div className="prose max-w-none text-ah-slate">
        <p>
          At Athletic Heroes, we are committed to providing high-quality training and guidance to help young athletes develop their physical skills safely and effectively. However, it’s important to recognize that physical training, like all athletic activities, carries some risk of injury.
        </p>
        <h3 className="text-lg font-semibold text-foreground mt-4 mb-2">Please Note:</h3>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <span className="font-semibold">Personal Responsibility:</span> All participants and their guardians are responsible for ensuring that exercises are performed safely, following the instructions provided.
          </li>
          <li>
            <span className="font-semibold">Medical Clearance:</span> We recommend that participants consult a healthcare professional before beginning any new exercise program, especially if there are existing medical conditions or previous injuries.
          </li>
          <li>
            <span className="font-semibold">Supervision:</span> For younger participants, we encourage parental supervision during exercises to help ensure proper form and reduce the risk of injury.
          </li>
        </ul>
        <h3 className="text-lg font-semibold text-foreground mt-4 mb-2">Limitation of Liability:</h3>
        <p>
          While we provide thorough guidance and support, SEED Tennis (Athletic Heroes) and its coaches are not liable for any injuries or accidents that may occur during participation in this program. By engaging in this program, participants and their guardians agree to assume full responsibility for any injuries or incidents that may arise.
        </p>
        <blockquote className="border-l-4 border-ah-magenta pl-4 italic text-foreground mt-4">
          We’re here to help you progress and stay safe, and we encourage you to take all necessary precautions as you work through each step of the program.
        </blockquote>
      </div>
    </div>
  );
};

export default DisclaimerPage;