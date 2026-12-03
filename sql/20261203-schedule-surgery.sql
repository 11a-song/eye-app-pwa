-- Shared project issyhftzmzpudoeidoum. Prepare only; not applied automatically.
-- Adds independent AM/PM slots. Preserves legacy values and RLS.
-- Supersedes the earlier afternoon constraints; do not rerun the older SQL later.
begin;
alter table public.doctor_weekly_schedules
  add column if not exists am_period text check (am_period in ('full','surgery','until_five','none')),
  add column if not exists pm_period text check (pm_period in ('full','surgery','until_five','none'));
alter table public.doctor_date_schedules
  add column if not exists am_period text check (am_period in ('full','surgery','until_five','none')),
  add column if not exists pm_period text check (pm_period in ('full','surgery','until_five','none'));
alter table public.doctor_weekly_schedules drop constraint if exists doctor_weekly_schedules_period_check;
alter table public.doctor_weekly_schedules add constraint doctor_weekly_schedules_period_check
  check (period in ('morning','afternoon','full','surgery','none')) not valid;
alter table public.doctor_weekly_schedules validate constraint doctor_weekly_schedules_period_check;
alter table public.doctor_date_schedules drop constraint if exists doctor_date_schedules_period_check;
alter table public.doctor_date_schedules add constraint doctor_date_schedules_period_check
  check (period in ('morning','afternoon','full','surgery','none')) not valid;
alter table public.doctor_date_schedules validate constraint doctor_date_schedules_period_check;
notify pgrst, 'reload schema';
commit;
