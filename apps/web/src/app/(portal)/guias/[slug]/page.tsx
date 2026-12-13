import { Button } from "@dogtoralia/ui";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { env } from "@/env";
import { buscarGuia, guias } from "@/lib/portal/guias";
import { JsonLd } from "@/lib/seo/jsonld";

export function generateStaticParams() {
  return guias.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const g = buscarGuia((await params).slug);
  if (!g) return {};
  const ruta = `/guias/${g.slug}`;
  return {
    title: g.titulo,
    description: g.descripcion,
    alternates: { canonical: ruta },
    openGraph: { type: "article", title: g.titulo, description: g.descripcion, url: ruta, publishedTime: g.fecha, modifiedTime: g.fecha, images: [{ url: g.imagen, width: 1920, height: 1080, alt: g.imagenAlt }] },
    twitter: { card: "summary_large_image", title: g.titulo, description: g.descripcion, images: [g.imagen] },
  };
}

export default async function PaginaGuia({ params }: { params: Promise<{ slug: string }> }) {
  const g = buscarGuia((await params).slug);
  if (!g) notFound();
  const url = new URL(`/guias/${g.slug}`, env.NEXT_PUBLIC_APP_URL).toString();
  return (
    <article className="mx-auto w-full max-w-3xl px-6 py-14">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Article", headline: g.titulo, description: g.descripcion, datePublished: g.fecha, dateModified: g.fecha, inLanguage: "es-MX", mainEntityOfPage: url, url, image: new URL(g.imagen, env.NEXT_PUBLIC_APP_URL).toString(), author: { "@type": "Organization", name: "Dogtoralia" }, publisher: { "@type": "Organization", name: "Dogtoralia" } }} />
      <p className="text-sm"><Link href="/guias" className="font-semibold text-brand-700 hover:underline">Guías</Link></p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">{g.titulo}</h1>
      <p className="mt-3 text-sm text-ink-muted">Publicada el <time dateTime={g.fecha}>{g.fecha}</time> · Dogtoralia</p>
      <figure className="mt-8">
        <Image src={g.imagen} alt={g.imagenAlt} width={1920} height={1080} sizes="(max-width: 768px) 100vw, 768px" priority className="w-full rounded-card object-cover" />
        <figcaption className="mt-2 text-xs text-ink-muted">Imagen ilustrativa. No muestra una clínica, un médico ni una cita de la plataforma.</figcaption>
      </figure>
      {g.secciones.map((s) => (
        <section key={s.titulo} className="mt-10">
          <h2 className="text-2xl font-bold tracking-tight text-ink">{s.titulo}</h2>
          {s.parrafos.map((p) => (<p key={p} className="mt-4 leading-relaxed text-ink-muted">{p}</p>))}
        </section>
      ))}
      <p className="mt-10 rounded-lg border border-border bg-surface-muted px-4 py-4 text-sm text-ink-muted">
        Esta guía es orientación general y no sustituye la atención de un médico veterinario.
        Ante una urgencia, acude de inmediato a una clínica veterinaria.
      </p>
      <div className="mt-10 rounded-card bg-brand-700 px-8 py-10 text-white">
        <h2 className="text-2xl font-bold tracking-tight">Crea tu cuenta de dueño gratis</h2>
        <p className="mt-2 max-w-xl text-brand-100">
          Dogtoralia crece con clínicas reales, cédula visible y reseñas solo de citas atendidas.
          Con la garantía de <a href="https://animall.com.mx" className="font-semibold underline underline-offset-4">AniMALL</a>, nuestra empresa hermana.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild size="lg" variant="secondary"><Link href="/registro?next=/mi">Crear cuenta gratis</Link></Button>
          <Button asChild size="lg" variant="outline"><Link href="/para-clinicas">Tengo una clínica</Link></Button>
        </div>
      </div>
    </article>
  );
}
