// This is a placeholder for a serverless function.
// You would deploy this to a service like Netlify Functions, Vercel Serverless Functions, or Supabase Edge Functions.

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Stripe } from 'stripe';
import { clerkClient, getAuth } from '@clerk/vercel-node';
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

    const { priceId } = req.body;
    const { data: profile, error } = await supabase
        .from('profiles')
        .select('stripe_customer_id, email')
        .eq('clerk_id', userId)
        .single();
    
    if (error || !profile) {
        console.error('Profile fetch error:', error);
        return res.status(500).json({ error: 'Could not find user profile.' });
    }

    let customerId = profile.stripe_customer_id;
    if (!customerId) {
        const user = await clerkClient.users.getUser(userId);
        const primaryEmail = user.emailAddresses.find(e => e.id === user.primaryEmailAddressId)?.emailAddress;

        const customer = await stripe.customers.create({
            email: primaryEmail!,
            metadata: { clerk_id: userId },
        });
        customerId = customer.id;
        await supabase.from('profiles').update({ stripe_customer_id: customerId }).eq('clerk_id', userId);
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'subscription',
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${req.headers.origin}/gp-care-plan-generator?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${req.headers.origin}/`,
      client_reference_id: userId,
    });

    res.status(200).json({ sessionId: session.id });
  } catch (e) {
    const error = e as Error;
    console.error('Checkout session error:', error);
    res.status(500).json({ error: error.message });
  }
}
