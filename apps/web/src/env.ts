import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

/**
 * Validación de variables de entorno (CLAUDE.md §1-2).
 *
 * - Las variables `server` solo existen en el servidor: si un componente de cliente
 *   intenta leerlas, `@t3-oss/env-nextjs` lanza un error en tiempo de ejecución.
 *   Esto protege contra el uso accidental de secretos en el navegador.
 * - Las variables `client` deben llevar el prefijo `NEXT_PUBLIC_` (verificado por tipo).
 * - En la Fase 1 casi todas son opcionales porque aún no se consumen; al integrarlas
 *   (Fase 2+) se vuelven obligatorias aquí y el build falla si faltan.
 */
export const env = createEnv({
  server: {
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
    SUPABASE_DB_URL: z.string().url().optional(),
    RESEND_API_KEY: z.string().min(1).optional(),
    EMAIL_FROM: z.string().min(1).optional(),
    EMAIL_REPLY_TO: z.string().email().optional(),
    // "resend" envía correos reales; "dev" solo registra una versión redactada.
    EMAIL_MODE: z.enum(["resend", "dev"]).default("dev"),
    // Llave secreta de Stripe (sk_…): SOLO servidor, para crear sesiones de
    // Checkout. El webhook vive en una Edge Function con su propio secreto.
    STRIPE_SECRET_KEY: z.string().min(1).optional(),
    // PayPal (cuenta Business): credenciales REST de la app, SOLO servidor,
    // para crear suscripciones. "live" cobra de verdad; "sandbox" para pruebas.
    PAYPAL_CLIENT_ID: z.string().min(1).optional(),
    PAYPAL_CLIENT_SECRET: z.string().min(1).optional(),
    PAYPAL_MODE: z.enum(["live", "sandbox"]).default("live"),
    // Mercado Pago: Access Token de producción (APP_USR-…), SOLO servidor,
    // para crear suscripciones (preapproval).
    MERCADOPAGO_ACCESS_TOKEN: z.string().min(1).optional(),
    // Secreto para el procesador programado de recordatorios (Edge Function /
    // cron; reservado, ver docs/appointments/notifications.md). Sin valor, el
    // outbox se procesa de forma oportunista desde el panel.
    CRON_SECRET: z.string().min(16).optional(),
    // Duración (segundos) de las URLs firmadas de fotografías de mascotas.
    PET_PHOTO_SIGNED_URL_SECONDS: z.coerce.number().int().min(30).max(3600).default(300),
    // Tamaño máximo (MB) de archivos clínicos adjuntos (bucket clinical-files).
    CLINICAL_FILE_MAX_MB: z.coerce.number().int().min(1).max(50).default(10),
    // Duración (segundos) de las URLs firmadas de archivos clínicos.
    CLINICAL_FILE_SIGNED_URL_SECONDS: z.coerce.number().int().min(30).max(3600).default(300),
  },
  client: {
    NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
    NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
  },
  runtimeEnv: {
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    SUPABASE_DB_URL: process.env.SUPABASE_DB_URL,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    EMAIL_REPLY_TO: process.env.EMAIL_REPLY_TO,
    EMAIL_MODE: process.env.EMAIL_MODE,
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
    PAYPAL_CLIENT_ID: process.env.PAYPAL_CLIENT_ID,
    PAYPAL_CLIENT_SECRET: process.env.PAYPAL_CLIENT_SECRET,
    PAYPAL_MODE: process.env.PAYPAL_MODE,
    MERCADOPAGO_ACCESS_TOKEN: process.env.MERCADOPAGO_ACCESS_TOKEN,
    CRON_SECRET: process.env.CRON_SECRET,
    PET_PHOTO_SIGNED_URL_SECONDS: process.env.PET_PHOTO_SIGNED_URL_SECONDS,
    CLINICAL_FILE_MAX_MB: process.env.CLINICAL_FILE_MAX_MB,
    CLINICAL_FILE_SIGNED_URL_SECONDS: process.env.CLINICAL_FILE_SIGNED_URL_SECONDS,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  },
  emptyStringAsUndefined: true,
});
