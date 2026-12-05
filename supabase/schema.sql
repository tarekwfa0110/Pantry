-- Run once in the Supabase SQL editor on a new project.

create table households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique default lower(encode(gen_random_bytes(6), 'hex')),
  created_at timestamptz not null default now()
);

create table household_members (
  household_id uuid not null references households on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  primary key (household_id, user_id)
);

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null
);

create table catalog_items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households on delete cascade,
  name text not null,
  quantity int not null default 1,
  image_url text,
  image_attribution jsonb,
  created_at timestamptz not null default now()
);

create table list_entries (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households on delete cascade,
  catalog_id uuid references catalog_items on delete set null,
  name text not null,
  quantity int not null default 1,
  done boolean not null default false,
  sort_order double precision not null default 0,
  created_by uuid references auth.users default auth.uid(),
  created_at timestamptz not null default now()
);

create index on household_members (user_id);
create index on catalog_items (household_id);
create index on list_entries (household_id);

-- Membership check used by every policy
create or replace function is_member(hid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from household_members where household_id = hid and user_id = auth.uid()
  );
$$;

-- Only the owner can replace the invite code
create or replace function rotate_invite_code(hid uuid)
returns text language plpgsql security definer set search_path = public as $$
declare new_code text := lower(encode(gen_random_bytes(6), 'hex'));
begin
  if not exists (
    select 1 from household_members
    where household_id = hid and user_id = auth.uid() and role = 'owner'
  ) then
    raise exception 'Only the owner can change the invite code';
  end if;
  update households set invite_code = new_code where id = hid;
  return new_code;
end;
$$;

-- Creating a household also makes the creator its first member
create or replace function create_household(hname text, dname text)
returns uuid language plpgsql security definer set search_path = public as $$
declare hid uuid;
begin
  insert into households (name) values (hname) returning id into hid;
  insert into household_members (household_id, user_id, role) values (hid, auth.uid(), 'owner');
  insert into profiles (id, display_name) values (auth.uid(), dname)
    on conflict (id) do update set display_name = excluded.display_name;
  return hid;
end;
$$;

-- Joining needs the invite code, which the function checks
create or replace function join_household(code text, dname text)
returns uuid language plpgsql security definer set search_path = public as $$
declare hid uuid;
begin
  select id into hid from households where invite_code = lower(code);
  if hid is null then
    raise exception 'No household with that invite code';
  end if;
  insert into household_members (household_id, user_id) values (hid, auth.uid())
    on conflict do nothing;
  insert into profiles (id, display_name) values (auth.uid(), dname)
    on conflict (id) do update set display_name = excluded.display_name;
  return hid;
end;
$$;

alter table households enable row level security;
alter table household_members enable row level security;
alter table profiles enable row level security;
alter table catalog_items enable row level security;
alter table list_entries enable row level security;

create policy "read own households" on households for select to authenticated
  using (is_member(id));

create policy "read own memberships" on household_members for select to authenticated
  using (is_member(household_id));

create policy "read housemates" on profiles for select to authenticated
  using (
    id = auth.uid()
    or exists (
      select 1 from household_members a
      join household_members b on a.household_id = b.household_id
      where a.user_id = profiles.id and b.user_id = auth.uid()
    )
  );

create policy "edit own profile" on profiles for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "household catalog" on catalog_items for all to authenticated
  using (is_member(household_id)) with check (is_member(household_id));

create policy "household list" on list_entries for all to authenticated
  using (is_member(household_id)) with check (is_member(household_id));

-- Realtime
alter table catalog_items replica identity full;
alter table list_entries replica identity full;
alter publication supabase_realtime add table catalog_items;
alter publication supabase_realtime add table list_entries;

-- Item photos: folder = household id, members only
insert into storage.buckets (id, name, public) values ('item-images', 'item-images', true)
on conflict (id) do nothing;

create policy "members upload photos" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'item-images'
    and is_member(((storage.foldername(name))[1])::uuid)
  );
