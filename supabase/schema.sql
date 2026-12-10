-- LexiRead Supabase PostgreSQL Schema & Security Setup
-- Bu dosyayı Supabase Dashboard -> SQL Editor içinde çalıştırın.
-- İdempotenttir: Birden fazla kez güvenle çalıştırılabilir.

create extension if not exists pgcrypto with schema extensions;

-- 1. Kullanıcı Profilleri (Şifre hash'leri ayrı tabloda tutulur, asla dışa açılmaz)
create table if not exists public.lexi_users (
  id text primary key,
  username text unique not null,
  username_lower text unique not null,
  display_name text not null,
  level text not null default 'A1',
  total_points integer not null default 0,
  completed_stories_count integer not null default 0,
  average_score integer not null default 0,
  joined_group_ids jsonb not null default '[]'::jsonb,
  studied_words jsonb not null default '[]'::jsonb,
  completed_stories jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 2. Kullanıcı Kimlik Bilgileri (RLS ile dış erişime tamamen kapalı)
create table if not exists public.lexi_credentials (
  user_id text primary key references public.lexi_users(id) on delete cascade,
  username_lower text unique not null,
  bcrypt_hash text not null,
  created_at timestamptz not null default now()
);

-- 3. Okuma Hikâyeleri (Curated + Gemini AI ile üretilenler)
create table if not exists public.lexi_stories (
  id text primary key,
  title text not null,
  level text not null,
  category text not null,
  estimated_minutes integer not null default 3,
  paragraphs jsonb not null default '[]'::jsonb,
  target_words jsonb not null default '[]'::jsonb,
  fill_blanks jsonb not null default '[]'::jsonb,
  comprehension jsonb not null default '[]'::jsonb,
  source text not null default 'cached',
  created_at timestamptz not null default now()
);

-- 4. Kelime Sözlüğü Önbelleği
create table if not exists public.lexi_word_cache (
  cache_key text primary key,
  word text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

-- 5. Çalışma Grupları
create table if not exists public.lexi_groups (
  id text primary key,
  name text not null,
  description text not null,
  invite_code text unique not null,
  level_focus text not null default 'A1-C2',
  created_by text not null,
  member_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 6. Grup Mesajları (Gerçek Zamanlı)
create table if not exists public.lexi_group_messages (
  id text primary key,
  group_id text not null references public.lexi_groups(id) on delete cascade,
  sender_id text not null,
  sender_username text not null,
  sender_display_name text not null,
  type text not null default 'text',
  text text not null,
  shared_story jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_lexi_group_messages_group_created
  on public.lexi_group_messages (group_id, created_at asc);

create index if not exists idx_lexi_stories_level_created
  on public.lexi_stories (level, created_at desc);

-- Row Level Security (RLS)
alter table public.lexi_users enable row level security;
alter table public.lexi_credentials enable row level security;
alter table public.lexi_stories enable row level security;
alter table public.lexi_word_cache enable row level security;
alter table public.lexi_groups enable row level security;
alter table public.lexi_group_messages enable row level security;

-- NOT: lexi_credentials üzerinde anon/authenticated policy YOKTUR; şifre özetleri asla API üzerinden okunamaz.
-- Sunucu tarafında SUPABASE_SERVICE_ROLE_KEY tanımlarsanız aşağıdaki anon/authenticated politikalarını kaldırabilirsiniz.
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'lexi_users' and policyname = 'lexi_users_rw') then
    create policy lexi_users_rw on public.lexi_users for all to anon, authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'lexi_stories' and policyname = 'lexi_stories_rw') then
    create policy lexi_stories_rw on public.lexi_stories for all to anon, authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'lexi_word_cache' and policyname = 'lexi_word_cache_rw') then
    create policy lexi_word_cache_rw on public.lexi_word_cache for all to anon, authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'lexi_groups' and policyname = 'lexi_groups_rw') then
    create policy lexi_groups_rw on public.lexi_groups for all to anon, authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'lexi_group_messages' and policyname = 'lexi_group_messages_rw') then
    create policy lexi_group_messages_rw on public.lexi_group_messages for all to anon, authenticated using (true) with check (true);
  end if;
