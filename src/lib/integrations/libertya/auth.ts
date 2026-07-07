import "server-only";

/**
 * Autenticación mínima para los endpoints de integración: un token
 * compartido en el header Authorization. Suficiente para un primer enchufe
 * server-to-server en red interna; si Libertya corre expuesto a internet,
 * el encargado de sistemas debería reforzar esto (IP allowlist, mTLS, o un
 * esquema de firma) antes de salir a producción.
 */
export function verificarTokenLibertya(request: Request): boolean {
  const header = request.headers.get("authorization") ?? "";
  const token = header.replace(/^Bearer\s+/i, "");
  const esperado = process.env.LIBERTYA_SYNC_TOKEN;

  return Boolean(esperado) && token === esperado;
}
