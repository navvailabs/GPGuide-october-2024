import { useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { supabase } from '@/lib/supabaseClient';
import { Subscription } from '@/types';

export const useSubscription = () => {
  const { user, isLoaded } = useUser();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isLoaded) {
      return;
    }
    if (!user) {
      setIsLoading(false);
      setSubscription(null);
      return;
    }

    const fetchSubscription = async () => {
      setIsLoading(true);

      // 1. Get profile from clerk_id
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id')
        .eq('clerk_id', user.id)
        .single();
        
      if (profileError || !profile) {
        if (profileError && profileError.code !== 'PGRST116') { // PGRST116: no rows found
            console.error('Error fetching profile:', profileError);
        }
        setSubscription(null);
        setIsLoading(false);
        return;
      }

      // 2. Get subscription from profile.id
      const { data: subscriptionData, error: subscriptionError } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', profile.id)
        .in('status', ['trialing', 'active'])
        .single();

      if (subscriptionError && subscriptionError.code !== 'PGRST116') {
        console.error('Error fetching subscription:', subscriptionError);
      }
      
      setSubscription(subscriptionData as Subscription | null);
      setIsLoading(false);
    };

    fetchSubscription();
  }, [user, isLoaded]);

  return { subscription, isLoading };
};
