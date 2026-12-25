create table downloads (id bigint generated always as identity primary key, url text, title text, created_at timestamptz default now());
alter table downloads enable row level security; -- only your server key can access it
