-- ============================================================================
-- pgTAP 22 — Correo pidiendo reseña al completar una cita
-- ============================================================================
-- Al completarse una cita se encola un `review_request` en el outbox, 2 horas
-- después, solo si la reseña es posible: clínica pública y propietario con
-- cuenta del portal vinculada. Sin datos clínicos en el payload.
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
end; $$;
create function pg_temp.logout() returns void language plpgsql as $$
begin
  perform set_config('role', 'none', true);
  perform set_config('request.jwt.claims', '', true);
end; $$;
create function pg_temp.anon() returns void language plpgsql as $$
begin
  perform set_config('role', 'none', true);
  perform set_config('request.jwt.claims', '', true);
  perform set_config('role', 'anon', true);
end; $$;

-- Fixtures --------------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000022a1', 'duena.a@resena22.mx'),
  ('00000000-0000-4000-8000-0000000022a4', 'vet.a@resena22.mx'),
  ('00000000-0000-4000-8000-0000000022a5', 'recepcion.a@resena22.mx'),
  ('00000000-0000-4000-8000-0000000022b1', 'dueno.b@resena22.mx'),
  ('00000000-0000-4000-8000-0000000022c1', 'propietario.laura@resena22.mx'),
  ('00000000-0000-4000-8000-0000000022c2', 'ajeno@resena22.mx');

select pg_temp.login('00000000-0000-4000-8000-0000000022a1');
select set_config('vars.org_a',
  public.create_organization_with_owner('Veterinaria Luna')::text, true);
select set_config('vars.clinic_a1', public.create_clinic_with_admin(
  current_setting('vars.org_a')::uuid, 'Clínica Luna Centro')::text, true);
select pg_temp.login('00000000-0000-4000-8000-0000000022b1');
select set_config('vars.org_b',
  public.create_organization_with_owner('Veterinaria Sol')::text, true);

select pg_temp.logout();
insert into public.organization_members (organization_id, user_id, role, status, joined_at, created_by)
select current_setting('vars.org_a')::uuid, u.id, 'member', 'active', now(),
       '00000000-0000-4000-8000-0000000022a1'
from (values ('00000000-0000-4000-8000-0000000022a4'::uuid),
             ('00000000-0000-4000-8000-0000000022a5'::uuid)) as u (id);
insert into public.clinic_members (clinic_id, user_id, role, status, professional_license, joined_at, created_by)
values
  (current_setting('vars.clinic_a1')::uuid, '00000000-0000-4000-8000-0000000022a4',
   'veterinarian', 'active', 'CED-1234567', now(), '00000000-0000-4000-8000-0000000022a1'),
  (current_setting('vars.clinic_a1')::uuid, '00000000-0000-4000-8000-0000000022a5',
   'receptionist', 'active', null, now(), '00000000-0000-4000-8000-0000000022a1');
select set_config('vars.vet1',
  (select id::text from public.clinic_members
   where clinic_id = current_setting('vars.clinic_a1')::uuid
     and user_id = '00000000-0000-4000-8000-0000000022a4'), true);
update public.clinics set slug = 'clinica-luna-resena22', is_public = true,
  accepts_online_booking = true, city = 'Ciudad de México'
where id = current_setting('vars.clinic_a1')::uuid;

-- Servicio, horario, propietario (vinculado a cuenta), mascota, cita COMPLETADA.
select pg_temp.login('00000000-0000-4000-8000-0000000022a1');
select set_config('vars.svc', public.create_clinic_service(
  current_setting('vars.clinic_a1')::uuid, 'Consulta general', 'consultation',
  30::smallint, 45000, null, 0::smallint, 0::smallint, true,
  array[current_setting('vars.vet1')::uuid])::text, true);
select public.configure_veterinarian_schedule(
  current_setting('vars.clinic_a1')::uuid, current_setting('vars.vet1')::uuid,
  '[{"weekday":1,"start_time":"08:00","end_time":"20:00"}]'::jsonb);
