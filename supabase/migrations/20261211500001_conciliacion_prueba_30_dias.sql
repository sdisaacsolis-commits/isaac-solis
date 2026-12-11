-- ============================================================================
-- Conciliación: prueba de 30 días sobre el plan Profesional
-- ============================================================================
-- Dos cambios convivían: la Fase 13 (20261027500001) dejó la prueba de clínicas
-- nuevas en 14 días del plan `profesional`, y la migración aplicada en
-- producción el 21-nov (20261121033016) la llevó a 30 días con un plan aparte
-- `trial_30d` (precio 0, activo, copiado de beta). Se conserva la decisión más
-- reciente —30 días— pero sobre el plan Profesional, para que:
--  · la prueba muestre el plan que la clínica contratará y su límite real;
--  · el catálogo público (/precios, list_public_plans) no ofrezca un plan $0;
--  · la vigencia/solo lectura de la Fase 13 aplique igual al terminar.
-- No toca datos clínicos ni el estado de ninguna suscripción vigente.
-- ============================================================================

-- 1) Alta por defecto: Profesional en prueba de 30 días
create or replace function public.assign_default_subscription()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan uuid;
begin
  select id into v_plan from public.plans where code = 'profesional';
  if v_plan is null then
    raise exception 'PLAN_PROFESIONAL_INEXISTENTE: no se puede crear la suscripción por defecto.';
  end if;
  insert into public.subscriptions
    (clinic_id, organization_id, plan_id, status, current_period_start, current_period_end)
  values (new.id, new.organization_id, v_plan, 'trialing', now(), now() + interval '30 days')
  on conflict (clinic_id) do nothing;
  return new;
end;
$$;

revoke all on function public.assign_default_subscription() from public, anon, authenticated;

-- 2) Las clínicas que ya están en `trial_30d` pasan al plan Profesional
--    conservando su estado y su fecha de fin de prueba.
update public.subscriptions s
set plan_id = (select id from public.plans where code = 'profesional')
from public.plans p
where p.id = s.plan_id
  and p.code = 'trial_30d';

-- 3) `trial_30d` deja de ser un plan ofrecido (no aparece en /precios).
update public.plans set is_active = false where code = 'trial_30d';

comment on table public.subscriptions is
  'Suscripción 1:1 por clínica. Alta de nuevas clínicas en el plan Profesional con prueba de 30 días; cambios solo por backend de cobro/superadmin.';
