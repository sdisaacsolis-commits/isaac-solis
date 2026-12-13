import { Button } from "@dogtoralia/ui";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Para clínicas veterinarias",
  description:
    "Registra tu clínica en Dogtoralia con datos confirmados por ti: cédula visible, servicios y precios que tú defines y reseñas solo de citas atendidas.",
  alternates: { canonical: "/para-clinicas" },
  openGraph: { title: "Para clínicas veterinarias | Dogtoralia", description: "Cédula visible, datos confirmados por tu clínica y reseñas solo de citas atendidas.", url: "/para-clinicas", images: [{ url: "/images/dogtoralia-para-clinicas-premium.jpg", width: 1920, height: 1080, alt: "Veterinaria recibiendo a un perro en una recepción luminosa" }] },
  twitter: { card: "summary_large_image", title: "Para clínicas veterinarias | Dogtoralia", description: "Cédula visible, datos confirmados por tu clínica y reseñas solo de citas atendidas.", images: ["/images/dogtoralia-para-clinicas-premium.jpg"] },
};

const puntos = [
  ["Datos confirmados por tu clínica", "No llenamos tu ficha con registros públicos viejos. Servicios, horarios y precios publicados son los que tu clínica confirma y puede cumplir."],
  ["Cédula visible", "La cédula profesional de tus médicos al frente, como ventaja frente a directorios de fichas no reclamadas."],
  ["Reseñas solo de citas atendidas", "Opina quien reservó y asistió. Sin comentarios anónimos ni promedios que nadie puede comprobar."],
  ["Sin promesas de pacientes", "No prometemos un número de citas, posiciones en buscadores ni resultados. La plataforma está creciendo con oferta real y lo decimos tal cual."],
];

export default function PaginaParaClinicas() {
  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-14">
      <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Tu clínica, con datos que tú confirmas</h1>
          <p className="mt-4 text-lg text-ink-muted">
            Dogtoralia no compite por miles de fichas: compite por clínicas reales, con cédula
            visible, precio confirmado y una solicitud que sí se atiende. Con la garantía de{" "}
            <a href="https://animall.com.mx" className="font-semibold text-brand-700 underline-offset-4 hover:underline">AniMALL</a>,
            nuestra empresa hermana.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg"><Link href="/registro">Registrar mi clínica</Link></Button>
            <Button asChild size="lg" variant="outline"><Link href="/precios">Ver precios publicados</Link></Button>
          </div>
          <p className="mt-4 text-sm text-ink-muted">
            Los precios y condiciones vigentes para clínicas son los publicados en la página de
            precios; aquí no anunciamos montos ni promociones distintas.
          </p>
        </div>
        <figure>
          <Image src="/images/dogtoralia-para-clinicas-premium.jpg" alt="Veterinaria recibiendo a un perro en una recepción luminosa" width={1920} height={1080} sizes="(max-width: 1024px) 100vw, 50vw" priority className="w-full rounded-card object-cover" />
          <figcaption className="mt-2 text-xs text-ink-muted">Imagen ilustrativa</figcaption>
        </figure>
      </div>
      <div className="mt-14 grid gap-4 sm:grid-cols-2">
        {puntos.map(([titulo, texto]) => (
          <section key={titulo} className="rounded-card border border-border bg-surface p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-ink">{titulo}</h2>
            <p className="mt-2 text-sm text-ink-muted">{texto}</p>
          </section>
        ))}
      </div>
      <p className="mt-10 text-sm text-ink-muted">
        ¿Quieres entender cómo nos comparan los dueños? Lee nuestras{" "}
        <Link href="/guias" className="font-semibold text-brand-700 hover:underline">guías</Link>.
      </p>
    </div>
  );
}
