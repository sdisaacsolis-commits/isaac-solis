import { describe, expect, it } from "vitest";

import { evaluarPreparacionReservas } from "./preparacion-reservas";

describe("evaluarPreparacionReservas", () => {
  it("marca todo pendiente en una clínica recién creada", () => {
    const pasos = evaluarPreparacionReservas({
      esPublica: false,
      aceptaReservas: false,
      serviciosActivos: 0,
      horariosActivos: 0,
    });
    expect(pasos.map((p) => p.listo)).toEqual([false, false, false, false]);
  });

  it("queda lista solo cuando cumple las cuatro condiciones", () => {
    const pasos = evaluarPreparacionReservas({
      esPublica: true,
      aceptaReservas: true,
      serviciosActivos: 2,
      horariosActivos: 5,
    });
    expect(pasos.every((p) => p.listo)).toBe(true);
  });

  it("señala el paso pendiente y a dónde ir a resolverlo", () => {
    const pasos = evaluarPreparacionReservas({
      esPublica: true,
      aceptaReservas: true,
      serviciosActivos: 1,
      horariosActivos: 0,
    });
    const pendiente = pasos.filter((p) => !p.listo);
    expect(pendiente).toEqual([
      { paso: "horario", listo: false, href: "/app/configuracion/horarios" },
    ]);
  });
});
