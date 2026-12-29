import { type Case, detail, forfeit, loadRound, podiums, roundWithBody, seeBracket, twoFighters, undo, withdrawal } from "./scene.ts";

const problem = (type: string, loc: string[], msg: string, input: unknown, ctx?: object) => ({ type, loc, msg, input, ...(ctx ? { ctx } : {}) });
const red = (type: string, msg: string, input: unknown, ctx?: object) => ({ detail: [problem(type, ["body", "red_points"], msg, input, ctx)] });
const WHOLE = "Tiene que ser un número entero";
const METHODS = "Tiene que ser uno de: 'points', 'withdrawal' o 'disqualification'";
const next = (expected: number, sent: number) => detail(`El round que sigue es el ${expected}, no el ${sent}; recargá el combate`);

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
];
