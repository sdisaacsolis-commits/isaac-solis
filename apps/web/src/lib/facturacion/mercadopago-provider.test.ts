import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/env", () => ({ env: {} }));
vi.mock("@/lib/log", () => ({ logOperational: () => undefined }));

const { montoConIva } = await import("./mercadopago-provider");

describe("montoConIva", () => {
  it("suma el 16 % de IVA y redondea a centavos", () => {
    expect(montoConIva(59900)).toBe(694.84);
    expect(montoConIva(599000)).toBe(6948.4);
  });

  it("incluye veterinarios adicionales en la base antes del IVA", () => {
    expect(montoConIva(59900 + 39900)).toBe(1157.68);
  });
});
