create table days (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date date not null,
  status text check (status in ('T','T1','T2','F','FF','S')),
  is_holiday boolean,
  primary key (user_id, date)
);
create table slots (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date date not null,
  hour int not null check (hour between 0 and 23),
  text text not null default '',
  color text,
  primary key (user_id, date, hour)
);
create table tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date date not null,
  text text not null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index on tasks (user_id, date);
create table settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  shifts jsonb not null,
  lead_minutes int not null default 30,
  summary_time text not null default '07:00',
  notify_on boolean not null default false,
  webhook_url text not null default '',
  timezone text not null default 'America/Fortaleza'
);
create table notif_log (
  user_id uuid not null references auth.users on delete cascade,
  date date not null,
  id text not null,
  primary key (user_id, date, id)
);

do $$ declare t text; begin
  foreach t in array array['days','slots','tasks','settings','notif_log'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy own on %I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;
