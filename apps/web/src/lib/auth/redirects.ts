import { safeInternalPathSchema } from "@dogtoralia/validation";

export const DESTINO_POR_DEFECTO = "/app/inicio";
export const DESTINO_ONBOARDING = "/app/onboarding";

/**
 * Resuelve el parámetro `next` a un destino seguro: solo rutas relativas de
 * esta aplicación. Cualquier valor manipulado (host externo, esquema,
 * backslash) cae al destino por defecto — evita open redirects.
 */
export function resolveSafeNext(next: string | null | undefined, fallback = DESTINO_POR_DEFECTO) {
  if (!next) return fallback;
  const parsed = safeInternalPathSchema.safeParse(next);
  return parsed.success ? parsed.data : fallback;
}

/**
 * Destino tras confirmar un enlace de Supabase Auth. Las plantillas de correo
 * pasan en `next` el `RedirectTo` de Supabase, que es una URL ABSOLUTA de esta
 * misma app (p. ej. `https://dogtoralia.mx/confirmar?next=%2Finvitaciones%2Fx`).
 * Solo se acepta si su origen es exactamente `origenApp`; de ahí se toma su
 * propio `next` (si apunta a /confirmar) o su ruta. Todo lo demás pasa por
 * `resolveSafeNext`, así que ningún host externo sobrevive.
 */
export function resolveConfirmNext(
  next: string | null | undefined,
  origenApp: string,
  fallback = DESTINO_POR_DEFECTO,
) {
  if (!next) return fallback;
  if (next.startsWith("/")) return resolveSafeNext(next, fallback);

  let url: URL;
  let origen: string;
  try {
    url = new URL(next);
    origen = new URL(origenApp).origin;
  } catch {
    return fallback;
  }
  if (url.origin !== origen) return fallback;
  if (url.pathname === "/confirmar") return resolveSafeNext(url.searchParams.get("next"), fallback);
  return resolveSafeNext(`${url.pathname}${url.search}`, fallback);
}
