import { detail } from "./scene.ts";

export const CHALLENGE = { "WWW-Authenticate": "Bearer" };
export const MISSING_TOKEN = detail("No autenticado: falta el token de acceso");
export const EXPIRED = detail("El token venció; inicia sesión de nuevo");
export const FORBIDDEN = detail("No tienes permiso para esta acción");
export const NO_TOURNAMENT = detail("Torneo no encontrado");
export const NO_CATEGORY = detail("Categoría no encontrada");
export const NO_CLUB = detail("Club no encontrado");
export const NO_ATHLETE = detail("Atleta no encontrado");
export const NO_REGISTRATION = detail("Inscripción no encontrada");
export const NO_AREA = detail("Área no encontrada");
export const NOT_OPEN = detail("Las inscripciones no están abiertas");
export const CI_TAKEN = detail("Ya existe un atleta con ese CI");
export const REGISTRANTS_ARE_SECRET = detail("La lista de inscritos se publica al cerrar las inscripciones");

export const problems = (...found: object[]) => ({ detail: found });
export const inBody = (type: string, field: string | (string | number)[], msg: string, input: unknown, ctx?: object) => ({
  type, loc: ["body", ...[field].flat()], msg, input, ...(ctx ? { ctx } : {}),
});
export const below = (field: string | (string | number)[], minimum: number, input: unknown) => inBody("greater_than_equal", field, `Tiene que ser ${minimum} o más`, input, { ge: minimum });
export const above = (field: string | (string | number)[], maximum: number, input: unknown) => inBody("less_than_equal", field, `Tiene que ser ${maximum} o menos`, input, { le: maximum });
export const notPositiveWeight = (input: number | string) => inBody("greater_than", "weight_kg", "Tiene que ser mayor que 0", input, { gt: 0 });
export const tooHeavyForAPerson = (input: number | string) => above("weight_kg", 300, input);
export const badPathId = (field: string, input: string) => ({ type: "int_parsing", loc: ["path", field], msg: "Tiene que ser un número entero", input });
export const missing = (field: string | (string | number)[], input: unknown) => inBody("missing", field, "Falta este campo", input);
export const empty = (field: string, input: string) => inBody("string_too_short", field, "No puede quedar vacío", input, { min_length: 1 });
export const notText = (field: string, input: unknown) => inBody("string_type", field, "Tiene que ser un texto", input);
export const tooLong = (field: string, maximum: number, input: string) => inBody("string_too_long", field, `Puede tener hasta ${maximum} caracteres`, input, { max_length: maximum });
export const tooMany = (field: string, maximum: number, input: unknown[]) =>
  inBody("too_long", field, `Puede tener hasta ${maximum} elementos`, input, { field_type: "List", max_length: maximum, actual_length: input.length });
export const badCi = (input: string) => inBody("value_error", "ci", "El CI debe tener de 5 a 9 dígitos y, si corresponde, un complemento (ej. 1234567-1A)", input, { error: {} });
export const neitherCiNorDeclaration = (input: unknown = null) => inBody("value_error", "ci", "Escribe el CI o marca que no tiene", input, { error: {} });
export const ciAndDeclaration = (input: string) => inBody("value_error", "ci", "Si no tiene CI, deja el CI vacío", input, { error: {} });
export const notYesOrNo = (input: unknown, type = "bool_parsing") => inBody(type, "has_no_ci", "Tiene que ser true o false", input);
export const BROKEN_JSON = problems({ type: "json_invalid", msg: "El cuerpo no es un JSON válido", input: {} });
export const INVALID_TOKEN = detail("Token inválido");
export const ONLY_ACCOUNTS = detail("Esta acción es solo para cuentas");
export const NOT_VERIFIED = detail("Verifica tu correo para continuar");
export const KEYS_UNAVAILABLE = detail("No se pudo verificar la sesión; intenta de nuevo");
export const NO_ACCOUNT = detail("Cuenta no encontrada");
export const CI_TAKEN_FOR_FAMILIES = detail("Ya existe un atleta con ese CI. Pídele al organizador que lo vincule a tu cuenta");
