-- ============================================================================
-- pgTAP 21 — Embudo de la plataforma (superadmin)
-- ============================================================================
-- Verifica que `platform_funnel` solo responde al superadmin, valida el rango,
-- cuenta las etapas del periodo con un dataset conocido y refleja las
-- membresías que pagan (incluido el ingreso mensual por proveedor).
-- ============================================================================
begin;
set search_path = public, extensions;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

create function pg_temp.login(p_user uuid) returns void language plpgsql as $$
declare v_email text;
begin
  perform set_config('role', 'none', true);
  select u.email into v_email from auth.users u where u.id = p_user;
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_user, 'email', v_email, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;
create function pg_temp.logout() returns void language plpgsql as $$
begin
  perform set_config('role', 'none', true);
  perform set_config('request.jwt.claims', '', true);
end;
$$;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000021a1', 'admin.a@embudo.mx'),
  ('00000000-0000-4000-8000-0000000021b1', 'admin.b@embudo.mx'),
  ('00000000-0000-4000-8000-0000000021c1', 'super@embudo.mx');

-- Base: lo que ya había antes del dataset (otras suites corren en su propia
-- transacción, así que esto suele ser 0, pero no se asume).
select pg_temp.logout();
update public.profiles set is_superadmin = true
where id = '00000000-0000-4000-8000-0000000021c1';
select pg_temp.login('00000000-0000-4000-8000-0000000021c1');
select set_config('vars.base',
  public.platform_funnel(now() - interval '1 day', now() + interval '1 day')::text, true);

-- Dataset: dos clínicas nuevas; la A pública con reserva en línea y pagando
-- por PayPal el plan mensual; la B se queda en prueba.
select pg_temp.login('00000000-0000-4000-8000-0000000021a1');
select set_config('vars.orgA', public.create_organization_with_owner('Embudo Org A')::text, true);
select set_config('vars.clinicA',
  public.create_clinic_with_admin(current_setting('vars.orgA')::uuid, 'Embudo Clínica A')::text, true);
select pg_temp.login('00000000-0000-4000-8000-0000000021b1');
select set_config('vars.orgB', public.create_organization_with_owner('Embudo Org B')::text, true);
select set_config('vars.clinicB',
  public.create_clinic_with_admin(current_setting('vars.orgB')::uuid, 'Embudo Clínica B')::text, true);

select pg_temp.logout();
update public.clinics set is_public = true, accepts_online_booking = true
where id = current_setting('vars.clinicA')::uuid;
update public.subscriptions
set status = 'active', payment_provider = 'paypal', paypal_subscription_id = 'I-EMBUDO1',
    current_period_start = now(), current_period_end = now() + interval '30 days'
where clinic_id = current_setting('vars.clinicA')::uuid;

-- ----------------------------------------------------------------------------
-- Acceso
-- ----------------------------------------------------------------------------
select pg_temp.login('00000000-0000-4000-8000-0000000021a1');
select throws_ok(
  $$select public.platform_funnel(now() - interval '30 days', now())$$,
  '42501', null,
  'embudo 1: un administrador de clínica NO consulta el embudo de la plataforma'
);

select pg_temp.login('00000000-0000-4000-8000-0000000021c1');
select throws_ok(
  $$select public.platform_funnel(now(), now() - interval '1 day')$$,
  '22023', null,
  'embudo 2: rango invertido se rechaza'
);

-- ----------------------------------------------------------------------------
-- Conteos del periodo (delta contra la base)
-- ----------------------------------------------------------------------------
select set_config('vars.hoy',
  public.platform_funnel(now() - interval '1 day', now() + interval '1 day')::text, true);

select is(
  (current_setting('vars.hoy')::jsonb ->> 'cuentas_nuevas')::int
    - (current_setting('vars.base')::jsonb ->> 'cuentas_nuevas')::int,
  0, 'embudo 3: las cuentas del dataset ya estaban en la base (creadas antes)'
);
select is(
  (current_setting('vars.hoy')::jsonb ->> 'clinicas_creadas')::int
    - (current_setting('vars.base')::jsonb ->> 'clinicas_creadas')::int,
  2, 'embudo 4: cuenta las dos clínicas creadas en el periodo'
);
select is(
  (current_setting('vars.hoy')::jsonb ->> 'clinicas_con_reserva')::int
    - (current_setting('vars.base')::jsonb ->> 'clinicas_con_reserva')::int,
  1, 'embudo 5: solo la clínica pública con reserva en línea cuenta en esa etapa'
);

-- ----------------------------------------------------------------------------
-- Membresías (foto actual)
-- ----------------------------------------------------------------------------
select is(
  (current_setting('vars.hoy')::jsonb -> 'membresias' ->> 'pagando_paypal')::int
    - (current_setting('vars.base')::jsonb -> 'membresias' ->> 'pagando_paypal')::int,
  1, 'embudo 6: la clínica que paga por PayPal aparece como pagando con PayPal'
);
select is(
  (current_setting('vars.hoy')::jsonb -> 'membresias' ->> 'ingreso_mensual_cents')::int
    - (current_setting('vars.base')::jsonb -> 'membresias' ->> 'ingreso_mensual_cents')::int,
  59900, 'embudo 7: el ingreso mensual suma el precio del plan Profesional mensual'
);
select is(
  (current_setting('vars.hoy')::jsonb -> 'membresias' ->> 'en_prueba')::int
    - (current_setting('vars.base')::jsonb -> 'membresias' ->> 'en_prueba')::int,
  1, 'embudo 8: la clínica B sigue en prueba'
);

select * from finish();
rollback;
