import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Icono Apple generado con el teal de marca (#00959B), sin binarios en el repo. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#00959B", color: "#ffffff", fontSize: 104, fontWeight: 800, fontFamily: "sans-serif" }}>
        D
      </div>
    ),
    size,
  );
}
