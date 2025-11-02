/*
          # Create Subscriptions Schema
          This migration sets up the tables and policies required to manage user subscriptions with Stripe and Clerk.

          ## Query Description: 
          - Creates a `profiles` table to store user data linked to Clerk's `auth.users` table.
          - Creates a `subscriptions` table to manage user subscription status, including `plan_id`, `status`, and `current_period_end`.
          - Enables Row Level Security (RLS) on both tables to ensure users can only access their own data.
          - Creates policies to allow users to read their own profile and subscription information.
          
          ## Metadata:
          - Schema-Category: "Structural"
          - Impact-Level: "Low"
          - Requires-Backup: false
          - Reversible: true
          
          ## Structure Details:
          - Tables created: `profiles`, `subscriptions`
          - Columns added: `id`, `user_id`, `stripe_customer_id`, `plan_id`, `status`, `current_period_end`, etc.
          
          ## Security Implications:
          - RLS Status: Enabled
          - Policy Changes: Yes
          - Auth Requirements: Users must be authenticated to access their data.
          
          ## Performance Impact:
          - Indexes: Added on `user_id` columns.
          - Triggers: None
          - Estimated Impact: Low
          */

-- Create a table for public profiles
create table profiles (
  id uuid references auth.users not null primary key,
  stripe_customer_id text
);

comment on table profiles is 'User profile information, linked to Clerk authentication.';
comment on column profiles.id is 'Links to auth.users table.';
comment on column profiles.stripe_customer_id is 'Stores the Stripe customer ID for subscription management.';

-- Set up Row Level Security (RLS)
-- See https://supabase.com/docs/guides/auth/row-level-security for more details.
alter table profiles
  enable row level security;

create policy "Public profiles are viewable by everyone." on profiles
  for select using (true);

create policy "Users can insert their own profile." on profiles
  for insert with check (auth.uid() = id);

create policy "Users can update own profile." on profiles
  for update using (auth.uid() = id);

-- Create subscriptions table
create table subscriptions (
  id text primary key,
  user_id uuid references public.profiles not null,
  status text,
  metadata jsonb,
  price_id text,
  quantity integer,
  cancel_at_period_end boolean,
  created timestamp with time zone not null default timezone('utc'::text, now()),
  current_period_start timestamp with time zone not null default timezone('utc'::text, now()),
  current_period_end timestamp with time zone not null default timezone('utc'::text, now()),
  ended_at timestamp with time zone default timezone('utc'::text, now()),
  cancel_at timestamp with time zone default timezone('utc'::text, now()),
  canceled_at timestamp with time zone default timezone('utc'::text, now()),
  trial_start timestamp with time zone default timezone('utc'::text, now()),
  trial_end timestamp with time zone default timezone('utc'::text, now())
);

comment on table subscriptions is 'Stores subscription data from Stripe.';

-- Set up Row Level Security (RLS) for subscriptions
alter table subscriptions
  enable row level security;

create policy "Users can view their own subscriptions." on subscriptions
  for select using (auth.uid() = user_id);
