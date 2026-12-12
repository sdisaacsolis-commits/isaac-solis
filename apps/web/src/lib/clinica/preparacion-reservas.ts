/**
 * Qué le falta a una clínica para recibir citas en línea desde su ficha
 * pública. Espeja las condiciones que exige la reserva pública en la base
 * (`clinic_is_publicly_visible`, `accepts_online_booking`, servicio activo y
 * horario activo del veterinario); la base sigue siendo la autoridad.
 */

export const PASOS_RESERVA = ["perfilPublico", "reservaActiva", "servicio", "horario"] as const;

export type PasoReserva = (typeof PASOS_RESERVA)[number];

export interface EstadoClinicaReservas {
  esPublica: boolean;
  aceptaReservas: boolean;
  serviciosActivos: number;
  horariosActivos: number;
}

export interface PasoEvaluado {
  paso: PasoReserva;
  listo: boolean;
  href: string;
}

const DESTINOS: Record<PasoReserva, string> = {
  perfilPublico: "/app/configuracion",
  reservaActiva: "/app/configuracion",
  servicio: "/app/configuracion/servicios",
  horario: "/app/configuracion/horarios",
};

export function evaluarPreparacionReservas(estado: EstadoClinicaReservas): PasoEvaluado[] {
  const listos: Record<PasoReserva, boolean> = {
    perfilPublico: estado.esPublica,
    reservaActiva: estado.aceptaReservas,
    servicio: estado.serviciosActivos > 0,
    horario: estado.horariosActivos > 0,
  };
  return PASOS_RESERVA.map((paso) => ({ paso, listo: listos[paso], href: DESTINOS[paso] }));
}
