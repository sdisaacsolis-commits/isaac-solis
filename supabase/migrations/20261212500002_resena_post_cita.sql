-- ============================================================================
-- Correo pidiendo reseña después de una cita completada
-- ============================================================================
-- Las reseñas verificadas (Fase 8.1) existen, pero el propietario tiene que
-- entrar a su portal por iniciativa propia. Al completarse una cita se encola,
-- en el mismo outbox de notificaciones (reintentos + idempotencia), un correo
-- que lo invita a opinar 2 horas después. Solo cuando la reseña es posible:
-- clínica pública y propietario con cuenta del portal vinculada (submit_review
-- exige pet_owners.user_id = auth.uid()). Sin datos clínicos en el payload.
-- ============================================================================

alter type public.appointment_notification_type add value if not exists 'review_request';

create or replace function public.enqueue_review_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner public.pet_owners%rowtype;
  v_clinic public.clinics%rowtype;
  v_pet_name text;
begin
  select * into v_owner from public.pet_owners o where o.id = new.owner_id;
  select * into v_clinic from public.clinics c where c.id = new.clinic_id;
  if v_owner.email is null or v_owner.user_id is null
     or not coalesce(v_clinic.is_public, false) then
    return new;
  end if;
  select p.name into v_pet_name from public.pets p where p.id = new.pet_id;

  insert into public.appointment_notifications
    (organization_id, clinic_id, appointment_id, type, channel,
     recipient_name, recipient_email, payload, scheduled_for, idempotency_key)
  values
    (new.organization_id, new.clinic_id, new.id, 'review_request', 'email',
     v_owner.display_name, v_owner.email,
     jsonb_build_object(
       'folio', new.folio,
       'clinic_name', v_clinic.name,
       'clinic_timezone', v_clinic.timezone,
       'pet_name', v_pet_name,
       'scheduled_start', new.scheduled_start
     ),
     now() + interval '2 hours',
     format('%s:review_request', new.id))
  on conflict (idempotency_key) do nothing;
  return new;
end;
$$;

revoke all on function public.enqueue_review_request() from public, anon, authenticated;

create trigger appointments_solicitar_resena
  after update of status on public.appointments
  for each row
  when (new.status = 'completed' and old.status is distinct from 'completed')
  execute function public.enqueue_review_request();
