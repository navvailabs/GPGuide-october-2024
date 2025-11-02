import { useSubscriptionContext } from '@/contexts/SubscriptionContext';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useUser } from '@clerk/clerk-react';

const ProtectedRoute = ({ children }: { children: JSX.Element }) => {
  const { subscription, isLoading: isSubscriptionLoading } = useSubscriptionContext();
  const { isLoaded: isUserLoaded } = useUser();
  const location = useLocation();

  const isLoading = !isUserLoaded || isSubscriptionLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-brand-bg">
        <Loader2 className="h-8 w-8 animate-spin text-brand-accent" />
      </div>
    );
  }

  const hasActiveSubscription = subscription?.status === 'active' || subscription?.status === 'trialing';

  if (!hasActiveSubscription) {
    // Redirect them to the pricing page.
    return <Navigate to="/#pricing" state={{ from: location }} replace />;
  }

  return children;
};

export default ProtectedRoute;
