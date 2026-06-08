-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. PROFILES TABLE
-- Linked to auth.users. Stores credits and anti-abuse data.
create table public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  credits int default 0,
  ip_address text,
  device_fingerprint text,
  created_at timestamptz default now()
);

-- Indexes for fast anti-abuse lookup
create index idx_profiles_ip on public.profiles(ip_address);
create index idx_profiles_fingerprint on public.profiles(device_fingerprint);

-- 2. EVALUATIONS TABLE
-- Stores paper uploads and grading results.
create table public.evaluations (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) not null,
  file_path text not null,
  answer_key_path text,
  status text check (status in ('pending', 'processing', 'completed', 'failed')) default 'pending',
  report_data jsonb,
  created_at timestamptz default now()
);

-- 3. TRANSACTIONS TABLE
-- Stores credit purchases.
create table public.transactions (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) not null,
  amount decimal(10, 2) not null,
  credits_added int not null,
  payment_id text, -- External payment gateway ID
  status text default 'success',
  created_at timestamptz default now()
);

-- ROW LEVEL SECURITY (RLS)
alter table public.profiles enable row level security;
alter table public.evaluations enable row level security;
alter table public.transactions enable row level security;

-- Policies
-- Profiles: Users can read their own profile.
create policy "Users can view own profile"
  on public.profiles for select
  using ( auth.uid() = id );

-- Evaluations: Users can see and create their own evaluations.
create policy "Users can view own evaluations"
  on public.evaluations for select
  using ( auth.uid() = user_id );

create policy "Users can insert own evaluations"
  on public.evaluations for insert
  with check ( auth.uid() = user_id );

-- Transactions: Users can view their own transactions.
create policy "Users can view own transactions"
  on public.transactions for select
  using ( auth.uid() = user_id );


-- FUNCTIONS & TRIGGERS

-- A. Anti-Abuse: Handle New User (Assign Credits)
create or replace function public.handle_new_user()
returns trigger as $$
declare
  existing_count int;
  user_ip text;
  user_fingerprint text;
begin
  -- Extract metadata
  user_ip := new.raw_user_meta_data->>'ip_address';
  user_fingerprint := new.raw_user_meta_data->>'device_fingerprint';

  -- If IP/Fingerprint missing (e.g. OAuth), user gets 0 credits initially.
  -- They must "Claim" them later via claim_free_credits().
  if user_ip is null or user_fingerprint is null then
     insert into public.profiles (id, credits, ip_address, device_fingerprint)
     values (new.id, 0, null, null);
     return new;
  end if;

  -- Logic for standard signup (where we have metadata)
  select count(*)
  into existing_count
  from public.profiles
  where (ip_address = user_ip and user_ip is not null)
     or (device_fingerprint = user_fingerprint and user_fingerprint is not null);

  insert into public.profiles (id, credits, ip_address, device_fingerprint)
  values (
    new.id,
    case when existing_count > 0 then 0 else 3 end,
    user_ip,
    user_fingerprint
  );

  return new;
end;
$$ language plpgsql security definer;

-- Trigger for new user creation
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- A2. RPC: Claim Free Credits (Post-Login)
create or replace function public.claim_free_credits(fingerprint text)
returns text as $$
declare
  user_id uuid;
  existing_count int;
  current_credits int;
  user_ip text; -- We might rely on the client passing this, or just fingerprint for now if we can't get IP easily in RPC context without headers.
begin
  user_id := auth.uid();

  -- Get current credits
  select credits into current_credits from public.profiles where id = user_id;

  -- 1. Validation: Already has credits?
  if current_credits > 0 then
    return 'User already has credits.';
  end if;

  -- 2. Validation: Anti-Abuse Check
  select count(*)
  into existing_count
  from public.profiles
  where device_fingerprint = fingerprint;

  if existing_count > 0 then
    return 'Device has already used the free trial.';
  end if;

  -- 3. Success: Grant Credits
  update public.profiles
  set 
    credits = 3,
    device_fingerprint = fingerprint,
    -- capturing insert time as "claim time" if we wanted, but keeping simple
    created_at = now() 
  where id = user_id;

  return 'Success! 3 Free Credits added.';
end;
$$ language plpgsql security definer;


-- B. Credit Deduction (Before Evaluation)
create or replace function public.check_credits_before_evaluation()
returns trigger as $$
declare
  current_credits int;
begin
  -- Get current credits of the user
  select credits into current_credits
  from public.profiles
  where id = new.user_id;

  if current_credits is null then
    raise exception 'User profile not found';
  end if;

  if current_credits <= 0 then
    raise exception 'Insufficient credits. Please purchase more.';
  end if;

  -- Deduct 1 credit
  update public.profiles
  set credits = credits - 1
  where id = new.user_id;

  return new;
end;
$$ language plpgsql security definer;

-- Trigger before inserting an evaluation
create trigger on_evaluation_created
  before insert on public.evaluations
  for each row execute procedure public.check_credits_before_evaluation();
