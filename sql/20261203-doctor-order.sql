-- Shared Supabase project: issyhftzmzpudoeidoum.
-- Prepare only: apply in SQL Editor before using the order controls.
-- Preserve existing doctor records, RLS, and current order until first save.
begin;
alter table public.doctors add column if not exists sort_order integer check (sort_order >= 0);

create or replace function public.reorder_doctors(doctor_ids bigint[])
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if not coalesce(private.is_admin(),false) then
    raise exception 'Administrator role required' using errcode = '42501';
  end if;
  lock table public.doctors in share row exclusive mode;
  if doctor_ids is null or cardinality(doctor_ids) = 0
    or cardinality(doctor_ids) <> (select count(*) from public.doctors)
    or cardinality(doctor_ids) <> (select count(distinct id) from unnest(doctor_ids) as u(id))
    or exists(select 1 from unnest(doctor_ids) as u(id) where not exists(select 1 from public.doctors d where d.id=u.id)) then
    raise exception 'Doctor list changed; reload before reordering' using errcode = '40001';
  end if;
  update public.doctors d set sort_order = (u.position - 1)::integer
  from unnest(doctor_ids) with ordinality as u(id,position) where d.id=u.id;
end;
$$;
revoke all on function public.reorder_doctors(bigint[]) from public, anon;
grant execute on function public.reorder_doctors(bigint[]) to authenticated;
notify pgrst, 'reload schema';
commit;
