import React from 'react';
import ExerciseCardWithImage from '@/components/ExerciseCardWithImage';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Info, Image as ImageIcon, ChevronRight, LayoutGrid } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

const ExerciseGalleryMockup = () => {
  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-12 space-y-12 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <div className="space-y-1">
                <div className="flex items-center gap-2 text-indigo-600 mb-2">
                    <LayoutGrid className="h-5 w-5" />
                    <span className="text-xs font-bold uppercase tracking-wider">Design System</span>
                </div>
                <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
                    Interactive Exercise Cards
                </h1>
                <p className="text-slate-500 max-w-2xl">
                    Demonstrating the new card layout with collapsible sections and responsive imagery.
                </p>
            </div>
            <Button asChild className="bg-slate-900 hover:bg-slate-800 text-white shadow-lg shadow-slate-900/20">
                <Link to="/training-guide">Return to Guide</Link>
            </Button>
        </div>

        {/* Gallery Section */}
        <div className="space-y-8">
            <div className="flex items-center gap-3 pb-2 border-b border-slate-200">
                <h2 className="text-2xl font-bold text-slate-800">Phase 1 Exercises</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold">Week 1-4</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                {/* Highlighted Requested Card */}
                <ExerciseCardWithImage 
                    exerciseName="Single Leg Balance Hold"
                    category="Strength"
                    imageUrl="https://images.unsplash.com/photo-1566241440091-ec10de8db2e1?q=80&w=800&auto=format&fit=crop"
                    performanceCues={[
                        "Keep hips level", 
                        "Engage core", 
                        "Focus on a fixed point", 
                        "Maintain upright posture"
                    ]}
                    recommendedTarget="Hold for 30-45 seconds per leg"
                />

                {/* Supporting Card 1 */}
                <ExerciseCardWithImage 
                    exerciseName="Wall Sit"
                    category="Strength"
                    imageUrl="https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=800&auto=format&fit=crop" 
                    performanceCues={[
                        "Back flat against the wall",
                        "Knees bent at 90 degrees",
                        "Feet shoulder-width apart",
                        "Hands off your knees"
                    ]}
                    recommendedTarget="Hold for 45-60 seconds"
                />

                {/* Supporting Card 2 */}
                <ExerciseCardWithImage 
                    exerciseName="Acceleration Lunges"
                    category="Speed"
                    imageUrl="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=800&auto=format&fit=crop"
                    performanceCues={[
                        "Explosive drive off front leg",
                        "Keep chest up",
                        "Drive knee forward",
                        "Land softly"
                    ]}
                    recommendedTarget="3 sets of 8 reps per leg"
                />
            </div>
        </div>

        {/* Documentation Section */}
        <Card className="bg-slate-900 text-slate-50 border-slate-800 mt-16 shadow-2xl overflow-hidden">
            <CardHeader className="border-b border-slate-800 pb-6 bg-slate-950/50">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-indigo-500/20 rounded-xl ring-1 ring-indigo-500/50 shadow-inner shadow-indigo-500/10">
                        <ImageIcon className="h-6 w-6 text-indigo-400" />
                    </div>
                    <div>
                        <CardTitle className="text-xl text-white">Integration Guide</CardTitle>
                        <CardDescription className="text-slate-400">Steps to implement exercise images</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-8 pt-8">
                <div className="grid md:grid-cols-2 gap-10">
                    <div className="space-y-6">
                        <h3 className="text-lg font-medium text-indigo-300 flex items-center gap-2">
                            <ChevronRight className="h-4 w-4" /> Implementation Steps
                        </h3>
                        <ol className="relative border-l border-slate-800 ml-3 space-y-8">
                            <li className="ml-8 relative">
                                <span className="absolute -left-[41px] flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 ring-4 ring-slate-900 text-sm font-bold text-white shadow-lg shadow-indigo-900/50">1</span>
                                <h4 className="font-semibold text-white mb-1">Upload Assets</h4>
                                <p className="text-sm text-slate-400 leading-relaxed">Navigate to Supabase Storage and upload exercise demonstration images to the <code className="bg-slate-800 px-1.5 py-0.5 rounded text-indigo-300 text-xs">exercise-images</code> bucket.</p>
                            </li>
                            <li className="ml-8 relative">
                                <span className="absolute -left-[41px] flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 ring-4 ring-slate-900 text-sm font-bold text-indigo-400 border border-indigo-500/30">2</span>
                                <h4 className="font-semibold text-white mb-1">Update Database</h4>
                                <p className="text-sm text-slate-400 leading-relaxed">Add the public URL for each image to the corresponding exercise record in the <code className="bg-slate-800 px-1.5 py-0.5 rounded text-indigo-300 text-xs">exercises</code> table.</p>
                            </li>
                             <li className="ml-8 relative">
                                <span className="absolute -left-[41px] flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 ring-4 ring-slate-900 text-sm font-bold text-indigo-400 border border-indigo-500/30">3</span>
                                <h4 className="font-semibold text-white mb-1">Automatic Render</h4>
                                <p className="text-sm text-slate-400 leading-relaxed">The <code>TrainingGuide</code> component will automatically detect the image URL and switch to this rich card layout.</p>
                            </li>
                        </ol>
                    </div>

                    <div className="space-y-6">
                        <h3 className="text-lg font-medium text-indigo-300 flex items-center gap-2">
                            <ChevronRight className="h-4 w-4" /> Component Usage
                        </h3>
                        <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 font-mono text-xs leading-relaxed text-slate-300 shadow-inner relative group">
                            <div className="absolute top-3 right-3 flex gap-1.5">
                                <div className="h-2.5 w-2.5 rounded-full bg-red-500/20 border border-red-500/50" />
                                <div className="h-2.5 w-2.5 rounded-full bg-yellow-500/20 border border-yellow-500/50" />
                                <div className="h-2.5 w-2.5 rounded-full bg-green-500/20 border border-green-500/50" />
                            </div>
<pre className="pt-2"><span className="text-purple-400">import</span> ExerciseCardWithImage <span className="text-purple-400">from</span> <span className="text-green-300">'@/components/ExerciseCardWithImage'</span>;

<span className="text-slate-500">// ... inside your render loop</span>
<span className="text-blue-300">&lt;ExerciseCardWithImage</span> 
  <span className="text-sky-300">exerciseName</span>=<span className="text-orange-300">"Single Leg Balance Hold"</span>
  <span className="text-sky-300">imageUrl</span>=<span className="text-orange-300">"https://supa.../image.jpg"</span>
  <span className="text-sky-300">performanceCues</span>=<span className="text-yellow-300">&#123;[
    "Keep hips level",
    "Engage core"
  ]&#125;</span>
  <span className="text-sky-300">recommendedTarget</span>=<span className="text-orange-300">"30s per leg"</span>
  <span className="text-sky-300">category</span>=<span className="text-orange-300">"Strength"</span>
<span className="text-blue-300">/&gt;</span></pre>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ExerciseGalleryMockup;