select pg_temp.login('00000000-0000-4000-8000-0000000022a5');
select set_config('vars.owner', public.register_owner_with_clinic(
  current_setting('vars.clinic_a1')::uuid, 'Laura', 'Ramírez',
  'propietario.laura@resena22.mx', '+525511112222')::text, true);
select set_config('vars.pet', public.register_pet_with_relationships(
  current_setting('vars.clinic_a1')::uuid, current_setting('vars.owner')::uuid,
  'Firulais', 'dog')::text, true);
select set_config('vars.cita', public.book_appointment(
  current_setting('vars.clinic_a1')::uuid, current_setting('vars.pet')::uuid,
  current_setting('vars.owner')::uuid, current_setting('vars.vet1')::uuid,
  array[current_setting('vars.svc')::uuid], '2027-03-01 10:00-06', 'staff',
  'Revisión anual')::text, true);
-- Segunda cita NO completada (confirmada) para probar el rechazo.
select set_config('vars.cita2', public.book_appointment(
  current_setting('vars.clinic_a1')::uuid, current_setting('vars.pet')::uuid,
  current_setting('vars.owner')::uuid, current_setting('vars.vet1')::uuid,
  array[current_setting('vars.svc')::uuid], '2027-03-08 10:00-06', 'staff',
  'Seguimiento')::text, true);
-- El propietario YA tiene cuenta del portal vinculada antes de completar.
select pg_temp.logout();
update public.pet_owners set user_id = '00000000-0000-4000-8000-0000000022c1'
where id = current_setting('vars.owner')::uuid;

-- El veterinario atiende y completa la primera cita.
select pg_temp.login('00000000-0000-4000-8000-0000000022a4');
select public.transition_appointment_status(current_setting('vars.cita')::uuid, 'checked_in');
select public.transition_appointment_status(current_setting('vars.cita')::uuid, 'in_progress');
select public.transition_appointment_status(current_setting('vars.cita')::uuid, 'completed');

select pg_temp.logout();
select is(
  (select count(*)::int from public.appointment_notifications
   where appointment_id = current_setting('vars.cita')::uuid and type = 'review_request'),
  1, 'resena 1: completar la cita encola un correo pidiendo reseña'
);
select ok(
  (select scheduled_for between now() + interval '119 minutes' and now() + interval '121 minutes'
   from public.appointment_notifications
   where appointment_id = current_setting('vars.cita')::uuid and type = 'review_request'),
  'resena 2: el correo sale 2 horas después de completar'
);
select is(
  (select recipient_email from public.appointment_notifications
   where appointment_id = current_setting('vars.cita')::uuid and type = 'review_request'),
  'propietario.laura@resena22.mx', 'resena 3: va al correo del propietario'
);
select ok(
  (select not (payload ? 'reason') and payload ? 'clinic_name' and payload ? 'pet_name'
   from public.appointment_notifications
   where appointment_id = current_setting('vars.cita')::uuid and type = 'review_request'),
  'resena 4: el payload lleva clínica y mascota, sin el motivo clínico de la cita'
);

-- Clínica que deja de ser pública: completar ya no pide reseña.
update public.clinics set is_public = false
where id = current_setting('vars.clinic_a1')::uuid;
select pg_temp.login('00000000-0000-4000-8000-0000000022a4');
select public.transition_appointment_status(current_setting('vars.cita2')::uuid, 'checked_in');
select public.transition_appointment_status(current_setting('vars.cita2')::uuid, 'in_progress');
select public.transition_appointment_status(current_setting('vars.cita2')::uuid, 'completed');
select pg_temp.logout();
select is(
  (select count(*)::int from public.appointment_notifications
   where appointment_id = current_setting('vars.cita2')::uuid and type = 'review_request'),
  0, 'resena 5: si la clínica no es pública no se pide reseña'
);

select * from finish();
rollback;
