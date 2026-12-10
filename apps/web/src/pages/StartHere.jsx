import React from 'react';
import { motion } from 'framer-motion';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Info, Target, Zap, ShieldCheck, Trophy, BookOpenCheck, Dumbbell, Star, ChevronRight, HeartPulse, Sparkles, Activity } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

const StartHere = () => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }} 
      animate={{ opacity: 1, y: 0 }} 
      transition={{ duration: 0.5 }} 
      className="space-y-10 p-4 md:p-6 max-w-5xl mx-auto pb-12"
    >
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white shadow-xl">
        <div className="absolute top-0 right-0 -mt-20 -mr-20 h-64 w-64 rounded-full bg-ah-magenta opacity-20 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 -mb-20 -ml-20 h-64 w-64 rounded-full bg-ah-blue opacity-20 blur-3xl"></div>
        
        <div className="relative z-10 px-6 py-12 md:py-16 lg:px-12 text-center md:text-left flex flex-col md:flex-row items-center gap-8">
          <div className="flex-1 space-y-6">
            <h1 className="text-3xl md:text-5xl font-extrabold leading-tight tracking-tight mb-4">
              Youth Athletic Development <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-ah-yellow to-ah-lime">
                & Tennis Training Program
              </span>
            </h1>
            
            <p className="text-lg md:text-xl text-slate-300 leading-relaxed max-w-2xl">
              Athletic Heroes is the premier professional youth athletic training platform designed specifically for young tennis players. 
              We build the complete athlete by developing strength, speed, agility, and resilience tailored for court performance.
            </p>
          </div>

          <div className="hidden md:flex flex-1 justify-center items-center">
            {/* Abstract visual representation of agility/speed */}
            <div className="grid grid-cols-2 gap-4 opacity-90">
                <div className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/10 flex flex-col items-center gap-2">
                   <Zap className="h-8 w-8 text-ah-yellow" />
                   <span className="font-bold text-sm">Speed</span>
                </div>
                <div className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/10 flex flex-col items-center gap-2 mt-8">
                   <Dumbbell className="h-8 w-8 text-ah-blue" />
                   <span className="font-bold text-sm">Strength</span>
                </div>
                <div className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/10 flex flex-col items-center gap-2 -mt-8">
                   <Activity className="h-8 w-8 text-ah-red" />
                   <span className="font-bold text-sm">Stamina</span>
                </div>
                <div className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/10 flex flex-col items-center gap-2">
                   <Sparkles className="h-8 w-8 text-ah-lime" />
                   <span className="font-bold text-sm">Agility</span>
                </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Accordions */}
      <section>
        <h2 className="text-2xl font-bold text-ah-slate mb-6 px-2">Program Overview</h2>
        <Accordion type="single" collapsible defaultValue="item-methodology" className="w-full space-y-4">
          <AccordionItem value="item-methodology" className="border rounded-lg bg-card overflow-hidden shadow-sm">
            <AccordionTrigger className="text-xl font-semibold p-6 hover:bg-slate-50 transition-colors">
              <div className="flex items-center">
                <Zap className="mr-3 h-6 w-6 text-orange-500" />
                Athletic Heroes Training Methodology
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-6 pb-6 bg-white">
              <div className="space-y-6 text-muted-foreground">
                  <p className="text-base leading-relaxed text-slate-600">
                      Our Athletic Heroes program is built on a structured approach to developing core athletic abilities essential for tennis success. Each phase builds on the last, ensuring steady, sustainable improvements in strength, speed, skill, stamina, and suppleness. We guide you through three distinct phases:
                  </p>
                  
                  <div className="grid md:grid-cols-3 gap-5 my-6">
                    <div className="relative p-5 rounded-xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden group">
                       <div className="absolute top-0 left-0 w-1.5 h-full bg-red-500 transition-transform origin-bottom scale-y-100 group-hover:scale-y-110"></div>
                       <h4 className="font-bold text-slate-900 flex items-center mb-3 text-lg">
                         <span className="bg-red-500 text-white text-xs font-bold px-2.5 py-1 rounded shadow-sm mr-3">Phase 1</span>
                         Harness Power
                       </h4>
                       <p className="text-sm text-slate-600 leading-relaxed">Building the foundation of force production and basic movement patterns.</p>
                    </div>
                    
                    <div className="relative p-5 rounded-xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden group">
                       <div className="absolute top-0 left-0 w-1.5 h-full bg-orange-500 transition-transform origin-bottom scale-y-100 group-hover:scale-y-110"></div>
                       <h4 className="font-bold text-slate-900 flex items-center mb-3 text-lg">
                         <span className="bg-orange-500 text-white text-xs font-bold px-2.5 py-1 rounded shadow-sm mr-3">Phase 2</span>
                         Control Power
                       </h4>
                       <p className="text-sm text-slate-600 leading-relaxed">Learning to stabilize and control force during dynamic movements.</p>
                    </div>
                    
                    <div className="relative p-5 rounded-xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden group">
                       <div className="absolute top-0 left-0 w-1.5 h-full bg-lime-600 transition-transform origin-bottom scale-y-100 group-hover:scale-y-110"></div>
                       <h4 className="font-bold text-slate-900 flex items-center mb-3 text-lg">
                         <span className="bg-lime-600 text-white text-xs font-bold px-2.5 py-1 rounded shadow-sm mr-3">Phase 3</span>
                         Unleash Power
                       </h4>
                       <p className="text-sm text-slate-600 leading-relaxed">Applying maximum output and reactive agility tailored for match play.</p>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-5 rounded-xl border border-slate-100 space-y-4">
                    <p className="font-medium text-slate-800">Each phase is 8 weeks long, split up into two separate blocks:</p>
                    <ul className="list-disc pl-5 space-y-2 text-slate-600">
                      <li>First 4 weeks focused more Linear Movements</li>
                      <li>Second 4 weeks focused more on lateral movements</li>
                    </ul>
                    <p className="text-slate-600 mt-2">Each phase has Extra Work exercises to complement the training block.</p>
                  </div>
                  
                  <div className="pt-2">
                    <h3 className="text-lg font-bold text-slate-900 mb-3">Assessing performance:</h3>
                    <ul className="list-disc pl-5 space-y-2 text-slate-600">
                      <li>Super ability levels based on exercise performance targets and scores logged throughout each week in the training log.</li>
                      <li>Super power level to be retested at the end of each phase in the assess section.</li>
                      <li>Levels are split into Bronze/Silver/Gold/Platinum levels to track your progress.</li>
                    </ul>
                  </div>
              </div>
            </AccordionContent>
          </AccordionItem>
          
          <AccordionItem value="item-6" className="border rounded-lg bg-card overflow-hidden shadow-sm">
              <AccordionTrigger className="text-xl font-semibold p-6 hover:bg-slate-50 transition-colors">
              <div className="flex items-center">
                  <BookOpenCheck className="mr-3 h-6 w-6 text-teal-500" />
                  How to Use the App
              </div>
              </AccordionTrigger>
              <AccordionContent className="px-6 pb-6 bg-white">
              <div className="space-y-4 text-muted-foreground">
                  <div className="space-y-4">
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                      <p className="font-semibold text-slate-900 mb-1 flex items-center gap-2"><span className="text-lg">📝</span> Training Log</p>
                      <p className="text-sm text-slate-600">Complete your training each week. Tap each exercise to log your effort, view coaching tips, and watch a demo video.</p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                      <p className="font-semibold text-slate-900 mb-1 flex items-center gap-2"><span className="text-lg">🧠</span> Performance Cues</p>
                      <p className="text-sm text-slate-600">Check your form with the tips under each exercise before scoring yourself from 1 to 4.</p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                      <p className="font-semibold text-slate-900 mb-1 flex items-center gap-2"><span className="text-lg">🎯</span> Recommended Targets</p>
                      <p className="text-sm text-slate-600">Aim for the recommended target for your level. Feel free to push higher if it feels right!</p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                      <p className="font-semibold text-slate-900 mb-1 flex items-center gap-2"><span className="text-lg">🧪</span> Assessment Tab</p>
                      <p className="text-sm text-slate-600">At the end of each phase, complete your Superpower tests to earn a medal and downloadable certificate.</p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                      <p className="font-semibold text-slate-900 mb-1 flex items-center gap-2"><span className="text-lg">🏅</span> Superpower Level</p>
                      <p className="text-sm text-slate-600">Based on your results, you’ll earn Bronze, Silver, Gold, or Platinum Superpower Level!</p>
                    </div>
                  </div>
                </div>
              </AccordionContent>
          </AccordionItem>
        </Accordion>
      </section>

      {/* Action Buttons at the bottom */}
      <section className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8 md:pt-12">
        <Button asChild size="lg" className="w-full sm:w-auto bg-ah-magenta hover:bg-ah-magenta/90 text-white font-bold shadow-lg shadow-ah-magenta/20 transition-all hover:scale-105 h-12 md:h-14 px-10 text-lg">
          <Link to="/training-log">Start Training</Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="w-full sm:w-auto border-slate-300 text-slate-700 hover:bg-slate-50 transition-all hover:scale-105 h-12 md:h-14 px-10 text-lg">
          <Link to="/assessments">Take Assessment</Link>
        </Button>
      </section>
    </motion.div>
  );
};
export default StartHere;