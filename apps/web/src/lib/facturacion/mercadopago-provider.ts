import "server-only";

import type { PlanCode } from "@dogtoralia/validation";

import { env } from "@/env";
import { logOperational } from "@/lib/log";

import type { ParametrosCheckout, ProveedorDePagos, SesionDeCobro } from "./types";

/**
 * Proveedor Mercado Pago detrás de la interfaz `ProveedorDePagos` (18b), por
 * la API REST de suscripciones (`/preapproval`) con `fetch`, sin SDK. Se crea
 * una suscripción SIN plan en estado `pending`: Mercado Pago devuelve
 * `init_point`, donde la clínica elige su medio de pago. La referencia externa
 * lleva `clinicId:planCode` para que el webhook vincule la fila correcta.
 *
 * IVA: Mercado Pago cobra exactamente `transaction_amount` (no suma impuestos),
 * así que se cobra el total con IVA (16 %) incluido. El anual se cobra cada 12
 * meses. Los veterinarios adicionales se suman al monto de cada cobro.
 */

const API = "https://api.mercadopago.com";
const IVA = 0.16;

/** Centavos MXN sin IVA de cada plan y su veterinario adicional (espejo de la BD). */
const PRECIOS_CENTAVOS: Record<PlanCode, { base: number; vetAdicional: number; meses: number }> = {
  profesional: { base: 59900, vetAdicional: 39900, meses: 1 },
  profesional_anual: { base: 599000, vetAdicional: 399000, meses: 12 },
};

const MOTIVO: Record<PlanCode, string> = {
  profesional: "Dogtoralia — Membresía Profesional mensual",
  profesional_anual: "Dogtoralia — Membresía Profesional anual",
};

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/** Total con IVA en pesos, redondeado a centavos (p. ej. 59900 → 694.84). */
export function montoConIva(centavosSinIva: number): number {
  return Math.round(centavosSinIva * (1 + IVA)) / 100;
}

export const proveedorMercadoPago: ProveedorDePagos = {
  async crearSesionCheckout(params: ParametrosCheckout): Promise<SesionDeCobro> {
    const token = env.MERCADOPAGO_ACCESS_TOKEN;
    if (token === undefined) {
      throw new Error("FACTURACION_NO_CONFIGURADA: falta MERCADOPAGO_ACCESS_TOKEN en el servidor.");
    }
    if (params.correoCliente === null) {
      // Mercado Pago exige el correo del pagador en suscripciones sin plan.
      throw new Error("CHECKOUT_FALLIDO: Mercado Pago requiere el correo de quien contrata.");
    }

    const precios = PRECIOS_CENTAVOS[params.planCode];
    const totalSinIva = precios.base + precios.vetAdicional * params.veterinariosAdicionales;

    const respuesta = await fetch(`${API}/preapproval`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        reason: MOTIVO[params.planCode],
        external_reference: `${params.clinicId}:${params.planCode}`,
        payer_email: params.correoCliente,
        back_url: params.urlExito,
        status: "pending",
        auto_recurring: {
          frequency: precios.meses,
          frequency_type: "months",
          transaction_amount: montoConIva(totalSinIva),
          currency_id: "MXN",
        },
      }),
      cache: "no-store",
    });
    const cuerpo: unknown = await respuesta.json();
    if (!respuesta.ok) {
      const mensaje =
        esObjeto(cuerpo) && typeof cuerpo["message"] === "string"
          ? cuerpo["message"]
          : `HTTP ${respuesta.status}`;
      throw new Error(`CHECKOUT_FALLIDO: Mercado Pago respondió con error (${mensaje}).`);
    }
    const url =
      esObjeto(cuerpo) && typeof cuerpo["init_point"] === "string" ? cuerpo["init_point"] : null;
    if (url === null) {
      logOperational("facturacion.mercadopago_sin_init_point", { plan: params.planCode });
      throw new Error("CHECKOUT_FALLIDO: Mercado Pago no devolvió la URL del checkout.");
    }
    return { url };
  },
};
