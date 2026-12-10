import React from 'react';
import { Calendar } from 'lucide-react';
import CollapsibleSection from './CollapsibleSection';

const WeeklyActivitySection = ({ weeklyActivity }) => {
    const formatLogDate = (dateString) => new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(dateString));

    return (
        <CollapsibleSection title="This Week's Activity" icon={Calendar}>
            <ul className="space-y-3">
            {weeklyActivity.length > 0 ? weeklyActivity.map(log => (
                <li key={log.id} className="flex items-center justify-between text-sm p-2 bg-background/50 rounded-md">
                    <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
                        <div>
                            <p className="font-medium">{log.exercise_name}</p>
                            <p className="text-xs text-muted-foreground">{log.result}</p>
                        </div>
                    </div>
                    <span className="text-xs text-muted-foreground">{formatLogDate(log.completed_at)}</span>
                </li>
            )) : <p className="text-center text-sm text-muted-foreground py-4">No activities logged this week. Let's get training!</p>}
            </ul>
        </CollapsibleSection>
    );
};

export default WeeklyActivitySection;