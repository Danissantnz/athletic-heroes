import React, { useState, useEffect } from 'react';
import { Award, Download, Loader2, Lock } from 'lucide-react';
import CollapsibleSection from '@/components/profile/CollapsibleSection';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/AuthContext';
import { generatePhaseCertificate } from '@/lib/generateCertificateWithOverlay';
import { calculateSuperpowerLevel } from '@/lib/calculateSuperpowerLevel';
import { format } from 'date-fns';

const phaseTitles = {
    1: 'Phase 1 – Harnessing Power',
    2: 'Phase 2 – Controlling Power',
    3: 'Phase 3 – Unleashing Power',
};

const getBadgeStyle = (level) => {
    switch (level) {
        case 'Gold': return 'bg-yellow-500 hover:bg-yellow-600 text-white';
        case 'Silver': return 'bg-gray-400 hover:bg-gray-500 text-white';
        case 'Bronze': return 'bg-amber-700 hover:bg-amber-800 text-white';
        case 'Diamond': return 'bg-cyan-400 hover:bg-cyan-500 text-white';
        case 'Platinum': return 'bg-slate-300 hover:bg-slate-400 text-black';
        default: return 'bg-primary text-primary-foreground';
    }
};

const CertificatesSection = ({ profile }) => {
    const { toast } = useToast();
    const { user, assessmentRefreshKey } = useAuth();
    const [downloading, setDownloading] = useState({});
    const [unlockedPhases, setUnlockedPhases] = useState([]);
    const [phaseLevels, setPhaseLevels] = useState({});
    const [loadingLocks, setLoadingLocks] = useState(true);

    useEffect(() => {
        const checkUnlockedPhases = async () => {
            if (!user) return;
            setLoadingLocks(true);
            try {
                // Check completed assessments to unlock certificates
                const { data, error } = await supabase
                    .from('assessments')
                    .select('phase, score')
                    .eq('user_id', user.id);

                if (error) {
                    console.error('Error fetching unlocked phases:', error);
                } else if (data) {
                    const phases = [...new Set(data.map(item => item.phase))];
                    setUnlockedPhases(phases);

                    // Calculate levels for each phase
                    const levels = {};
                    phases.forEach(p => {
                        const phaseAssessments = data.filter(item => item.phase === p);
                        levels[p] = calculateSuperpowerLevel(phaseAssessments);
                    });
                    setPhaseLevels(levels);
                }

            } catch (err) {
                console.error('Unexpected error checking phases:', err);
            } finally {
                setLoadingLocks(false);
            }
        };

        checkUnlockedPhases();
    }, [user, assessmentRefreshKey]);

    const handleDownloadCertificate = async (phase) => {
        if (!user) return;
        
        setDownloading(prev => ({ ...prev, [phase]: true }));

        try {
            // Fetch the user's latest profile directly from Supabase
            const { data: profileData, error: profileError } = await supabase
                .from('profiles')
                .select('full_name, superpower_level')
                .eq('id', user.id)
                .single();

            if (profileError) {
                throw new Error(profileError.message || 'Failed to fetch user profile data');
            }

            const playerName = profileData?.full_name || 'Athletic Hero';
            // Use calculated phase level or fallback to profile superpower_level
            const superpowerLevel = phaseLevels[phase] || profileData?.superpower_level || '';
            
            // Format current date as MM/DD/YYYY
            const currentDate = format(new Date(), 'MM/dd/yyyy');
            
            // Format safe strings for filename
            const safeName = playerName.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
            const safeDate = format(new Date(), 'yyyy-MM-dd');
            const filename = `certificate-phase-${phase}-${safeName}-${safeDate}.jpg`;

            // Fetch club coach info if student belongs to a club (for co-branded certificate)
            let coachInfo = null;
            try {
                const { data: coachRows } = await supabase.rpc('get_my_coach_info');
                if (coachRows && coachRows.length > 0 && coachRows[0]?.coach_name) {
                    coachInfo = {
                        coachName: coachRows[0].coach_name,
                        clubName: coachRows[0].club_name || '',
                    };
                }
            } catch {
                // non-blocking
            }

            // Generate and download directly from storage using canvas
            await generatePhaseCertificate(phase, playerName, superpowerLevel, currentDate, filename, coachInfo);

            // Show success toast
            toast({ 
                title: "Success!", 
                description: `Phase ${phase} Certificate generated and downloaded successfully!`,
                variant: "default"
            });

        } catch (error) {
            console.error("Certificate download failed:", error);
            toast({ 
                title: "Download Failed", 
                description: error.message || "Could not generate the certificate. Please try again.", 
                variant: "destructive" 
            });
        } finally {
            setDownloading(prev => ({ ...prev, [phase]: false }));
        }
    };

    return (
        <CollapsibleSection title="My Certificates" icon={Award}>
            <div className="space-y-4">
                {[1, 2, 3].map(phase => {
                    const isUnlocked = unlockedPhases.includes(phase);
                    const level = phaseLevels[phase];
                    
                    return (
                        <div key={phase} className="flex flex-col p-4 bg-background border border-border rounded-lg shadow-sm gap-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="flex items-start">
                                    {isUnlocked ? (
                                        <Award className="h-6 w-6 mr-3 text-ah-yellow flex-shrink-0 mt-0.5" />
                                    ) : (
                                        <Lock className="h-6 w-6 mr-3 text-muted-foreground flex-shrink-0 mt-0.5" />
                                    )}
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className={`font-semibold ${isUnlocked ? 'text-foreground' : 'text-muted-foreground'}`}>
                                                {phaseTitles[phase]}
                                            </span>
                                            {isUnlocked && level && (
                                                <Badge className={getBadgeStyle(level)}>
                                                    {level} Tier
                                                </Badge>
                                            )}
                                        </div>
                                        {isUnlocked && (
                                            <div className="text-sm text-muted-foreground">
                                                Certificate of Completion
                                            </div>
                                        )}
                                    </div>
                                </div>
                                
                                <div className="self-end sm:self-center shrink-0 flex gap-2">
                                    {isUnlocked ? (
                                        <div className="flex gap-2 w-full sm:w-auto">
                                            <Button 
                                                onClick={() => handleDownloadCertificate(phase)} 
                                                disabled={downloading[phase]}
                                                className="flex-1 sm:flex-none bg-ah-yellow hover:bg-ah-yellow/90 text-black font-semibold"
                                            >
                                                {downloading[phase] ? (
                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                ) : (
                                                    <Download className="mr-2 h-4 w-4" />
                                                )}
                                                Download Phase {phase} Certificate
                                            </Button>
                                        </div>
                                    ) : (
                                        <Button variant="secondary" disabled className="w-full sm:w-auto">
                                            {loadingLocks ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Locked'}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </CollapsibleSection>
    );
};

export default CertificatesSection;