-- ============================================================================
-- Mercado Pago como tercer proveedor de pagos
-- ============================================================================
-- Igual criterio que PayPal (Fase 14): la membresía se paga con el proveedor
-- que elija la clínica y el estado converge en la misma fila. El webhook
-- `mercadopago-webhook` (service_role) es la única pluma de Mercado Pago sobre
-- `subscriptions`; ningún dato de pago toca nuestra base.
-- ============================================================================

alter table public.subscriptions
  drop constraint subscriptions_payment_provider_valido,
  add constraint subscriptions_payment_provider_valido
    check (payment_provider in ('stripe', 'paypal', 'mercadopago')),
  add column mercadopago_preapproval_id text;

comment on column public.subscriptions.payment_provider is
  'Proveedor que cobra esta suscripción (stripe|paypal|mercadopago); null hasta el primer checkout.';
comment on column public.subscriptions.mercadopago_preapproval_id is
  'Identificador de la suscripción (preapproval) en Mercado Pago; lo escribe el webhook.';

create unique index subscriptions_mercadopago_preapproval_id_key
  on public.subscriptions (mercadopago_preapproval_id)
  where mercadopago_preapproval_id is not null;
