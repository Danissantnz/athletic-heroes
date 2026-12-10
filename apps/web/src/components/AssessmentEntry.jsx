import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from '@/components/ui/use-toast';

const AssessmentEntry = ({
  assessment,
  phase,
  showInstructions,
  toggleInstructions,
  onAttemptSaved,
  attempts: parentAttempts,
  bestResults: parentBestResults,
  instructions,
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [currentAttempt, setCurrentAttempt] = useState('');
  const [localAttempts, setLocalAttempts] = useState(parentAttempts[assessment.name] || []);
  const [localBestResult, setLocalBestResult] = useState(parentBestResults[assessment.name] || '');
  const instructionsRef = useRef(null);

  useEffect(() => {
    setLocalAttempts(parentAttempts[assessment.name] || []);
    setLocalBestResult(parentBestResults[assessment.name] || '');
  }, [parentAttempts, parentBestResults, assessment.name]);

  const validateInput = (value) => {
    if (!value || value.trim() === '') return false;
    
    if (assessment.type === 'time' && assessment.metric.includes('min:sec')) {
      if (value.includes(':')) {
        const parts = value.split(':');
        if (parts.length === 2 && !isNaN(parseInt(parts[0])) && !isNaN(parseInt(parts[1]))) {
          return true;
        }
        return false;
      }
      return !isNaN(parseFloat(value)) && parseFloat(value) >= 0;
    }
    return !isNaN(parseFloat(value)) && parseFloat(value) >= 0;
  };

  const handleSaveAttempt = async () => {
    if (!validateInput(currentAttempt)) {
      toast({
        title: "Invalid Input",
        description: `Please enter a valid ${assessment.metric} for ${assessment.name}.`,
        variant: "destructive",
      });
      return;
    }

    try {
      let valueToSave = currentAttempt;
      
      // Convert min:sec to seconds before saving to database
      if (assessment.type === 'time' && assessment.metric.includes('min:sec')) {
        if (currentAttempt.includes(':')) {
          const parts = currentAttempt.split(':');
          const totalSeconds = parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
          valueToSave = totalSeconds.toString();
        } else {
          valueToSave = parseFloat(currentAttempt).toString();
        }
      }

      const { data, error } = await supabase
        .from('assessment_attempts')
        .insert([
          {
            user_id: user.id,
            phase: phase,
            assessment_name: assessment.name,
            score: valueToSave,
          },
        ])
        .select();

      if (error) {
        console.error('Supabase save error details:', error);
        throw new Error(error.message || 'Database insertion failed.');
      }

      const newAttempts = [...localAttempts, valueToSave];
      setLocalAttempts(newAttempts);
      onAttemptSaved(assessment.name, newAttempts);
      setCurrentAttempt('');
      
      toast({
        title: "Attempt Saved",
        description: `Your attempt for ${assessment.name} has been saved successfully!`,
      });
    } catch (error) {
      console.error('Error saving attempt:', error);
      toast({
        title: "Error Saving Attempt",
        description: error.message || "Could not save your attempt. Please check your connection and try again.",
        variant: "destructive",
      });
    }
  };

  const getAttemptDisplayValue = (value) => {
    if (assessment.type === 'time' && assessment.metric.includes('min:sec')) {
      // If it's stored as legacy mm:ss string, return it
      if (typeof value === 'string' && value.includes(':')) {
        return value;
      }
      
      // Convert seconds back to mm:ss for display
      const totalSeconds = parseFloat(value);
      if (!isNaN(totalSeconds)) {
        const m = Math.floor(totalSeconds / 60);
        const s = Math.floor(totalSeconds % 60);
        return `${m}:${s.toString().padStart(2, '0')}`;
      }
      return value;
    }
    return `${value} ${assessment.metric}`;
  };

  // Helper to map exercise titles to requested format
  const getDisplayTitle = (name) => {
    if (name === "Single Leg Hold (Left Eyes Closed)") {
      return "Left Single Leg Hold (Eyes Closed)";
    }
    if (name === "Single Leg Hold (Right Eyes Closed)") {
      return "Right Single Leg Hold (Eyes Closed)";
    }
    return name;
  };

  // Helper to format/override instructions if needed
  const getFormattedInstructions = (text, name) => {
    if (!text) return 'No instructions available for this assessment.';
    
    // Check if this is the wide stance/split exercise (usually named "Side Split" or "Wide Stance Split" etc in the data)
    // Looking for the specific scoring pattern to replace
    if (text.includes("Record score: 1 (Outside Arms), 2 (Within Arms), 3 (Almost Flat), 4 (Full Flat Split).")) {
      return text.replace(
        "Record score: 1 (Outside Arms), 2 (Within Arms), 3 (Almost Flat), 4 (Full Flat Split).",
        "Record score: 1 (Feet Within Arms), 2 (Feet Outside Arms), 3 (Almost Flat), 4 (Full Flat Split)."
      );
    }
    return text;
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-semibold">{getDisplayTitle(assessment.name)}</h3>
      </div>

      <div className="mb-4">
        <div className="flex justify-between items-center bg-card p-3 rounded-md mb-2">
          <Label htmlFor={`score-${assessment.name}`} className="text-sm font-medium">
            Score ({assessment.metric})
          </Label>
          <Input
            id={`score-${assessment.name}`}
            type={assessment.type === 'time' && assessment.metric.includes('min:sec') ? 'text' : 'number'}
            step={assessment.type === 'time' ? 'any' : assessment.type === 'reps' ? '1' : '1'}
            value={currentAttempt}
            onChange={(e) => setCurrentAttempt(e.target.value)}
            placeholder={assessment.metric}
            className="w-32 text-right"
          />
        </div>
        <Button onClick={handleSaveAttempt} className="w-full">
          Save Attempt
        </Button>
      </div>

      {localBestResult !== undefined && localBestResult !== '' && (
        <p className="text-lg font-bold text-primary mb-4 text-center">
          Best Result: {getAttemptDisplayValue(localBestResult)}
        </p>
      )}

      {localAttempts.length > 0 && (
        <div className="mb-4 text-sm text-muted-foreground text-center">
          Previous Attempts: {localAttempts.map(getAttemptDisplayValue).join(', ')}
        </div>
      )}

      <Button
        onClick={() => toggleInstructions(assessment.name)}
        className="w-full flex items-center justify-between variant-outline"
        variant="outline"
      >
        <span>Instructions</span>
        {showInstructions[assessment.name] ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
      </Button>
      <AnimatePresence>
        {showInstructions[assessment.name] && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden mt-2"
            ref={instructionsRef}
          >
            <div className="bg-muted p-4 rounded-lg text-muted-foreground text-sm border border-border">
              {getFormattedInstructions(instructions, assessment.name)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AssessmentEntry;