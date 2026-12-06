-- Optional per-frame room tags chosen by the user while filming (null = no hints).
alter table public.scans add column if not exists frame_rooms jsonb;
