import React from 'react';
import { Zap, Dumbbell, Award } from 'lucide-react';

const LOGO_URL =
  'https://yfcxxmclpyvakgrfposx.supabase.co/storage/v1/object/public/certificate-templates/athletic-heroes-logo.png';

const HIGHLIGHTS = [
  {
    icon: Zap,
    title: 'Build Your 5 Superpowers',
    desc: 'Strength, Speed, Suppleness, Skill & Stamina',
  },
  {
    icon: Dumbbell,
    title: 'Log Workouts & Beat Personal Bests',
    desc: 'Structured 8-week blocks built for ages 6–14',
  },
  {
    icon: Award,
    title: 'Unlock Medals & Official Certificates',
    desc: 'Level up from Bronze to Platinum every phase',
  },
];

const AuthShell = ({ title, subtitle, children, footer }) => {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Brand Panel — Pro Youth Sports Court Theme */}
      <div className="relative overflow-hidden bg-slate-900 text-white lg:w-[48%] xl:w-[50%] flex flex-col justify-between px-6 py-8 sm:px-10 lg:px-14 lg:py-12">
        {/* Top brand bar: Magenta + Hero Yellow */}
        <div className="absolute top-0 left-0 right-0 h-1.5 flex">
          <div className="flex-1 bg-[#EC008C]" />
          <div className="w-1/3 bg-[#FFDE00]" />
          <div className="w-1/6 bg-[#A4C639]" />
        </div>

        {/* Subtle geometric court lines (clean SVG, zero clip-art) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 800"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]"
        >
          <rect x="48" y="48" width="504" height="704" fill="none" stroke="#FFFFFF" strokeWidth="3" />
          <line x1="112" y1="48" x2="112" y2="752" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="488" y1="48" x2="488" y2="752" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="48" y1="400" x2="552" y2="400" stroke="#FFDE00" strokeWidth="3" />
          <line x1="112" y1="220" x2="488" y2="220" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="112" y1="580" x2="488" y2="580" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="300" y1="220" x2="300" y2="580" stroke="#FFFFFF" strokeWidth="2" />
        </svg>

        <div className="relative z-10 max-w-lg mx-auto lg:mx-0 w-full">
          {/* Logo + Sport Pills */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6 lg:mb-10">
            <div className="inline-flex items-center gap-3 bg-white rounded-2xl px-3.5 py-2 shadow-sm">
              <img
                src={LOGO_URL}
                alt="Athletic Heroes"
                className="h-10 sm:h-12 w-auto object-contain"
              />
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
              <span className="rounded-full bg-[#FFDE00]/15 text-[#FFDE00] border border-[#FFDE00]/30 px-2.5 py-1">
                Tennis
              </span>
              <span className="rounded-full bg-[#EC008C]/20 text-pink-200 border border-[#EC008C]/40 px-2.5 py-1">
                Padel
              </span>
              <span className="rounded-full bg-[#A4C639]/20 text-lime-200 border border-[#A4C639]/40 px-2.5 py-1">
                Pickleball
              </span>
            </div>
          </div>

          {/* Headline */}
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight text-white">
            Unleash Your{' '}
            <span className="text-[#FFDE00]">Athletic Superpowers</span>
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed max-w-md">
            Fit to play — not play to get fit. Strength, speed, and agility training built for junior racquet-sport athletes.
          </p>

          {/* 3 Athlete Milestones (hidden on very small screens so login stays immediately visible) */}
          <div className="hidden lg:grid gap-3.5 mt-9">
            {HIGHLIGHTS.map(({ icon: Icon, title: itemTitle, desc }) => (
              <div
                key={itemTitle}
                className="flex items-start gap-3.5 rounded-xl bg-white/[0.06] border border-white/10 p-3.5"
              >
                <div className="shrink-0 h-9 w-9 rounded-lg bg-[#EC008C] flex items-center justify-center text-white shadow-sm">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold text-sm text-white">{itemTitle}</div>
                  <div className="text-xs text-slate-300 mt-0.5">{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 hidden lg:flex items-center justify-between text-xs text-slate-400 pt-8 border-t border-white/10 mt-8">
          <span>A product of SEED Tennis Limited (New Zealand)</span>
          <a
            href="https://home.athleticheroes.app/"
            className="text-slate-300 hover:text-[#FFDE00] underline-offset-4 hover:underline transition-colors"
          >
            Learn more &rarr;
          </a>
        </div>
      </div>

      {/* Right Form Panel — Clean, Crisp White Card */}
      <div className="flex-1 flex items-center justify-center px-4 py-8 sm:px-8 lg:px-12">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="h-1 flex">
            <div className="flex-1 bg-[#EC008C]" />
            <div className="w-1/4 bg-[#FFDE00]" />
          </div>
          <div className="p-6 sm:p-8 space-y-6">
            <div className="text-center">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {title}
              </h2>
              {subtitle && (
                <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
              )}
            </div>

            {children}

            {footer && <div className="pt-2 border-t border-slate-100">{footer}</div>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthShell;
