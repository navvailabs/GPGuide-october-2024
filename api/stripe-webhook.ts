// This is a placeholder for a serverless function that handles Stripe webhooks.
// Deploy this to Netlify, Vercel, or Supabase Edge Functions.

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Stripe } from 'stripe';
import { supabase } from '../../src/lib/supabaseClient'; // Adjust path

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
});

const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

// Vercel automatically enables body parsing for JSON, but for webhooks we need the raw body.
export const config = {
  api: {
    bodyParser: false,
  },
};

const buffer = (req: VercelRequest) => {
  return new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  if (!STRIPE_WEBHOOK_SECRET) {
    return res.status(500).json({ error: 'STRIPE_WEBHOOK_SECRET is not set' });
  }

  const sig = req.headers['stripe-signature'] as string;
  const reqBuffer = await buffer(req);

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(reqBuffer, sig, STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    const error = err as Error;
    return res.status(400).send(`Webhook Error: ${error.message}`);
  }

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode === 'subscription' && session.client_reference_id) {
        const clerkId = session.client_reference_id;
        const subscriptionId = session.subscription as string;

        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        
        const { data: profile } = await supabase.from('profiles').select('id').eq('clerk_id', clerkId).single();
        if (!profile) {
            console.error('Webhook error: Profile not found for clerk_id', clerkId);
            return res.status(404).json({ error: 'Profile not found for clerk_id' });
        }

        const subscriptionData = {
          id: subscription.id,
          user_id: profile.id,
          status: subscription.status,
          price_id: subscription.items.data[0].price.id,
          quantity: subscription.items.data[0].quantity || 1,
          cancel_at_period_end: subscription.cancel_at_period_end,
          current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
          current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
          created_at: new Date(subscription.created * 1000).toISOString(),
          ended_at: subscription.ended_at ? new Date(subscription.ended_at * 1000).toISOString() : null,
          trial_start: subscription.trial_start ? new Date(subscription.trial_start * 1000).toISOString() : null,
          trial_end: subscription.trial_end ? new Date(subscription.trial_end * 1000).toISOString() : null,
        };

        await supabase.from('subscriptions').upsert(subscriptionData);
      }
      break;
    }
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const subscription = event.data.object as Stripe.Subscription;
      const { error } = await supabase
        .from('subscriptions')
        .update({
          status: subscription.status,
          cancel_at_period_end: subscription.cancel_at_period_end,
          canceled_at: subscription.canceled_at ? new Date(subscription.canceled_at * 1000).toISOString() : null,
          ended_at: subscription.ended_at ? new Date(subscription.ended_at * 1000).toISOString() : null,
        })
        .eq('id', subscription.id);
      if (error) console.error('Error updating subscription:', error);
      break;
    }
  }

  res.status(200).json({ received: true });
}
