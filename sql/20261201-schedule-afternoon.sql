-- Prepare only. Apply to the shared project when explicitly deploying this feature.
-- Preserve all rows and RLS. The four UI options use three period values + end_time.
begin;
alter table public.doctor_weekly_schedules drop constraint if exists doctor_weekly_schedules_period_check;
alter table public.doctor_weekly_schedules add constraint doctor_weekly_schedules_period_check
  check (period in ('morning','afternoon','full')) not valid;
alter table public.doctor_weekly_schedules validate constraint doctor_weekly_schedules_period_check;
alter table public.doctor_date_schedules drop constraint if exists doctor_date_schedules_period_check;
alter table public.doctor_date_schedules add constraint doctor_date_schedules_period_check
  check (period in ('morning','afternoon','full')) not valid;
alter table public.doctor_date_schedules validate constraint doctor_date_schedules_period_check;
commit;
