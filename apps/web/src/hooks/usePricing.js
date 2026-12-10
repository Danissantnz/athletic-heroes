import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';

export const usePricing = () => {
  const [pricingPlans, setPricingPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchPricing = async () => {
      try {
        setLoading(true);
        const { data, error: err } = await supabase
          .from('pricing')
          .select('*')
          .order('price', { ascending: true });
        
        if (err) throw err;
        
        if (isMounted) {
          setPricingPlans(data || []);
          setError(null);
        }
      } catch (err) {
        console.error('Error fetching pricing:', err);
        if (isMounted) {
          setError(err.message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchPricing();

    const subscription = supabase
      .channel('pricing_changes')
      .on('postgres', { event: '*', schema: 'public', table: 'pricing' }, () => {
        fetchPricing();
      })
      .subscribe();

    return () => {
      isMounted = false;
      supabase.removeChannel(subscription);
    };
  }, []);

  return { pricingPlans, loading, error };
};