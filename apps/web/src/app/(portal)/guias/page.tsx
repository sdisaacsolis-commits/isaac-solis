import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { guias } from "@/lib/portal/guias";

export const metadata: Metadata = {
  title: "Guías para dueños de mascotas",
  description:
    "Guías de Dogtoralia para elegir veterinario con cédula, comparar precios de consulta y pedir presupuestos claros en México.",
  alternates: { canonical: "/guias" },
  openGraph: { title: "Guías para dueños de mascotas | Dogtoralia", description: "Elegir veterinario con cédula, precios claros y reseñas de citas atendidas.", url: "/guias" },
  twitter: { card: "summary_large_image", title: "Guías para dueños de mascotas | Dogtoralia", description: "Elegir veterinario con cédula, precios claros y reseñas de citas atendidas." },
};

export default function PaginaGuias() {
  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-14">
      <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Guías para dueños de mascotas</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink-muted">
        Cómo elegir veterinario con datos comprobables, sin fichas viejas ni precios inventados.
        Estas guías no sustituyen la atención de un médico veterinario; ante una urgencia, acude
        de inmediato a una clínica veterinaria.
      </p>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {guias.map((g) => (
          <article key={g.slug} className="overflow-hidden rounded-card border border-border bg-surface shadow-sm">
            <figure>
              <Image src={g.imagen} alt={g.imagenAlt} width={1920} height={1080} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="h-44 w-full object-cover" />
              <figcaption className="px-5 pt-2 text-xs text-ink-muted">Imagen ilustrativa</figcaption>
            </figure>
            <div className="p-5 pt-3">
              <time dateTime={g.fecha} className="text-xs font-semibold uppercase tracking-wider text-brand-700">{g.fecha}</time>
              <h2 className="mt-2 text-lg font-semibold leading-snug text-ink">
                <Link href={`/guias/${g.slug}`} className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{g.titulo}</Link>
              </h2>
              <p className="mt-2 text-sm text-ink-muted">{g.descripcion}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
