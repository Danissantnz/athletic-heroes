import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { usePricing } from '@/hooks/usePricing';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, Save } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const PricingAdmin = () => {
  const { pricingPlans, loading: initialLoading, error: initialError } = usePricing();
  const [plans, setPlans] = useState([]);
  const [savingId, setSavingId] = useState(null);
  const { toast } = useToast();

  useEffect(() => {
    if (pricingPlans && pricingPlans.length > 0) {
      setPlans(pricingPlans.map(plan => ({
        ...plan,
        featuresStr: plan.features ? plan.features.join(', ') : ''
      })));
    }
  }, [pricingPlans]);

  const handleInputChange = (index, field, value) => {
    const updatedPlans = [...plans];
    updatedPlans[index][field] = value;
    setPlans(updatedPlans);
  };

  const handleSave = async (index) => {
    const planToSave = plans[index];
    setSavingId(planToSave.id);

    try {
      const featuresArray = planToSave.featuresStr
        .split(',')
        .map(f => f.trim())
        .filter(f => f.length > 0);

      const { error } = await supabase
        .from('pricing')
        .update({
          plan_name: planToSave.plan_name,
          price: parseFloat(planToSave.price),
          description: planToSave.description,
          stripe_price_id: planToSave.stripe_price_id,
          features: featuresArray,
          updated_at: new Date().toISOString()
        })
        .eq('id', planToSave.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Pricing plan updated successfully.",
      });
    } catch (err) {
      console.error("Error updating pricing:", err);
      toast({
        title: "Error",
        description: err.message || "Failed to update pricing plan.",
        variant: "destructive"
      });
    } finally {
      setSavingId(null);
    }
  };

  if (initialLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (initialError) {
    return <div className="p-8 text-red-500">Error loading pricing plans: {initialError}</div>;
  }

  return (
    <div className="container mx-auto p-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Pricing Management</h1>
        <p className="text-muted-foreground mt-2">Update subscription plans, prices, and features.</p>
      </div>

      <div className="grid gap-8">
        {plans.map((plan, index) => (
          <Card key={plan.id}>
            <CardHeader>
              <CardTitle>Edit: {plan.billing_period.toUpperCase()} Plan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Plan Name</Label>
                  <Input 
                    value={plan.plan_name} 
                    onChange={(e) => handleInputChange(index, 'plan_name', e.target.value)} 
                  />
                </div>
                <div className="space-y-2">
                  <Label>Price (NZD)</Label>
                  <Input 
                    type="number" 
                    value={plan.price} 
                    onChange={(e) => handleInputChange(index, 'price', e.target.value)} 
                  />
                </div>
                <div className="space-y-2">
                  <Label>Stripe Price ID</Label>
                  <Input 
                    value={plan.stripe_price_id} 
                    onChange={(e) => handleInputChange(index, 'stripe_price_id', e.target.value)} 
                  />
                </div>
                <div className="space-y-2">
                  <Label>Billing Period</Label>
                  <Input 
                    value={plan.billing_period} 
                    disabled 
                    className="bg-muted"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea 
                  value={plan.description || ''} 
                  onChange={(e) => handleInputChange(index, 'description', e.target.value)} 
                />
              </div>

              <div className="space-y-2">
                <Label>Features (comma-separated)</Label>
                <Textarea 
                  value={plan.featuresStr || ''} 
                  onChange={(e) => handleInputChange(index, 'featuresStr', e.target.value)} 
                  placeholder="Feature 1, Feature 2, Feature 3"
                />
              </div>

              <Button 
                onClick={() => handleSave(index)} 
                disabled={savingId === plan.id}
                className="mt-4"
              >
                {savingId === plan.id ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Save Changes
              </Button>
            </CardContent>
          </Card>
        ))}
        {plans.length === 0 && (
          <p className="text-muted-foreground">No pricing plans found. Please ensure the database is seeded.</p>
        )}
      </div>
    </div>
  );
};

export default PricingAdmin;