end $$;

-- Güvenli Sunucu RPC Fonksiyonları (Şifre özetlerini dışarı sızdırmadan kayıt ve doğrulama)
create or replace function public.lexi_register_account(
  p_user_id text,
  p_username text,
  p_username_lower text,
  p_display_name text,
  p_level text,
  p_password text,
  p_default_group_id text default 'group-a1a2-club'
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user jsonb;
  v_group_ids jsonb := '[]'::jsonb;
  v_current_members jsonb;
begin
  if exists (select 1 from public.lexi_users where username_lower = p_username_lower) then
    raise exception 'USERNAME_EXISTS';
  end if;

  if exists (select 1 from public.lexi_groups where id = p_default_group_id) then
    v_group_ids := jsonb_build_array(p_default_group_id);
  end if;

  insert into public.lexi_users (
    id, username, username_lower, display_name, level,
    total_points, completed_stories_count, average_score,
    joined_group_ids, studied_words, completed_stories
  )
  values (
    p_user_id, p_username, p_username_lower, p_display_name, p_level,
    0, 0, 0,
    v_group_ids, '[]'::jsonb, '[]'::jsonb
  );

  insert into public.lexi_credentials (user_id, username_lower, bcrypt_hash)
  values (
    p_user_id,
    p_username_lower,
    extensions.crypt(p_password, extensions.gen_salt('bf', 10))
  );

  if exists (select 1 from public.lexi_groups where id = p_default_group_id) then
    select member_ids into v_current_members from public.lexi_groups where id = p_default_group_id;
    if not (v_current_members @> to_jsonb(p_user_id)) then
      update public.lexi_groups
      set member_ids = v_current_members || jsonb_build_array(p_user_id)
      where id = p_default_group_id;
    end if;
  end if;

  select to_jsonb(u) into v_user from public.lexi_users u where u.id = p_user_id;
  return v_user;
end;
$$;

create or replace function public.lexi_verify_account(
  p_username_lower text,
  p_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user_id text;
  v_hash text;
  v_user jsonb;
begin
  select user_id, bcrypt_hash
    into v_user_id, v_hash
  from public.lexi_credentials
  where username_lower = p_username_lower;

  if v_user_id is null or v_hash is null then
    return null;
  end if;

  if v_hash = extensions.crypt(p_password, v_hash) then
    select to_jsonb(u) into v_user from public.lexi_users u where u.id = v_user_id;
    return v_user;
  end if;

  return null;
end;
$$;

grant execute on function public.lexi_register_account(text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.lexi_verify_account(text, text) to anon, authenticated;

-- Gerçek Zamanlı Yayın (Supabase Realtime)
do $$
begin
  alter publication supabase_realtime add table public.lexi_group_messages;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.lexi_groups;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

-- Başlangıç Demo Kullanıcıları ve Çalışma Grupları
insert into public.lexi_users (
  id, username, username_lower, display_name, level,
  total_points, completed_stories_count, average_score,
  joined_group_ids, studied_words, completed_stories, created_at
)
values
  (
    'user-demo-elif',
    'elif_a2',
    'elif_a2',
    'Elif Yılmaz',
    'A2',
    180,
    2,
    90,
    '["group-a1a2-club","group-daily-words"]'::jsonb,
    '[{"word":"antique","partOfSpeech":"sıfat","contextualTurkish":"antika, çok eski ve değerli","storyTitle":"Longleat House","storyId":"story-longleat-house","otherMeanings":[],"studiedAt":"2026-12-06T10:15:00.000Z","lookupCount":2},{"word":"raise","partOfSpeech":"fiil","contextualTurkish":"yetiştirmek, tarımını yapmak","storyTitle":"The Story of Oranges","storyId":"story-oranges","otherMeanings":[],"studiedAt":"2026-12-07T14:30:00.000Z","lookupCount":1}]'::jsonb,
    '[{"storyId":"story-longleat-house","storyTitle":"Longleat House","level":"A1","score":100,"correctBlanks":5,"totalBlanks":5,"comprehensionCorrect":2,"comprehensionTotal":2,"completedAt":"2026-12-06T10:25:00.000Z"},{"storyId":"story-oranges","storyTitle":"The Story of Oranges","level":"A2","score":80,"correctBlanks":5,"totalBlanks":6,"comprehensionCorrect":2,"comprehensionTotal":2,"completedAt":"2026-12-07T14:40:00.000Z"}]'::jsonb,
    '2026-12-01T08:00:00.000Z'
  ),
  (
    'user-peer-can',
    'can_a1',
    'can_a1',
    'Can Demir',
    'A1',
    80,
    1,
    80,
    '["group-a1a2-club"]'::jsonb,
    '[]'::jsonb,
    '[{"storyId":"story-amys-restaurant","storyTitle":"Amy''s Restaurant","level":"A1","score":80,"correctBlanks":4,"totalBlanks":5,"completedAt":"2026-12-07T09:10:00.000Z"}]'::jsonb,
    '2026-12-02T08:00:00.000Z'
  )
on conflict (id) do nothing;

insert into public.lexi_credentials (user_id, username_lower, bcrypt_hash)
values
  ('user-demo-elif', 'elif_a2', extensions.crypt('demo1234', extensions.gen_salt('bf', 10))),
  ('user-peer-can', 'can_a1', extensions.crypt('peer1234', extensions.gen_salt('bf', 10)))
on conflict (user_id) do nothing;

insert into public.lexi_groups (id, name, description, invite_code, level_focus, created_by, member_ids, created_at)
values
  (
    'group-a1a2-club',
    'A1-A2 Okuma Kulübü',
    'Her gün 1 kısa hikâye okuyup boşluk doldurma puanlarımızı paylaşıyoruz.',
    'READ101',
    'A1-A2',
    'user-demo-elif',
    '["user-demo-elif","user-peer-can"]'::jsonb,
    '2026-12-01T08:30:00.000Z'
  ),
  (
    'group-daily-words',
    'Günlük Kelime Avcıları',
    'Çok anlamlı İngilizce kelimeleri bağlam içinde öğrenen çalışma grubu.',
    'KELIME2',
    'A2',
    'user-demo-elif',
    '["user-demo-elif"]'::jsonb,
    '2026-12-03T12:00:00.000Z'
  )
on conflict (id) do nothing;

insert into public.lexi_group_messages (
  id, group_id, sender_id, sender_username, sender_display_name, type, text, shared_story, created_at
)
values
  (
    'msg-seed-1',
    'group-a1a2-club',
    'user-peer-can',
    'can_a1',
    'Can Demir',
    'story_share',
    'Amy''s Restaurant hikâyesini bitirdim! ''reasonable'' kelimesinin hem uygun fiyat hem mantıklı anlamı varmış.',
    '{"storyId":"story-amys-restaurant","storyTitle":"Amy''s Restaurant","level":"A1","score":80}'::jsonb,
    '2026-12-07T09:15:00.000Z'
  ),
  (
    'msg-seed-2',
    'group-a1a2-club',
    'user-demo-elif',
    'elif_a2',
    'Elif Yılmaz',
    'text',
    'Harika skor Can! Longleat House metnindeki "antique" ve "through" kelimelerine mutlaka dokunup diğer anlamlarına da bak.',
    null,
    '2026-12-07T10:05:00.000Z'
  ),
  (
    'msg-seed-3',
    'group-daily-words',
    'user-demo-elif',
    'elif_a2',
    'Elif Yılmaz',
    'story_share',
    'The Story of Oranges metnini çözdüm, "raise" fiilinin yetiştirmek ve el kaldırmak anlamlarını kaydettim.',
    '{"storyId":"story-oranges","storyTitle":"The Story of Oranges","level":"A2","score":80}'::jsonb,
    '2026-12-07T14:45:00.000Z'
  )
on conflict (id) do nothing;
