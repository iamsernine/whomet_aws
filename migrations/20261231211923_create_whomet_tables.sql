-- create whomet tables

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  name text,
  organization text,
  job_title text,
  skills text[] not null default '{}',
  tags text[] not null default '{}',
  summary text,
  relationship_label text,
  linkedin_url text,
  status text not null default 'draft' check (status in ('named', 'draft')),
  normalized_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index contacts_owner_id_idx on public.contacts (owner_id);
create index contacts_owner_normalized_key_idx on public.contacts (owner_id, normalized_key);

alter table public.contacts enable row level security;

create policy "contacts_select_own" on public.contacts for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "contacts_insert_own" on public.contacts for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "contacts_update_own" on public.contacts for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "contacts_delete_own" on public.contacts for delete
  to authenticated using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.contacts to authenticated;

create table public.memories (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  contact_id uuid references public.contacts(id) on delete cascade,
  original_note text not null,
  source_type text check (source_type in ('typed', 'voice', 'scan', 'linkedin_url', 'linkedin_paste', 'manual')),
  meeting_date text,
  location_event text,
  conversation_summary text,
  impression text,
  potential_help text,
  evidence_type text check (evidence_type in ('explicit_offer', 'demonstrated_help', 'inferred_possibility', 'unknown')),
  provenance text,
  uncertainty text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index memories_owner_id_idx on public.memories (owner_id);
create index memories_contact_id_idx on public.memories (contact_id);

alter table public.memories enable row level security;

create policy "memories_select_own" on public.memories for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "memories_insert_own" on public.memories for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "memories_update_own" on public.memories for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "memories_delete_own" on public.memories for delete
  to authenticated using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.memories to authenticated;

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  artifacts jsonb,
  source_type text,
  created_at timestamptz not null default now()
);

create index chat_messages_owner_id_idx on public.chat_messages (owner_id);
create index chat_messages_owner_created_idx on public.chat_messages (owner_id, created_at);

alter table public.chat_messages enable row level security;

create policy "chat_messages_select_own" on public.chat_messages for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "chat_messages_insert_own" on public.chat_messages for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "chat_messages_update_own" on public.chat_messages for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "chat_messages_delete_own" on public.chat_messages for delete
  to authenticated using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.chat_messages to authenticated;

create table public.pending_state (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  kind text not null check (kind in ('missing_name', 'confirm_delete', 'confirm_merge', 'ocr_correction', 'linkedin_paste')),
  payload jsonb not null,
  prompt text,
  created_at timestamptz not null default now()
);

create index pending_state_owner_id_idx on public.pending_state (owner_id);

alter table public.pending_state enable row level security;

create policy "pending_state_select_own" on public.pending_state for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "pending_state_insert_own" on public.pending_state for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "pending_state_update_own" on public.pending_state for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "pending_state_delete_own" on public.pending_state for delete
  to authenticated using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.pending_state to authenticated;

create table public.usage_logs (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  model text not null,
  purpose text not null,
  input_tokens integer,
  output_tokens integer,
  latency_ms integer,
  estimated_cost_usd double precision,
  created_at timestamptz not null default now()
);

create index usage_logs_owner_id_idx on public.usage_logs (owner_id);

alter table public.usage_logs enable row level security;

create policy "usage_logs_select_own" on public.usage_logs for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "usage_logs_insert_own" on public.usage_logs for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "usage_logs_update_own" on public.usage_logs for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "usage_logs_delete_own" on public.usage_logs for delete
  to authenticated using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.usage_logs to authenticated;
