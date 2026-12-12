# ADR 0007 — Mercado Pago como tercer proveedor de pagos

- **Fecha**: 2026-12-12
- **Estado**: aceptada

## Contexto

El propietario pidió que las clínicas también puedan pagar la membresía con **Mercado Pago**
(cuenta de AniMALL), junto a tarjeta (Stripe) y PayPal. La interfaz `ProveedorDePagos`
(ARCHITECTURE.md §6.1) ya separa el dominio de cada proveedor.

## Decisiones

1. **Suscripción sin plan (`POST /preapproval`, estado `pending`).** Mercado Pago devuelve
   `init_point`, el checkout donde la clínica elige su medio de pago. No hay catálogo que dar
   de alta: el monto y la periodicidad viajan en cada suscripción (`auto_recurring`: cada 1
   mes, o cada 12 meses para el anual). `payer_email` es obligatorio; se usa el correo de quien
   contrata. `external_reference` lleva `clinicId:planCode`.
2. **IVA incluido en el monto.** Mercado Pago cobra exactamente `transaction_amount` y su
   documentación no menciona impuestos, así que el cobro es el total con IVA (16 %): $694.84 al
   mes o $6,948.40 al año, más $462.84/$4,628.40 por veterinario adicional. En Stripe y PayPal
   el IVA se suma aparte (exclusivo); el precio sin IVA es el mismo en los tres.
3. **Webhook con dos capas de confianza.** `mercadopago-webhook` verifica la firma
   `x-signature` (HMAC-SHA256 del manifiesto `id:<data.id>;request-id:<x-request-id>;ts:<ts>;`
   con la clave secreta del webhook) y, aun con firma válida, **consulta la suscripción a la
   API de Mercado Pago** con el Access Token y solo actúa sobre esa respuesta. Mapeo:
   `authorized`→`active`, `paused`→`past_due`, `cancelled`→`canceled`; `pending` no cambia
   nada. `subscription_authorized_payment` resuelve su `preapproval_id` y sincroniza el
   periodo (`next_payment_date`). Mismo flag `COBRO_ACTIVO`.
4. **Esquema**: `payment_provider` admite `mercadopago` y se agrega
   `mercadopago_preapproval_id` (único parcial). Migración `20261212500003`.

## Consecuencias

- Tres botones de pago por plan en `/app/facturacion`; el estado converge en la misma fila.
- La plantilla exacta de la firma no se pudo confirmar textualmente en la documentación al
  momento de escribir esto: si no coincidiera, el webhook rechaza los avisos (falla segura) y
  se ve en sus logs. Verificar con el simulador de webhooks de Mercado Pago antes de activar el
  cobro.
- Cambiar el monto de una suscripción ya creada (p. ej. al sumar veterinarios) se hace en
  Mercado Pago — pendiente de automatizar **[Propuesta]**.
