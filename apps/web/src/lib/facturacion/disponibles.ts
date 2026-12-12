import "server-only";

import type { ProveedorPago } from "@dogtoralia/validation";

import { env } from "@/env";

/**
 * Métodos de pago que pueden ofrecerse HOY: solo los que tienen sus llaves en
 * el servidor. Así un proveedor aparece en el panel en cuanto se cargan sus
 * variables, y nunca se muestra un botón que fallaría.
 */
export function proveedoresDisponibles(): ProveedorPago[] {
  const disponibles: ProveedorPago[] = [];
  if (env.STRIPE_SECRET_KEY !== undefined) disponibles.push("stripe");
  if (env.PAYPAL_CLIENT_ID !== undefined && env.PAYPAL_CLIENT_SECRET !== undefined) {
    disponibles.push("paypal");
  }
  if (env.MERCADOPAGO_ACCESS_TOKEN !== undefined) disponibles.push("mercadopago");
  return disponibles;
}
