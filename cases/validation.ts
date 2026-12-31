import { call, type Case, createUser, detail, forfeit, loadRound, podiums, roundWithBody, seeBracket, start, team, twoFighters, undo, updateUser, withdrawal } from "./scene.ts";

const problem = (type: string, loc: string[], msg: string, input: unknown, ctx?: object) => ({ type, loc, msg, input, ...(ctx ? { ctx } : {}) });
const red = (type: string, msg: string, input: unknown, ctx?: object) => ({ detail: [problem(type, ["body", "red_points"], msg, input, ctx)] });
const WHOLE = "Tiene que ser un número entero";
const METHODS = "Tiene que ser uno de: 'points', 'withdrawal' o 'disqualification'";
const next = (expected: number, sent: number) => detail(`El round que sigue es el ${expected}, no el ${sent}; recargá el combate`);

const notAccepted = (method: string, accepted: string) => ({ status: 405, headers: { Allow: accepted }, body: detail(`Esta ruta no acepta ${method}; acepta ${accepted}`) });

const seenAt = (path: string) => call("list_clubs", "GET", path, null);
const sentTo = (path: string) => ({ status: 307, headers: { Location: `http://cases${path}` } });
const NO_ROUTE = { status: 404, body: detail("No existe esa ruta") };

const ROLES = "Tiene que ser uno de: 'admin', 'control_table', 'inspector', 'weigh_in' o 'awards'";
const YES_OR_NO = "Tiene que ser true o false";
const people = team(["table", ["CONTROL_TABLE"]], ["inactive_table", ["CONTROL_TABLE"], false]);
const inBody = (type: string, field: string, msg: string, input: unknown, ctx?: object) => problem(type, ["body", field], msg, input, ctx);
const wrongRole = (position: number, input: unknown) => ({ ...problem("enum", [], ROLES, input, { expected: "'admin', 'control_table', 'inspector', 'weigh_in' or 'awards'" }), loc: ["body", "roles", position] });
const wrong = (...problems: object[]) => ({ status: 422, body: { detail: problems } });
const tooShort = (input: string) => inBody("string_too_short", "password", "Tiene que tener al menos 8 caracteres", input, { min_length: 8 });
const NO_ROLES = inBody("too_short", "roles", "Tiene que tener al menos un elemento", [], { field_type: "List", min_length: 1, actual_length: 0 });
const NO_NAME = inBody("string_too_short", "username", "No puede quedar vacío", "", { min_length: 1 });

