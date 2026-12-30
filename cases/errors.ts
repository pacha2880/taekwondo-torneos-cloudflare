import { detail } from "./scene.ts";

export const CHALLENGE = { "WWW-Authenticate": "Bearer" };
export const MISSING_TOKEN = detail("No autenticado: falta el token de acceso");
export const EXPIRED = detail("El token venció; inicia sesión de nuevo");
export const FORBIDDEN = detail("No tienes permiso para esta acción");
export const NO_TOURNAMENT = detail("Torneo no encontrado");
export const NO_CATEGORY = detail("Categoría no encontrada");
export const REGISTRANTS_ARE_SECRET = detail("La lista de inscritos se publica al cerrar las inscripciones");

export const problems = (...found: object[]) => ({ detail: found });
export const inBody = (type: string, field: string | (string | number)[], msg: string, input: unknown, ctx?: object) => ({
  type, loc: ["body", ...[field].flat()], msg, input, ...(ctx ? { ctx } : {}),
});
export const below = (field: string | (string | number)[], minimum: number, input: unknown) => inBody("greater_than_equal", field, `Tiene que ser ${minimum} o más`, input, { ge: minimum });
export const above = (field: string | (string | number)[], maximum: number, input: unknown) => inBody("less_than_equal", field, `Tiene que ser ${maximum} o menos`, input, { le: maximum });
export const missing = (field: string | (string | number)[], input: unknown) => inBody("missing", field, "Falta este campo", input);
export const empty = (field: string, input: string) => inBody("string_too_short", field, "No puede quedar vacío", input, { min_length: 1 });
