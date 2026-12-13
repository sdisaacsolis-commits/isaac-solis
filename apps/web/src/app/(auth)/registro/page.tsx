import { Alert, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@dogtoralia/ui";
import type { Metadata } from "next";
import Link from "next/link";

import { mensajes } from "@/lib/i18n/es-mx";
import { isSupabaseConfigured } from "@/lib/supabase/config";

import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: mensajes.auth.registro.titulo };

const t = mensajes.auth.registro;

export default async function PaginaRegistro({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const esDueno =
    params.next === "/mi" ||
    params.next?.startsWith("/mi/") === true ||
    params.next?.startsWith("/invitaciones/") === true;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{t.titulo}</CardTitle>
        <CardDescription>
          {esDueno
            ? "Crea tu cuenta de dueño de mascota para entrar a tu portal. Tus mascotas se vinculan cuando tu clínica te invite."
            : t.descripcion}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {!isSupabaseConfigured() ? (
          <Alert variant="warning">{mensajes.comun.supabaseNoConfigurado}</Alert>
        ) : null}
        <RegisterForm next={params.next} />
        <p className="text-center text-sm text-ink-muted">
          {esDueno ? "¿Tienes una clínica? " : "¿Eres dueño de una mascota? "}
          <Link
            className="text-brand-700 hover:underline"
            href={esDueno ? "/registro" : "/registro?next=/mi"}
          >
            {esDueno ? "Registra tu clínica" : "Crea tu cuenta de dueño"}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