export const validation: Case[] = [
  { id: "validation-01", scene: twoFighters(), request: roundWithBody("{", null), status: 422, body: { detail: [{ type: "json_invalid", msg: "El cuerpo no es un JSON válido", input: {} }] } },
  { id: "validation-02", scene: twoFighters(), request: roundWithBody(""), status: 422, body: { detail: [problem("missing", ["body"], "Falta el cuerpo de la petición", null)] } },
  { id: "validation-03", scene: twoFighters(), request: roundWithBody("null"), status: 422, body: { detail: [problem("missing", ["body"], "Falta el cuerpo de la petición", null)] } },
  { id: "validation-04", scene: twoFighters(), request: roundWithBody("[]"), status: 422, body: { detail: [problem("model_attributes_type", ["body"], "Tiene que ser un objeto JSON", [])] } },
  { id: "validation-05", scene: twoFighters(), request: roundWithBody('{"round_number":1,"red_points":5}'), status: 422, body: { detail: [problem("missing", ["body", "blue_points"], "Falta este campo", { round_number: 1, red_points: 5 })] } },
  { id: "validation-06", scene: twoFighters(), request: loadRound(1, 1, 1.5, 3), status: 422, body: red("int_from_float", WHOLE, 1.5) },
  { id: "validation-07", scene: twoFighters(), request: loadRound(1, 1, "1.5", 3), status: 422, body: red("int_parsing", WHOLE, "1.5") },
  { id: "validation-08", scene: twoFighters(), request: loadRound(1, 1, null, 3), status: 422, body: red("int_type", WHOLE, null) },
  { id: "validation-09", scene: twoFighters(), request: loadRound(1, 1, 2147483648, 3), status: 422, body: red("less_than_equal", "Tiene que ser 2147483647 o menos", 2147483648, { le: 2147483647 }) },
  { id: "validation-10", scene: twoFighters(), request: loadRound(1, 0, 5, 3), status: 422, body: { detail: [problem("greater_than_equal", ["body", "round_number"], "Tiene que ser 1 o más", 0, { ge: 1 })] } },
  { id: "validation-11", scene: twoFighters(), request: forfeit(1, 1, { win_method: "otro" }), status: 422, body: { detail: [problem("enum", ["body", "win_method"], METHODS, "otro", { expected: "'points', 'withdrawal' or 'disqualification'" })] } },
  { id: "validation-12", scene: twoFighters(), request: forfeit(1, 1, { win_method: "points" }), status: 422, body: { detail: [problem("value_error", ["body", "win_method"], "Un retiro o una descalificación no es una victoria por puntos", "points", { error: {} })] } },
  { id: "validation-13", scene: twoFighters(), request: roundWithBody('{"red_points":"x","blue_points":3}', "table", "abc"), status: 422, body: { detail: [problem("int_parsing", ["path", "match_id"], WHOLE, "abc"), problem("missing", ["body", "round_number"], "Falta este campo", { red_points: "x", blue_points: 3 }), problem("int_parsing", ["body", "red_points"], WHOLE, "x")] } },
  { id: "validation-14", scene: twoFighters(), request: roundWithBody('{"red_points":"x"}', null, "abc"), status: 401, body: detail("No autenticado: falta el token de acceso") },
  { id: "validation-15", scene: twoFighters(), request: { ...undo(1), body: "{" }, status: 409, body: detail("Este combate no tiene un retiro para deshacer") },
  { id: "validation-16", scene: twoFighters(), request: loadRound(1, 1, 2.0, "3"), status: 201, body: { red_points: 2, blue_points: 3 } },
  { id: "validation-17", scene: twoFighters(), request: loadRound(1, true, " 1 ", false), status: 201, body: { round_number: 1, red_points: 1, blue_points: 0 } },
  { id: "validation-18", scene: twoFighters(), request: loadRound(1, "9.0", "+4", "-3"), status: 409, body: next(1, 9) },
  { id: "validation-19", scene: twoFighters(), request: seeBracket("1.0"), status: 200, body: { id: 1 } },
  { id: "validation-20", scene: twoFighters(), request: podiums(null, 0), status: 404, body: detail("Torneo no encontrado") },
  { id: "validation-21", scene: twoFighters(), request: loadRound(1, 1, -5, -3), status: 201, body: { red_points: -5, blue_points: -3, round_winner_id: 2 } },
  { id: "validation-22", scene: twoFighters(), request: roundWithBody('{"round_number":1,"red_points":5,"blue_points":3,"otro":1}'), status: 201 },
  { id: "validation-23", scene: twoFighters(withdrawal(1, 2)), request: roundWithBody('{"round_number":1,"red_points":5,"blue_points":5}', "table", 99), status: 404, body: detail("Combate no encontrado") },
  { id: "validation-24", scene: twoFighters(), request: roundWithBody("", null), status: 401, body: detail("No autenticado: falta el token de acceso") },
  { id: "validation-25", scene: twoFighters(), request: loadRound(1, "01", "1_000", 3), status: 201, body: { round_number: 1, red_points: 1000 } },
  { id: "validation-26", scene: twoFighters(), request: loadRound(1, 1, "1.", 3), status: 422, body: red("int_parsing", WHOLE, "1.") },
  { id: "validation-27", scene: twoFighters(), request: { ...loadRound(1, 1, 5, 3), contentType: null }, status: 422, body: { detail: [problem("model_attributes_type", ["body"], "Tiene que ser un objeto JSON", '{"round_number":1,"red_points":5,"blue_points":3}')] } },
  { id: "validation-28", scene: twoFighters(), request: forfeit(1, 0), status: 422, body: { detail: [problem("greater_than_equal", ["body", "athlete_id"], "Tiene que ser 1 o más", 0, { ge: 1 })] } },
  { id: "validation-29", scene: twoFighters(), request: loadRound(1, 1, 2147483647, -2147483648), status: 201, body: { red_points: 2147483647, blue_points: -2147483648, round_winner_id: 1 } },
  { id: "validation-30", scene: twoFighters(), request: loadRound(1, 1, -2147483649, 3), status: 422, body: red("greater_than_equal", "Tiene que ser -2147483648 o más", -2147483649, { ge: -2147483648 }) },
  { id: "validation-31", scene: people, request: createUser({ username: 5 }), ...wrong(inBody("string_type", "username", "Tiene que ser un texto", 5)) },
  { id: "validation-32", scene: people, request: createUser({ password: null }), ...wrong(inBody("string_type", "password", "Tiene que ser un texto", null)) },
  { id: "validation-33", scene: people, request: createUser({ username: "" }), ...wrong(NO_NAME) },
  { id: "validation-52", scene: people, request: createUser({ username: "   " }), ...wrong({ ...NO_NAME, input: "   " }) },
  { id: "validation-53", scene: people, request: createUser({ username: "mesa\ud800", password: "12345678\ud800" }), ...wrong(inBody("string_type", "username", "Tiene que ser un texto", "mesa\ud800"), inBody("string_type", "password", "Tiene que ser un texto", "12345678\ud800")) },
  { id: "validation-34", scene: people, request: updateUser(1, { password: "1234567" }), ...wrong(tooShort("1234567")) },
  { id: "validation-35", scene: people, request: createUser({ password: "🥋".repeat(7) }), ...wrong(tooShort("🥋".repeat(7))) },
  { id: "validation-36", scene: people, request: createUser({ username: "x".repeat(61) }), ...wrong(inBody("string_too_long", "username", "Puede tener hasta 60 caracteres", "x".repeat(61), { max_length: 60 })) },
  { id: "validation-37", scene: people, request: updateUser(1, { password: "x".repeat(129) }), ...wrong(inBody("string_too_long", "password", "Puede tener hasta 128 caracteres", "x".repeat(129), { max_length: 128 })) },
  { id: "validation-38", scene: people, request: createUser({ roles: "awards" }), ...wrong(inBody("list_type", "roles", "Tiene que ser una lista", "awards")) },
  { id: "validation-39", scene: people, request: updateUser(1, { roles: [] }), ...wrong(NO_ROLES) },
  { id: "validation-40", scene: people, request: createUser({ roles: Array(6).fill("x") }), ...wrong(inBody("too_long", "roles", "Puede tener hasta 5 elementos", Array(6).fill("x"), { field_type: "List", max_length: 5, actual_length: 6 })) },
  { id: "validation-41", scene: people, request: createUser({ roles: ["ADMIN", "awards", 1] }), ...wrong(wrongRole(0, "ADMIN"), wrongRole(2, 1)) },
  { id: "validation-42", scene: people, request: updateUser(1, { roles: ["awards", "awards"] }), ...wrong(inBody("value_error", "roles", "Un rol no puede repetirse", ["awards", "awards"], { error: {} })) },
  { id: "validation-43", scene: people, request: createUser({ roles: ["awards", "awards", "x"] }), ...wrong(wrongRole(2, "x")) },
  { id: "validation-44", scene: people, request: updateUser(1, { is_active: " true " }), ...wrong(inBody("bool_parsing", "is_active", YES_OR_NO, " true ")) },
  { id: "validation-45", scene: people, request: updateUser(1, { is_active: 2 }), ...wrong(inBody("bool_parsing", "is_active", YES_OR_NO, 2)) },
  { id: "validation-46", scene: people, request: updateUser(1, { is_active: 1.5 }), ...wrong(inBody("bool_type", "is_active", YES_OR_NO, 1.5)) },
  { id: "validation-47", scene: people, request: updateUser(1, { zeta: 1, is_active: "quizá", alfa: 2 }), ...wrong(inBody("bool_parsing", "is_active", YES_OR_NO, "quizá"), inBody("extra_forbidden", "zeta", "Este campo no existe", 1), inBody("extra_forbidden", "alfa", "Este campo no existe", 2)) },
  { id: "validation-48", scene: people, request: createUser({ roles: [], password: "corta", username: "" }), ...wrong(NO_NAME, tooShort("corta"), NO_ROLES) },
  { id: "validation-49", scene: people, request: updateUser(1, { is_active: 0 }), status: 200, body: { is_active: false } },
  { id: "validation-50", scene: people, request: updateUser(1, { is_active: "OFF" }), status: 200, body: { is_active: false } },
  { id: "validation-51", scene: people, request: updateUser(2, { is_active: "Yes" }), status: 200, body: { is_active: true } },
  { id: "validation-54", scene: twoFighters(), request: { ...forfeit(1, 1, {}, null), method: "GET", body: undefined }, ...notAccepted("GET", "DELETE, POST") },
  { id: "validation-55", scene: twoFighters(), request: { ...start(null), method: "DELETE" }, ...notAccepted("DELETE", "POST") },
  { id: "validation-56", scene: twoFighters(), request: { ...seeBracket(1), method: "PUT" }, ...notAccepted("PUT", "GET") },
  { id: "validation-57", scene: twoFighters(), request: seenAt("/clubs/"), ...sentTo("/api/v1/clubs") },
  { id: "validation-58", scene: twoFighters(), request: call("get_club", "GET", "/clubs/1/", null), ...sentTo("/api/v1/clubs/1") },
  { id: "validation-59", scene: twoFighters(), request: call("list_athletes", "GET", "/athletes/?q=%C3%B1&limit=5", null), ...sentTo("/api/v1/athletes?q=%C3%B1&limit=5") },
  { id: "validation-60", scene: twoFighters(), request: call("create_club", "POST", "/clubs/", "admin", { name: "Cóndores" }), ...sentTo("/api/v1/clubs"), count: { clubs: 3 } },
  { id: "validation-61", scene: twoFighters(), request: seenAt("/clubs///"), ...sentTo("/api/v1/clubs") },
  { id: "validation-62", scene: twoFighters(), request: call("start_tournament", "DELETE", "/tournaments/1/start/", null), ...sentTo("/api/v1/tournaments/1/start") },
  { id: "validation-63", scene: twoFighters(), request: { operation: "health_check", method: "GET", path: "/health/", who: null }, ...sentTo("/health") },
  { id: "validation-64", scene: twoFighters(), request: seenAt("/nada/"), ...NO_ROUTE },
  { id: "validation-65", scene: twoFighters(), request: seenAt("/clubs/1/nada/"), ...NO_ROUTE },
];
