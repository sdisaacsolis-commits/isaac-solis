// Webhook de Mercado Pago (Edge Function, Deno).
//
// Única pluma de Mercado Pago sobre `public.subscriptions` (service_role).
// Dos capas de confianza:
//  1. Firma: el header `x-signature` (`ts=…,v1=…`) es un HMAC-SHA256, con la
//     clave secreta del webhook, del manifiesto
//     `id:<data.id>;request-id:<x-request-id>;ts:<ts>;` (comparación en tiempo
//     constante). Sin firma válida → 400.
//  2. Fuente: nunca se confía en el cuerpo del aviso; con la firma válida se
//     consulta la suscripción a la API de Mercado Pago con nuestro Access
//     Token y solo se actúa sobre lo que responde.
// Detrás del flag `COBRO_ACTIVO` (mismo criterio que los otros webhooks):
//   authorized → active · paused → past_due · cancelled → canceled
//   pending (aún sin medio de pago) → sin cambios
// La clínica y el plan llegan en `external_reference` (`clinicId:planCode`).

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const COBRO_ACTIVO = (Deno.env.get("COBRO_ACTIVO") ?? "false") === "true";
const API = "https://api.mercadopago.com";

interface Config {
  supabaseUrl: string;
  serviceRoleKey: string;
  accessToken: string;
  webhookSecret: string;
}

function leerConfig(): Config | null {
  const accessToken = Deno.env.get("MERCADOPAGO_ACCESS_TOKEN") ?? "";
  const webhookSecret = Deno.env.get("MERCADOPAGO_WEBHOOK_SECRET") ?? "";
  if (accessToken.length === 0 || webhookSecret.length === 0) return null;
  return {
    supabaseUrl: Deno.env.get("SUPABASE_URL") ?? "",
    serviceRoleKey: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    accessToken,
    webhookSecret,
  };
}

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function resumirError(error: unknown): string {
  if (error instanceof Error) return error.message.slice(0, 200);
  return String(error).slice(0, 200);
}

function comoObjeto(valor: unknown): Record<string, unknown> {
  return valor !== null && typeof valor === "object" ? valor as Record<string, unknown> : {};
}

function cadena(fuente: Record<string, unknown>, clave: string): string | null {
  const valor = fuente[clave];
  if (typeof valor === "number") return String(valor);
  return typeof valor === "string" && valor.length > 0 ? valor : null;
}

// --- Firma -----------------------------------------------------------------

function aHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function comparacionConstante(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function verificarFirma(
  secreto: string,
  firmaHeader: string | null,
  requestId: string | null,
  dataId: string,
): Promise<boolean> {
  if (firmaHeader === null) return false;
  let ts: string | null = null;
  let v1: string | null = null;
  for (const parte of firmaHeader.split(",")) {
    const [clave, valor] = parte.split("=", 2).map((x) => x.trim());
    if (clave === "ts" && valor) ts = valor;
    if (clave === "v1" && valor) v1 = valor;
  }
  if (ts === null || v1 === null) return false;

  // Mercado Pago firma el id en minúsculas cuando es alfanumérico.
  let manifiesto = `id:${dataId.toLowerCase()};`;
  if (requestId !== null && requestId.length > 0) manifiesto += `request-id:${requestId};`;
  manifiesto += `ts:${ts};`;

  const clave = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secreto),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const calculada = aHex(
    await crypto.subtle.sign("HMAC", clave, new TextEncoder().encode(manifiesto)),
  );
  return comparacionConstante(calculada, v1.toLowerCase());
}

// --- Mapeo y actualización --------------------------------------------------

type EstadoPropio = "active" | "past_due" | "canceled";

function mapearEstado(estado: string): EstadoPropio | null {
  switch (estado) {
    case "authorized":
      return "active";
    case "paused":
      return "past_due";
    case "cancelled":
      return "canceled";
    default:
      return null; // pending: la clínica aún no completa el pago.
  }
}

async function consultar(cfg: Config, ruta: string): Promise<Record<string, unknown> | null> {
  const respuesta = await fetch(`${API}${ruta}`, {
    headers: { authorization: `Bearer ${cfg.accessToken}` },
  });
  if (!respuesta.ok) {
    console.error(
      `[webhook] Mercado Pago respondió HTTP ${respuesta.status} en ${ruta.split("/")[1]}`,
    );
    return null;
  }
  return comoObjeto(await respuesta.json());
}

