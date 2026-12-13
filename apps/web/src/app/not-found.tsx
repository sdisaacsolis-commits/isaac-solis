import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-center px-6 py-16">
      <p className="text-xs font-bold uppercase tracking-wider text-brand-700">Error 404</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Esta página no existe</h1>
      <p className="mt-4 text-ink-muted">
        Puede que el enlace haya cambiado. Vuelve al inicio, revisa las guías o busca clínicas
        publicadas. Ante una urgencia con tu mascota, acude de inmediato a una clínica veterinaria.
      </p>
      <nav className="mt-8 flex flex-wrap gap-4 font-semibold text-brand-700">
        <Link href="/" className="hover:underline">Inicio</Link>
        <Link href="/guias" className="hover:underline">Guías</Link>
        <Link href="/buscar" className="hover:underline">Buscar clínicas</Link>
        <Link href="/para-clinicas" className="hover:underline">Para clínicas</Link>
      </nav>
      <p className="mt-10 text-sm text-ink-muted">
        Con la garantía de <a href="https://animall.com.mx" className="font-semibold text-brand-700 hover:underline">AniMALL</a>, nuestra empresa hermana.
      </p>
    </main>
  );
}
