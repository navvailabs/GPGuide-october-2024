// This is a placeholder for a serverless function.
// Deploy this to Netlify, Vercel, or Supabase Edge Functions.

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Stripe } from 'stripe';
import { getAuth } from '@clerk/vercel-node';
import { supabase } from '../../src/lib/supabaseClient'; // Adjust path

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { userId } = getAuth(req);

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('stripe_customer_id')
      .eq('clerk_id', userId)
      .single();

    if (error || !profile || !profile.stripe_customer_id) {
      console.error('Portal session error:', error);
      return res.status(404).json({ error: 'Stripe customer not found.' });
    }

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: profile.stripe_customer_id,
      return_url: `${req.headers.origin}/gp-care-plan-generator`,
    });

    res.status(200).json({ url: portalSession.url });
  } catch (e) {
    const error = e as Error;
    console.error('Portal session creation failed:', error);
    res.status(500).json({ error: error.message });
  }
}
