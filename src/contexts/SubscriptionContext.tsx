import React, { createContext, useContext, useMemo } from 'react';
import { useSubscription } from '@/hooks/useSubscription';
import { Subscription } from '@/types';

interface SubscriptionContextType {
  subscription: Subscription | null;
  isLoading: boolean;
}

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

export const SubscriptionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { subscription, isLoading } = useSubscription();

  const value = useMemo(() => ({ subscription, isLoading }), [subscription, isLoading]);

  return (
    <SubscriptionContext.Provider value={value}>
      {children}
    </SubscriptionContext.Provider>
  );
};

export const useSubscriptionContext = () => {
  const context = useContext(SubscriptionContext);
  if (context === undefined) {
    throw new Error('useSubscriptionContext must be used within a SubscriptionProvider');
  }
  return context;
};
