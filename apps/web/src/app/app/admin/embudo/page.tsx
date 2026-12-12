import { Alert, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@dogtoralia/ui";
import type { Metadata } from "next";
import Link from "next/link";

import { CLAVES_MEMBRESIA, ETAPAS_EMBUDO, obtenerEmbudo } from "@/lib/admin/queries";
import { formatearPrecioMXN } from "@/lib/agenda/dates";
import { mensajes } from "@/lib/i18n/es-mx";

export const metadata: Metadata = { title: mensajes.admin.embudo.titulo };

const t = mensajes.admin.embudo;
const PERIODOS = ["7", "30", "90"] as const;
type Periodo = (typeof PERIODOS)[number];

function esPeriodo(valor: string | undefined): valor is Periodo {
  return valor !== undefined && (PERIODOS as readonly string[]).includes(valor);
}

function porcentaje(actual: number, anterior: number): string | null {
  if (anterior <= 0) return null;
  return `${Math.round((actual / anterior) * 100)} %`;
}

export default async function PaginaEmbudo({
  searchParams,
}: {
  searchParams: Promise<{ dias?: string }>;
}) {
  const { dias } = await searchParams;
  const periodo: Periodo = esPeriodo(dias) ? dias : "30";
  const hasta = new Date();
  const desde = new Date(hasta.getTime() - Number(periodo) * 24 * 60 * 60 * 1000);
  const embudo = await obtenerEmbudo(desde, hasta);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-ink">{t.titulo}</h2>
          <p className="text-sm text-ink-muted">{t.descripcion}</p>
        </div>
        <nav aria-label={t.periodo} className="flex gap-1">
          {PERIODOS.map((p) => (
            <Link
              key={p}
              href={`/app/admin/embudo?dias=${p}`}
              aria-current={p === periodo ? "page" : undefined}
              className={
                p === periodo
                  ? "rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white"
                  : "rounded-lg px-3 py-1.5 text-sm font-medium text-ink-muted hover:bg-surface-muted hover:text-ink"
              }
            >
              {t.periodos[p]}
            </Link>
          ))}
        </nav>
      </div>

      {embudo === null ? (
        <Alert variant="destructive">{t.error}</Alert>
      ) : (
        <>
          <section aria-label={t.etapasTitulo} className="flex flex-col gap-3">
            <h3 className="text-base font-semibold text-ink">{t.etapasTitulo}</h3>
            <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {ETAPAS_EMBUDO.map((etapa, indice) => {
                const valor = embudo.etapas[etapa];
                const previa = indice > 0 ? ETAPAS_EMBUDO[indice - 1] : undefined;
                const pct = previa !== undefined ? porcentaje(valor, embudo.etapas[previa]) : null;
                return (
                  <li key={etapa}>
                    <Card className="h-full">
                      <CardHeader className="p-4">
                        <CardDescription>
                          {indice + 1}. {t.etapas[etapa]}
                        </CardDescription>
                        <CardTitle className="text-2xl">{valor}</CardTitle>
                      </CardHeader>
                      {pct !== null ? (
                        <CardContent className="px-4 pb-4 pt-0 text-xs text-ink-muted">
                          {t.conversion(pct)}
                        </CardContent>
                      ) : null}
                    </Card>
                  </li>
                );
              })}
            </ol>
            <p className="text-sm text-ink-muted">{t.reservaHoy(embudo.clinicasConReservaHoy)}</p>
          </section>

          <section aria-label={t.membresiasTitulo} className="flex flex-col gap-3">
            <h3 className="text-base font-semibold text-ink">{t.membresiasTitulo}</h3>
            <Card>
              <CardHeader className="p-4">
                <CardDescription>{t.ingresoMensual}</CardDescription>
                <CardTitle className="text-3xl">
                  {formatearPrecioMXN(embudo.ingresoMensualCents)}
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 pt-0 text-xs text-ink-muted">
                {t.ingresoNota}
              </CardContent>
            </Card>
            <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {CLAVES_MEMBRESIA.map((clave) => (
                <li key={clave}>
                  <Card className="h-full">
                    <CardHeader className="p-4">
                      <CardDescription>{t.membresias[clave]}</CardDescription>
                      <CardTitle className="text-2xl">{embudo.membresias[clave]}</CardTitle>
                    </CardHeader>
                  </Card>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
