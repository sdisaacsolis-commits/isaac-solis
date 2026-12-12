/**
 * Titular legal de la plataforma. Por decisión del propietario (12-dic-2026),
 * Dogtoralia opera con los registros de AniMALL hasta que el proyecto tenga
 * los suyos. Un dato que falte se deja como marcador «[…]»: nunca se inventa.
 */
export const empresa = {
  nombreComercial: "AniMALL",
  razonSocial: "Plaza Animal Productos y Servicios, S.A. de C.V.",
  domicilioFiscal: "[Domicilio fiscal completo, México]",
  rfc: "[RFC]",
  correoPrivacidad: "[correo de contacto: privacidad@dogtoralia.mx]",
} as const;

/** «Razón social (Nombre comercial)», para textos legales y pie de página. */
export const titular = `${empresa.razonSocial} (${empresa.nombreComercial})`;
