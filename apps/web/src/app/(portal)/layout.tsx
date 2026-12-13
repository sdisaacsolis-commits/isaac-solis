import { Button } from "@dogtoralia/ui";
import Image from "next/image";
import Link from "next/link";

import { mensajes } from "@/lib/i18n/es-mx";
import { titular } from "@/lib/legal/empresa";

const { marca, inicio, portalPublico } = mensajes;
const pie = portalPublico.footer;

/**
 * Cascarón del sitio público (marketplace): cabecera con acceso al panel y
 * pie de dos audiencias (dueños de mascotas / profesionales) + legal.
 */
export default function PortalPublicoLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-border bg-surface/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 whitespace-nowrap text-lg font-bold tracking-tight text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-xl"
          >
            <Image
              src="/logo-dogtoralia.svg"
              alt=""
              width={36}
              height={36}
              priority
              className="h-9 w-9"
            />
            {marca.nombre}
          </Link>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" className="px-3 sm:px-4">
              <Link href="/iniciar-sesion">
                <span className="sm:hidden">{inicio.entrarCorto}</span>
                <span className="hidden sm:inline">{inicio.entrar}</span>
              </Link>
            </Button>
            <Button asChild className="px-3 sm:px-4">
              <Link href="/registro?next=/mi">{inicio.crearCuenta}</Link>
            </Button>
          </div>
        </div>
      </header>

      <p className="border-b border-border bg-brand-50 px-6 py-2.5 text-center text-sm text-ink">
        Con la garantía de{" "}
        <a
          href="https://animall.com.mx"
          className="font-semibold text-brand-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          AniMALL
        </a>
        , nuestra empresa hermana
      </p>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border bg-surface">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 py-10 sm:grid-cols-3">
          <nav aria-label={pie.duenos} className="flex flex-col gap-2 text-sm">
            <p className="font-semibold text-ink">{pie.duenos}</p>
            <Link className="text-ink-muted hover:text-ink hover:underline" href="/buscar">
              {pie.buscarClinicas}
            </Link>
            <Link className="text-ink-muted hover:text-ink hover:underline" href="/mi">
              {pie.miPortal}
            </Link>
            <Link
              className="text-ink-muted hover:text-ink hover:underline"
              href="/registro?next=/mi"
            >
              Crear cuenta gratis
            </Link>
            <Link className="text-ink-muted hover:text-ink hover:underline" href="/guias">
              Guías
            </Link>
          </nav>
          <nav aria-label={pie.profesionales} className="flex flex-col gap-2 text-sm">
            <p className="font-semibold text-ink">{pie.profesionales}</p>
            <Link className="text-ink-muted hover:text-ink hover:underline" href="/registro">
              {pie.crearCuentaPro}
            </Link>
            <Link className="text-ink-muted hover:text-ink hover:underline" href="/para-clinicas">
              Para clínicas
            </Link>
            <Link className="text-ink-muted hover:text-ink hover:underline" href="/precios">
              {pie.precios}
            </Link>
            <Link className="text-ink-muted hover:text-ink hover:underline" href="/iniciar-sesion">
              {pie.accesoPanel}
            </Link>
          </nav>
          <nav aria-label={pie.legal} className="flex flex-col gap-2 text-sm">
            <p className="font-semibold text-ink">{pie.legal}</p>
            <Link
              className="text-ink-muted hover:text-ink hover:underline"
              href="/aviso-de-privacidad"
            >
              {pie.avisoPrivacidad}
            </Link>
            <Link className="text-ink-muted hover:text-ink hover:underline" href="/terminos">
              {pie.terminos}
            </Link>
          </nav>
        </div>
        <div className="border-t border-border">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-6 py-6 text-sm text-ink-muted sm:flex-row">
            <p className="flex items-center gap-2.5">
              <Image src="/logo-dogtoralia.svg" alt="" width={28} height={28} className="h-7 w-7" />
              <span>
                © {new Date().getFullYear()} {marca.nombre}. {inicio.derechos}{" "}
                {inicio.operadoPor(titular)}
              </span>
            </p>
            <p>{inicio.lemaPie}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
