import { describe, expect, it } from "vitest";

import {
  DESTINO_ONBOARDING,
  DESTINO_POR_DEFECTO,
  resolveConfirmNext,
  resolveSafeNext,
} from "./redirects";

describe("resolveSafeNext", () => {
  it("acepta rutas internas", () => {
    expect(resolveSafeNext("/app/personal")).toBe("/app/personal");
    expect(resolveSafeNext("/invitaciones/abc?x=1")).toBe("/invitaciones/abc?x=1");
  });

  it("cae al destino por defecto con valores ausentes o manipulados", () => {
    expect(resolveSafeNext(null)).toBe(DESTINO_POR_DEFECTO);
    expect(resolveSafeNext(undefined)).toBe(DESTINO_POR_DEFECTO);
    expect(resolveSafeNext("https://evil.mx/app")).toBe(DESTINO_POR_DEFECTO);
    expect(resolveSafeNext("//evil.mx")).toBe(DESTINO_POR_DEFECTO);
    expect(resolveSafeNext("javascript:alert(1)")).toBe(DESTINO_POR_DEFECTO);
    expect(resolveSafeNext("app/inicio")).toBe(DESTINO_POR_DEFECTO);
  });

  it("respeta un fallback personalizado", () => {
    expect(resolveSafeNext("://x", "/app/onboarding")).toBe("/app/onboarding");
  });
});

describe("resolveConfirmNext", () => {
  const app = "https://dogtoralia.mx";

  it("toma el next interno del RedirectTo absoluto de la propia app", () => {
    expect(
      resolveConfirmNext("https://dogtoralia.mx/confirmar?next=%2Finvitaciones%2Fabc", app),
    ).toBe("/invitaciones/abc");
  });

  it("acepta una ruta de la propia app y rutas relativas", () => {
    expect(resolveConfirmNext("https://dogtoralia.mx/app/configuracion", app)).toBe(
      "/app/configuracion",
    );
    expect(resolveConfirmNext("/actualizar-contrasena", app)).toBe("/actualizar-contrasena");
  });

  it("rechaza hosts ajenos, URLs inválidas y ausencia de valor", () => {
    expect(
      resolveConfirmNext("https://evil.mx/confirmar?next=%2Fapp", app, DESTINO_ONBOARDING),
    ).toBe(DESTINO_ONBOARDING);
    expect(resolveConfirmNext("https://dogtoralia.mx.evil.mx/app", app)).toBe(DESTINO_POR_DEFECTO);
    expect(resolveConfirmNext("no es url", app)).toBe(DESTINO_POR_DEFECTO);
    expect(resolveConfirmNext(null, app)).toBe(DESTINO_POR_DEFECTO);
  });

  it("no acepta un next externo escondido dentro del RedirectTo propio", () => {
    expect(
      resolveConfirmNext("https://dogtoralia.mx/confirmar?next=https%3A%2F%2Fevil.mx", app),
    ).toBe(DESTINO_POR_DEFECTO);
  });
});
