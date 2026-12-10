import React from 'react';
const AboutPage = () => {
  return <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl md:text-4xl font-bold text-ah-blue mb-6">About Us</h1>
      <div className="prose max-w-none text-ah-slate space-y-6">
        <p>Athletic Heroes is a strength and conditioning program developed & designed by Hernan Garcia (Strength & Conditioning Coach) and Hugo Santos (Tennis Coach & Director of SEED Tennis). Our coaching team brings 17+ years of experience working with kids, teens, and high-performance athletes. The programme is operated by SEED Tennis Limited in New Zealand. We help athletes aged 5–14 build a strong athletic foundation, developing strength, speed, skill, stamina, and suppleness, through safe, fun, and well-structured training.</p>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">What is Athletic Heroes?</h2>
          <p>
            Athletic Heroes develops the “Ability 5s”:
          </p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li>Strength</li>
            <li>Speed</li>
            <li>Suppleness</li>
            <li>Skill</li>
            <li>Stamina</li>
          </ul>
          <p className="mt-4">
            Training runs in 8-week phases:
          </p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li>Phase 1 – Harnessing Power</li>
            <li>Phase 2 – Controlling Power</li>
            <li>Phase 3 – Unleashing Power</li>
          </ul>
          <p className="mt-4">
            Kids log their best set in the Training tab and choose a Performance Score (1–4) based on the coaching cues. After each 8-week block, they complete an Assessment to update their medal level (Bronze, Silver, Gold, Platinum). Day-to-day “Super-Ability Levels” reflect recent training scores, while medal levels come from assessments.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">How the app works</h2>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li><strong>Start Here</strong> – quick how-to and weekly focus.</li>
            <li><strong>Training</strong> – do ~3 sets, log your best set, pick the score using the cues.</li>
            <li><strong>Levels</strong> – see medal targets and what’s next.</li>
            <li><strong>Assess</strong> – test yourself after each phase to update medals.</li>
            <li><strong>Profile</strong> – see phase, achievements, and progress.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">Our coaching approach</h2>
          <p>
            Short, kid-friendly coaching cues lead good movement first. We keep screens simple, celebrate effort, and encourage consistency.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">Our Goal</h2>
          <p>
            To empower young athletes to unlock their full potential, gain confidence, and become true “Athletic Heroes” — athletes who understand the value of discipline, progress, and belief in themselves.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">Safety</h2>
          <p>
            Athletic Heroes is educational content, not medical advice. Please consult a health professional before starting new activity and stop if you feel unwell.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-ah-slate">Who runs this?</h2>
          <p>
            SEED Tennis Limited in association with Coach Hernan Garcia (Strength and Conditioning NZ qualified coach)<br />
            Email: <a href="mailto:admin@seedtennis.co.nz" className="text-ah-magenta font-semibold hover:underline">admin@seedtennis.co.nz</a>
          </p>
        </section>
      </div>
    </div>;
};
export default AboutPage;