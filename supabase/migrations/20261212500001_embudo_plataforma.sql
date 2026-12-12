-- ============================================================================
-- Embudo de la plataforma (panel de superadmin)
-- ============================================================================
-- Mide, con datos que la plataforma ya guarda, cada paso entre que alguien se
-- registra y una clínica paga: cuentas → clínicas → públicas → con reserva en
-- línea → reservas → citas completadas → reseñas. Más una foto actual de las
-- membresías (prueba, pagando por proveedor, pago pendiente) y el ingreso
-- mensual recurrente. Sin cookies ni terceros: no cambia el aviso de
-- privacidad. Solo agregados, nunca datos personales. Solo superadmin.
-- ============================================================================

create or replace function public.platform_funnel(p_desde timestamptz, p_hasta timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if not public.current_user_is_superadmin() then
    raise exception 'PERMISO_DENEGADO: solo un superadministrador consulta la plataforma.'
      using errcode = '42501';
  end if;
  if p_desde is null or p_hasta is null or p_desde > p_hasta then
    raise exception 'RANGO_INVALIDO: la fecha inicial no puede ser posterior a la final.'
      using errcode = '22023';
  end if;

  select jsonb_build_object(
    -- Etapas del periodo [p_desde, p_hasta)
    'cuentas_nuevas', (
      select count(*) from auth.users
      where created_at >= p_desde and created_at < p_hasta
    ),
    'clinicas_creadas', (
      select count(*) from public.clinics
      where deleted_at is null and created_at >= p_desde and created_at < p_hasta
    ),
    'clinicas_publicas', (
      select count(*) from public.clinics
      where deleted_at is null and is_public
        and created_at >= p_desde and created_at < p_hasta
    ),
    'clinicas_con_reserva', (
      select count(*) from public.clinics
      where deleted_at is null and is_public and accepts_online_booking
        and created_at >= p_desde and created_at < p_hasta
    ),
    'reservas_en_linea', (
      select count(*) from public.public_booking_requests
      where created_at >= p_desde and created_at < p_hasta
    ),
    'citas_completadas', (
      select count(*) from public.appointments
      where status = 'completed'
        and scheduled_start >= p_desde and scheduled_start < p_hasta
    ),
    'resenas', (
      select count(*) from public.reviews
      where status = 'published' and created_at >= p_desde and created_at < p_hasta
    ),
    -- Foto actual (no depende del periodo): hoy cuántas clínicas
    -- tienen reserva en línea activa en total.
    'clinicas_con_reserva_hoy', (
      select count(*) from public.clinics
      where deleted_at is null and is_public and accepts_online_booking
    ),
    -- Foto actual de las membresías.
    'membresias', (
      select jsonb_build_object(
        'en_prueba', count(*) filter (where s.status = 'trialing'),
        'pagando', count(*) filter (
          where s.status = 'active' and s.payment_provider is not null),
        'pagando_paypal', count(*) filter (
          where s.status = 'active' and s.payment_provider = 'paypal'),
        'pagando_tarjeta', count(*) filter (
          where s.status = 'active' and s.payment_provider = 'stripe'),
        'pago_pendiente', count(*) filter (where s.status = 'past_due'),
        'canceladas', count(*) filter (where s.status = 'canceled'),
        'beta', count(*) filter (where p.code = 'beta'),
        -- Ingreso mensual recurrente (centavos MXN, sin IVA): precio base de
        -- las que pagan, el anual prorrateado a 12 meses. No incluye
        -- veterinarios adicionales (ese monto vive en el proveedor de pago).
        'ingreso_mensual_cents', coalesce(sum(
          case when p.billing_interval = 'year' then p.price_cents / 12
               else p.price_cents end
        ) filter (where s.status = 'active' and s.payment_provider is not null), 0)
      )
      from public.subscriptions s
      join public.plans p on p.id = s.plan_id
    )
  )
  into v_result;

  return v_result;
end;
$$;

revoke all on function public.platform_funnel(timestamptz, timestamptz) from public, anon;
grant execute on function public.platform_funnel(timestamptz, timestamptz)
  to authenticated, service_role;
