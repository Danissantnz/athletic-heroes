import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Dumbbell, Zap, Target, HeartPulse, Sparkles, AlertCircle, RefreshCw, LogIn } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/customSupabaseClient';

const abilities = [
  { name: 'Strength', icon: Dumbbell, key: 'Strength', tooltip: 'Your average performance score for all Strength exercises.' },
  { name: 'Speed', icon: Zap, key: 'Speed', tooltip: 'Your average performance score for all Speed exercises.' },
  { name: 'Suppleness', icon: Sparkles, key: 'Suppleness', tooltip: 'Your average performance score for all Suppleness exercises.' },
  { name: 'Skill', icon: Target, key: 'Skill', tooltip: 'Your average performance score for all Skill exercises.' },
  { name: 'Stamina', icon: HeartPulse, key: 'Stamina', tooltip: 'Your average performance score for all Stamina exercises.' },
];

const categoryColors = {
  Strength: 'text-red-500',
  Speed: 'text-blue-500',
  Suppleness: 'text-green-500',
  Skill: 'text-purple-500',
  Stamina: 'text-orange-500'
};

const AbilityScores = () => {
  const { user } = useAuth();
  const [scores, setScores] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchScores = useCallback(async () => {
    if (!user) {
      setError("Please log in to view ability scores");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data, error: dbError } = await supabase
        .from('training_log_sets')
        .select('category, performance_score')
        .eq('user_id', user.id)
        .not('performance_score', 'is', null);

      if (dbError) {
        console.error("Database error fetching training logs:", dbError);
        throw dbError;
      }

      if (!data) {
        setScores({});
        return;
      }

      const grouped = {};
      data.forEach(log => {
        if (!log.category) return;
        
        // Normalize category to Title Case (e.g. "strength" -> "Strength")
        const cat = log.category.charAt(0).toUpperCase() + log.category.slice(1).toLowerCase();
        
        if (!grouped[cat]) {
          grouped[cat] = { sum: 0, count: 0 };
        }
        grouped[cat].sum += Number(log.performance_score);
        grouped[cat].count += 1;
      });

      const finalScores = {};
      for (const cat in grouped) {
        if (grouped[cat].count > 0) {
          finalScores[cat] = (grouped[cat].sum / grouped[cat].count).toFixed(1);
        }
      }

      setScores(finalScores);
    } catch (err) {
      console.error("Error calculating ability scores:", err);
      setError(err.message || "Failed to load ability scores");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchScores();
  }, [fetchScores]);

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
        {Array(5).fill(0).map((_, index) => (
          <Card key={index} className="flex flex-col items-center justify-center p-6 min-h-[170px] bg-muted/30 border-dashed animate-pulse">
            <div className="h-12 w-12 rounded-full bg-muted mb-3" />
            <div className="h-4 w-20 bg-muted rounded mb-4" />
            <div className="h-6 w-24 bg-muted rounded" />
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    const isAuthError = error === "Please log in to view ability scores";

    return (
      <Alert variant={isAuthError ? "default" : "destructive"} className={`mb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${isAuthError ? 'bg-primary/10 border-primary/20' : 'bg-destructive/10 border-destructive/20'}`}>
        <div className="flex items-start gap-2">
          <AlertCircle className={`h-5 w-5 mt-0.5 flex-shrink-0 ${isAuthError ? 'text-primary' : 'text-destructive'}`} />
          <div>
            <AlertTitle className={`font-semibold ${isAuthError ? 'text-primary' : 'text-destructive'}`}>
              {isAuthError ? 'Authentication Required' : 'Failed to load ability scores'}
            </AlertTitle>
            <AlertDescription className={`text-sm mt-1 ${isAuthError ? 'text-primary/90' : 'text-destructive/90'}`}>
              {error}
            </AlertDescription>
          </div>
        </div>
        
        {isAuthError ? (
          <Button asChild size="sm" className="w-full sm:w-auto shrink-0">
            <Link to="/signin">
              <LogIn className="h-4 w-4 mr-2" />
              Sign In
            </Link>
          </Button>
        ) : (
          <Button 
            variant="outline" 
            size="sm" 
            onClick={fetchScores}
            className="w-full sm:w-auto shrink-0 bg-background border-destructive/20 hover:bg-destructive/10"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        )}
      </Alert>
    );
  }

  return (
    <TooltipProvider>
      <div className="mb-4 flex justify-end">
        <Button 
          variant="outline" 
          size="sm" 
          onClick={fetchScores} 
          className="flex items-center gap-2"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh Scores
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
        <AnimatePresence>
          {abilities.map((ability, index) => {
            const score = scores[ability.key];
            const hasData = score !== undefined && score !== null;
            const displayScore = hasData ? score : "N/A";
            const iconColorClass = hasData ? categoryColors[ability.key] : 'text-gray-400';

            return (
              <motion.div
                key={ability.key}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: index * 0.1, duration: 0.3 }}
              >
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Card className="text-center hover:shadow-lg transition-all duration-300 min-h-[170px] flex flex-col justify-between p-4 cursor-help hover:-translate-y-1">
                      <CardHeader className="items-center pb-2 p-0">
                        <div className="p-3 rounded-full bg-slate-100 dark:bg-slate-800 mb-2 transition-colors duration-300">
                          <ability.icon className={`h-6 w-6 transition-colors duration-300 ${iconColorClass}`} />
                        </div>
                        <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                          {ability.name}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-0 mt-2 flex flex-col items-center justify-center flex-1">
                        <motion.p 
                          key={displayScore}
                          initial={{ scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className={`text-2xl font-bold transition-colors duration-300 ${hasData ? iconColorClass : 'text-gray-400'}`}
                        >
                          {displayScore}
                        </motion.p>
                      </CardContent>
                    </Card>
                  </TooltipTrigger>
                  <TooltipContent className="bg-slate-900 text-white border-none shadow-xl">
                    <p className="text-sm">{ability.tooltip}</p>
                  </TooltipContent>
                </Tooltip>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </TooltipProvider>
  );
};

export default AbilityScores;