// PIN administrativo validado en el servidor para evitar cambios no autorizados.
export const ADMIN_PIN = process.env.ADMIN_PIN ?? "2612";

export function isValidAdminPin(request: Request): boolean {
  const provided = request.headers.get("x-admin-pin")?.trim();
  return Boolean(provided && provided === ADMIN_PIN);
}
