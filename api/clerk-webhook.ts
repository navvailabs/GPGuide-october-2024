// This is a placeholder for a serverless function that handles Clerk webhooks.
// You would deploy this to a service like Netlify Functions, Vercel Serverless Functions, or Supabase Edge Functions.
//
// How to use:
// 1. Deploy this function to your serverless provider.
// 2. Go to your Clerk Dashboard -> Webhooks -> Add Endpoint.
// 3. Paste the URL of your deployed function.
// 4. Select the 'user.created' event.
// 5. Add the CLERK_WEBHOOK_SECRET to your environment variables.

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Webhook } from 'svix';
import { supabase } from '../../src/lib/supabaseClient'; // Adjust path as needed

const CLERK_WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  if (!CLERK_WEBHOOK_SECRET) {
    return res.status(500).json({ error: 'CLERK_WEBHOOK_SECRET is not set' });
  }

  const svix_id = req.headers['svix-id'] as string;
  const svix_timestamp = req.headers['svix-timestamp'] as string;
  const svix_signature = req.headers['svix-signature'] as string;

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return res.status(400).json({ error: 'Missing svix headers' });
  }

  const wh = new Webhook(CLERK_WEBHOOK_SECRET);
  let msg: any;

  try {
    // req.body is already parsed by Vercel
    msg = wh.verify(JSON.stringify(req.body), {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    });
  } catch (err) {
    console.error('Error verifying webhook:', err);
    return res.status(400).json({ error: 'Webhook verification failed' });
  }

  const { id, email_addresses } = msg.data;
  const eventType = msg.type;

  if (eventType === 'user.created') {
    const primaryEmail = email_addresses.find((e: any) => e.id === msg.data.primary_email_address_id)?.email_address;

    if (!primaryEmail) {
      return res.status(400).json({ error: 'Primary email not found for user' });
    }

    const { data, error } = await supabase
      .from('profiles')
      .insert([{ clerk_id: id, email: primaryEmail }]);

    if (error) {
      console.error('Error inserting profile into Supabase:', error);
      return res.status(500).json({ error: 'Failed to create user profile' });
    }

    return res.status(201).json({ message: 'User profile created successfully', user: data });
  }

  return res.status(200).json({ message: 'Webhook received' });
}
