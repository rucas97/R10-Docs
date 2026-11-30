-- Live support + Projects migration
-- Run this once in Supabase SQL Editor before testing the new features.

create table if not exists support_settings (
  id int primary key default 1,
  is_online boolean not null default true,
  work_days text[] not null default array['sat','sun','mon','tue','wed','thu'],
  work_start_time time not null default '09:00',
  work_end_time time not null default '18:00',
  offline_message text not null default 'در حال حاضر آفلاین هستیم. پیام خود را بگذارید.',
  constraint support_settings_single check (id = 1)
);
insert into support_settings (id) values (1) on conflict do nothing;

create table if not exists support_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  user_email text,
  user_phone text,
  status text not null default 'open',
  last_message_at timestamptz not null default now(),
  last_message_preview text,
  unread_for_admin boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists support_conversations_user_idx on support_conversations(user_id, status);
create index if not exists support_conversations_last_idx on support_conversations(last_message_at desc);

create table if not exists support_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references support_conversations(id) on delete cascade not null,
  sender_type text not null check (sender_type in ('user','admin')),
  content text not null,
  created_at timestamptz not null default now()
);
create index if not exists support_messages_conversation_idx on support_messages(conversation_id, created_at);

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists projects_user_idx on projects(user_id, updated_at desc);

create table if not exists project_documents (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade not null,
  document_id uuid not null,
  added_at timestamptz not null default now()
);
create index if not exists project_documents_project_idx on project_documents(project_id);

alter table support_settings      enable row level security;
alter table support_conversations enable row level security;
alter table support_messages      enable row level security;
alter table projects              enable row level security;
alter table project_documents     enable row level security;

drop policy if exists "support settings public read" on support_settings;
create policy "support settings public read" on support_settings for select using (true);

drop policy if exists "user reads own conversations" on support_conversations;
create policy "user reads own conversations" on support_conversations for select using (auth.uid() = user_id);
drop policy if exists "user inserts own conversations" on support_conversations;
create policy "user inserts own conversations" on support_conversations for insert with check (auth.uid() = user_id);
drop policy if exists "user updates own conversations" on support_conversations;
create policy "user updates own conversations" on support_conversations for update using (auth.uid() = user_id);

drop policy if exists "user reads own messages" on support_messages;
create policy "user reads own messages" on support_messages for select using (
  exists (select 1 from support_conversations c where c.id = conversation_id and c.user_id = auth.uid())
);
drop policy if exists "user inserts in own conversations" on support_messages;
create policy "user inserts in own conversations" on support_messages for insert with check (
  sender_type = 'user'
  and exists (select 1 from support_conversations c where c.id = conversation_id and c.user_id = auth.uid())
);

drop policy if exists "user owns projects" on projects;
create policy "user owns projects" on projects for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "user owns project documents" on project_documents;
create policy "user owns project documents" on project_documents for all using (
  exists (select 1 from projects p where p.id = project_id and p.user_id = auth.uid())
) with check (
  exists (select 1 from projects p where p.id = project_id and p.user_id = auth.uid())
);