async function sincronizarPreapproval(
  cfg: Config,
  supabase: SupabaseClient | null,
  preapprovalId: string,
): Promise<void> {
  const pre = await consultar(cfg, `/preapproval/${encodeURIComponent(preapprovalId)}`);
  if (pre === null) return;
  const estado = mapearEstado(cadena(pre, "status") ?? "");
  if (estado === null) {
    console.log(`[webhook] preapproval ${preapprovalId} sin cambio de estado (pendiente)`);
    return;
  }
  if (!COBRO_ACTIVO || supabase === null) {
    console.log(
      `[scaffold] suscripción Mercado Pago ${preapprovalId} → ${estado} (mutación desactivada: COBRO_ACTIVO=false)`,
    );
    return;
  }

  const [clinicId, planCode] = (cadena(pre, "external_reference") ?? "").split(":", 2);
  const cambios: Record<string, unknown> = {
    status: estado,
    payment_provider: "mercadopago",
    mercadopago_preapproval_id: preapprovalId,
  };
  const siguienteCobro = cadena(pre, "next_payment_date");
  if (siguienteCobro !== null) cambios.current_period_end = siguienteCobro;
  if (estado === "active") cambios.current_period_start = new Date().toISOString();

  if (planCode) {
    const { data: plan, error: errorPlan } = await supabase
      .from("plans")
      .select("id")
      .eq("code", planCode)
      .maybeSingle();
    if (errorPlan) throw new Error(`no se pudo resolver el plan: ${errorPlan.message}`);
    if (plan !== null) cambios.plan_id = plan.id;
  }

  const consulta = supabase.from("subscriptions").update(cambios, { count: "exact" });
  const { error, count } = clinicId
    ? await consulta.eq("clinic_id", clinicId)
    : await consulta.eq("mercadopago_preapproval_id", preapprovalId);
  if (error) throw new Error(`no se pudo actualizar la suscripción: ${error.message}`);
  if (count === 0) console.warn(`[webhook] preapproval ${preapprovalId} sin fila destino`);
}

// --- Servidor HTTP ----------------------------------------------------------

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== "POST") return jsonResponse({ error: "método no permitido" }, 405);

  const cfg = leerConfig();
  if (cfg === null) {
    console.error("Faltan MERCADOPAGO_ACCESS_TOKEN/MERCADOPAGO_WEBHOOK_SECRET; se rechaza.");
    return jsonResponse({ error: "servidor mal configurado" }, 500);
  }

  const url = new URL(req.url);
  let cuerpo: Record<string, unknown> = {};
  try {
    cuerpo = comoObjeto(await req.json());
  } catch {
    cuerpo = {};
  }
  const tipo = url.searchParams.get("type") ?? cadena(cuerpo, "type") ?? "";
  const dataId = url.searchParams.get("data.id") ?? cadena(comoObjeto(cuerpo["data"]), "id");
  if (dataId === null || tipo.length === 0) {
    return jsonResponse({ error: "aviso inválido" }, 400);
  }

  let firmaValida = false;
  try {
    firmaValida = await verificarFirma(
      cfg.webhookSecret,
      req.headers.get("x-signature"),
      req.headers.get("x-request-id"),
      dataId,
    );
  } catch (error) {
    console.error(`Error al verificar la firma: ${resumirError(error)}`);
  }
  if (!firmaValida) return jsonResponse({ error: "firma inválida" }, 400);

  let supabase: SupabaseClient | null = null;
  if (COBRO_ACTIVO && cfg.supabaseUrl.length > 0 && cfg.serviceRoleKey.length > 0) {
    supabase = createClient(cfg.supabaseUrl, cfg.serviceRoleKey, {
      auth: { persistSession: false },
    });
  }

  try {
    if (tipo === "subscription_preapproval") {
      await sincronizarPreapproval(cfg, supabase, dataId);
    } else if (tipo === "subscription_authorized_payment") {
      const pago = await consultar(cfg, `/authorized_payments/${encodeURIComponent(dataId)}`);
      const preapprovalId = pago === null ? null : cadena(pago, "preapproval_id");
      if (preapprovalId !== null) await sincronizarPreapproval(cfg, supabase, preapprovalId);
    } else {
      console.log(`[webhook] aviso ${tipo} sin handler; sin acción`);
    }
    return jsonResponse({ received: true }, 200);
  } catch (error) {
    console.error(`Error al procesar el aviso ${tipo}: ${resumirError(error)}`);
    return jsonResponse({ received: true, warning: "el aviso se aceptó pero falló" }, 200);
  }
});
