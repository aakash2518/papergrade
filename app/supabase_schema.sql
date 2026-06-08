-- Enable UUID extension if not already enabled
create extension if not exists "uuid-ossp";

-- Create the Evaluations table
-- This single table can store results for all 3 modes (A, B, C) using the JSONB 'result' column.
create table public.evaluations (
  id uuid default uuid_generate_v4() primary key,
  user_id text not null, -- Stores Firebase UID or Supabase Auth ID (flexible)
  task_id uuid not null unique, -- Links to the Upload Task ID
  mode text not null check (mode in ('A', 'B', 'C')), -- 'A' = QP, 'B' = QP+AK, 'C' = AK
  file_paths jsonb not null, -- Stores the paths of uploaded files {'qp': '...', 'ak': '...'}
  result jsonb not null, -- Stores the AI generated JSON result
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS)
alter table public.evaluations enable row level security;

-- POLICY: Users can see only their own evaluations
-- Note: verified against the 'user_id' column.
-- Since we are using custom auth (Firebase), we might need to rely on the server validation
-- But if we sync Firebase Auth to Supabase Auth, we can use auth.uid()
-- For now, we will assume the API (Server) handles the insertions securely (Service Role).
-- For client-side reading, we need a policy.

-- If you are using Supabase Auth:
-- create policy "Users can view their own evaluations"
-- on public.evaluations for select
-- using (auth.uid()::text = user_id);

-- If you are using Custom Auth (Firebase) and just using Supabase as a DB:
-- The standard RLS `auth.uid()` won't work directly unless you mint custom tokens.
-- STRATEGY FOR NOW:
-- 1. Server-side (Admin) has full access (Service Role bypasses RLS).
-- 2. Client-side fetching will be done via an API Route (`api/history`) to ensure security.
--    The API route will verify the Firebase token, get the UID, and then query Supabase.
--    So valid RLS for direct client access is NOT possible without Supabase Auth.
--    We will keep RLS enabled but with no policies (effectively "Deny All" for public/anon),
--    forcing all access through our secure API routes.

-- POLICY: Service Role (Admin/Backend) has full access
-- (Implicitly true, but good to know)

-- Indexes for performance
create index evaluations_user_id_idx on public.evaluations(user_id);
create index evaluations_task_id_idx on public.evaluations(task_id);
