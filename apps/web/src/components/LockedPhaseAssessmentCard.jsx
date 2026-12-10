import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Lock, CalendarClock } from 'lucide-react';
import { format } from 'date-fns';
import { motion } from 'framer-motion';

const LockedPhaseAssessmentCard = ({ phaseName, countdown, unlockedAt }) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className="w-full max-w-2xl mx-auto my-8"
    >
      <Card className="shadow-lg border-2 border-slate-200/50 dark:border-slate-800/50 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900/50 dark:to-slate-800/50 grayscale-[0.5] opacity-90">
        <CardHeader className="text-center space-y-4 pb-2">
          <div className="mx-auto w-16 h-16 bg-slate-200 dark:bg-slate-800 rounded-full flex items-center justify-center mb-2 shadow-inner">
            <Lock className="h-8 w-8 text-slate-400" />
          </div>
          <CardTitle className="text-2xl font-bold text-slate-700 dark:text-slate-300">
            {phaseName} Assessment Locked
          </CardTitle>
          <CardDescription className="text-base">
            This assessment is currently locked until you complete the required training time.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 text-center pt-4">
          <div className="inline-flex items-center justify-center gap-2 bg-white dark:bg-slate-800 px-6 py-3 rounded-full text-sm font-semibold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shadow-sm">
            <CalendarClock className="h-5 w-5 text-amber-500" />
            Unlocks in {countdown || '...'}
          </div>
          {unlockedAt && (
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Available on {format(new Date(unlockedAt), 'MMMM d, yyyy')}
            </p>
          )}
          <p className="text-xs text-muted-foreground mt-4 max-w-md mx-auto">
            Keep logging your training consistently. Assessments unlock automatically to ensure proper development before testing your limits.
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default LockedPhaseAssessmentCard;