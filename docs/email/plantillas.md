# Plantillas de correo

Todos los correos van en español, con la marca Dogtoralia (tarjeta blanca, verde `#1d6a63`) y
el aviso al pie: «Dogtoralia es operado por Plaza Animal Productos y Servicios, S.A. de C.V.
(AniMALL)».

## Eventos cubiertos

| Evento                                               | Quién lo envía         | Plantilla                                       |
| ---------------------------------------------------- | ---------------------- | ----------------------------------------------- |
| Confirmar correo al registrarse                      | Supabase Auth          | `supabase/templates/confirmation.html`          |
| Recuperar contraseña                                 | Supabase Auth          | `supabase/templates/recovery.html`              |
| Confirmar cambio de correo                           | Supabase Auth          | `supabase/templates/email_change.html`          |
| Invitación de Supabase Auth (no la usa el panel hoy) | Supabase Auth          | `supabase/templates/invite.html`                |
| Enlace para entrar sin contraseña (reservado)        | Supabase Auth          | `supabase/templates/magic_link.html`            |
| Código de verificación para cambios sensibles        | Supabase Auth          | `supabase/templates/reauthentication.html`      |
| Invitación al equipo de una clínica                  | App (Resend)           | `apps/web/src/lib/email/template-invitacion.ts` |
| Cita confirmada / reagendada / cancelada             | App (Resend)           | `apps/web/src/lib/agenda/notificaciones.ts`     |
| Recordatorio de cita 24 h y 2 h antes                | App y `send-reminders` | ídem + `supabase/functions/send-reminders/`     |
| Recordatorio de vacuna                               | App y `send-reminders` | `apps/web/src/lib/vacunacion/notificaciones.ts` |
| Pedir reseña tras una cita completada                | App y `send-reminders` | `apps/web/src/lib/agenda/notificaciones.ts`     |

Los correos de la app salen por Resend (`EMAIL_MODE=resend`); sin esa variable solo se
registran en el log. Los de Supabase Auth salen por el SMTP de Supabase.

## Plantillas de Supabase Auth en producción

En local las carga `supabase/config.toml`. En producción se pegan a mano:

1. Supabase → **Authentication → URL Configuration**:
   - **Site URL**: `https://dogtoralia.mx`
   - **Redirect URLs**: agregar `https://dogtoralia.mx/confirmar` y
     `https://dogtoralia.mx/actualizar-contrasena`.
2. Supabase → **Authentication → Email Templates**: para cada plantilla, pegar el **asunto** y
   el **contenido HTML completo** del archivo:

| Pestaña en Supabase  | Asunto                                  | Archivo                 |
| -------------------- | --------------------------------------- | ----------------------- |
| Confirm signup       | Confirma tu correo en Dogtoralia        | `confirmation.html`     |
| Reset password       | Restablece tu contraseña de Dogtoralia  | `recovery.html`         |
| Change email address | Confirma tu nuevo correo en Dogtoralia  | `email_change.html`     |
| Invite user          | Te invitaron a Dogtoralia               | `invite.html`           |
| Magic link           | Tu enlace para entrar a Dogtoralia      | `magic_link.html`       |
| Reauthentication     | Tu código de verificación de Dogtoralia | `reauthentication.html` |

3. **SMTP propio** (Authentication → SMTP Settings): el SMTP incluido de Supabase envía muy
   pocos correos por hora y solo sirve para pruebas. Usar Resend: host `smtp.resend.com`, puerto
   `465`, usuario `resend`, contraseña = la API key de Resend, remitente con el dominio
   verificado (p. ej. `Dogtoralia <notificaciones@dogtoralia.mx>`).
4. Con lo anterior listo, activar **Authentication → Providers → Email → Confirm email**. Hoy
   está desactivado: las cuentas quedan confirmadas sin verificar que el correo es de quien se
   registra.

Los enlaces van a `/confirmar` con `token_hash` (no con `code`), así que funcionan aunque la
persona abra el correo en otro dispositivo. `/confirmar` acepta como destino una ruta interna o
el `RedirectTo` absoluto de la propia app (`resolveConfirmNext`); cualquier otro host se
descarta.
