import React from 'react';
import { Award, Star, Gem } from 'lucide-react';
import WeeksCompletedTracker from '@/components/dashboard/WeeksCompletedTracker';
import CollapsibleSection from './CollapsibleSection';

const getLevelColor = (levelName) => {
    switch (levelName) {
        case 'Bronze': return 'text-orange-600';
        case 'Silver': return 'text-slate-500';
        case 'Gold': return 'text-yellow-500';
        case 'Platinum': return 'text-cyan-500';
        case 'Diamond': return 'text-blue-600';
        default: return 'text-muted-foreground';
    }
};

const phaseTitles = {
    1: 'Phase 1 – Harnessing Power',
    2: 'Phase 2 – Controlling Power',
    3: 'Phase 3 – Unleashing Power',
};

const ProgressSection = ({ profile, latestMedalTier }) => {
    
    // Determine which icon to show for the medal tier
    const MedalIcon = latestMedalTier === 'Diamond' ? Gem : Star;

    return (
        <CollapsibleSection title="Current Progress" defaultOpen={true} icon={Award}>
            <div className="space-y-6">
                <div>
                    <p className="font-semibold text-sm mb-3 text-foreground/90">{phaseTitles[profile?.current_phase || 1]}</p>
                    <WeeksCompletedTracker />
                </div>
                
                <div className="pt-2 border-t border-border/50">
                     <div className="flex items-center justify-between">
                        <div className="flex items-center">
                            <div className={`p-1.5 rounded-full mr-2.5 bg-secondary/10 ${getLevelColor(latestMedalTier)}`}>
                                <MedalIcon className="h-5 w-5" />
                            </div>
                            <div>
                                <span className="font-semibold text-sm block">Medal Tier</span>
                                <span className="text-[10px] text-muted-foreground">Based on weekly goal completion</span>
                            </div>
                        </div>
                        <span className={`font-bold text-lg ${getLevelColor(latestMedalTier)}`}>
                            {latestMedalTier}
                        </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                        Your Medal Tier reflects your training consistency. It's calculated based on how many weekly goals (training days, extra drills, personal bests) you successfully complete.
                    </p>
                </div>
            </div>
        </CollapsibleSection>
    );
};

export default ProgressSection;