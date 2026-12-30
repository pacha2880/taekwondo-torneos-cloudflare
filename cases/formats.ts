import { above, below, inBody, problems } from "./errors.ts";
import { createTournament, editTournament, listCategories, replaceStructure } from "./requests.ts";
import { type Case, category, detail, scene, tournament } from "./scene.ts";

const NOT_A_DATE = "Tiene que ser una fecha AAAA-MM-DD";
const NOT_A_MOMENT = "Tiene que ser una fecha y hora ISO 8601";
const NO_ZONE = "Tiene que llevar zona horaria (por ejemplo Z o -04:00)";
const WHOLE = "Tiene que ser un número entero";
const draft = scene({ tournaments: [tournament(1, "DRAFT", { registration_deadline: null })] });

const withDate = (date: unknown) => createTournament({ name: "Copa", date, location: "Oruro" });
const readDate = (id: string, date: unknown, shown: string): Case => ({ id, scene: {}, request: withDate(date), status: 201, body: { date: shown }, after: { tournaments: { 1: { date: shown } } } });
const badDate = (id: string, date: unknown, type: string): Case => ({ id, scene: {}, request: withDate(date), status: 422, body: problems(inBody(type, "date", NOT_A_DATE, date)) });

const dates: Case[] = [
  readDate("date-01", "2024-02-29", "2024-02-29"),
  badDate("date-02", "2026-02-30", "date_from_datetime_parsing"),
  readDate("date-03", "2026-11-15T00:00:00-04:00", "2026-11-15"),
  badDate("date-04", "2026-11-15T10:00:00", "date_from_datetime_inexact"),
  badDate("date-05", "2026-1-5", "date_from_datetime_parsing"),
  badDate("date-06", "", "date_from_datetime_parsing"),
  badDate("date-07", " 2026-11-15", "date_from_datetime_parsing"),
  badDate("date-08", "0000-01-01", "date_parsing"),
  readDate("date-09", "0001-01-01", "0001-01-01"),
  badDate("date-10", null, "date_type"),
  badDate("date-11", true, "date_type"),
  readDate("date-12", 1763164800, "2025-11-15"),
  readDate("date-13", "1763164800000", "2025-11-15"),
  badDate("date-14", 86401, "date_from_datetime_inexact"),
  badDate("date-15", "20261115", "date_from_datetime_inexact"),
  badDate("date-16", 253402300800000, "date_from_datetime_parsing"),
  readDate("date-17", "9999-12-31", "9999-12-31"),
  badDate("date-18", "2023-02-29", "date_from_datetime_parsing"),
  badDate("date-19", "0000-02-30", "date_from_datetime_parsing"),
  badDate("date-20", "0000-01-01T10:00", "date_from_datetime_inexact"),
  badDate("date-21", -62167219200000, "date_parsing"),
  badDate("date-22", -62135596800001, "date_from_datetime_inexact"),
];

const stored = (shown: string) => (shown.includes(".") ? shown : shown.replace("Z", ".000000Z")).replace("T", " ").replace("Z", "");
const readMoment = (id: string, matches_start_at: unknown, shown: string): Case => ({
  id, scene: draft, request: editTournament({ matches_start_at }), status: 200, body: { matches_start_at: shown }, after: { tournaments: { 1: { matches_start_at: stored(shown) } } },
});
const badMoment = (id: string, matches_start_at: unknown, type: string, msg = NOT_A_MOMENT): Case => ({ id, scene: draft, request: editTournament({ matches_start_at }), status: 422, body: problems(inBody(type, "matches_start_at", msg, matches_start_at)) });

const moments: Case[] = [
  readMoment("moment-01", "2026-11-15T09:00:00-04:00", "2026-11-15T13:00:00Z"),
  readMoment("moment-02", "2026-11-15 13:00z", "2026-11-15T13:00:00Z"),
  readMoment("moment-03", "2026-11-15T13:00:00.1234569Z", "2026-11-15T13:00:00.123456Z"),
  badMoment("moment-04", "2026-11-15T13:00:00", "timezone_aware", NO_ZONE),
  badMoment("moment-05", "2026-11-15", "timezone_aware", NO_ZONE),
  badMoment("moment-06", "abc", "datetime_from_date_parsing"),
  badMoment("moment-07", "2026-02-30T13:00:00Z", "datetime_from_date_parsing"),
  badMoment("moment-08", "2026-11-15T24:00:00Z", "datetime_from_date_parsing"),
  badMoment("moment-09", "2026-11-15T13:00:00+24:00", "datetime_from_date_parsing"),
  readMoment("moment-10", "2026-11-15T13:00:00+23:59", "2026-11-14T13:01:00Z"),
  readMoment("moment-11", "2026-11-15T13:00:00−0400", "2026-11-15T17:00:00Z"),
  badMoment("moment-12", "2026-11-15T13:00:00-04", "datetime_from_date_parsing"),
  readMoment("moment-13", "2026-11-15T13:00:00,5Z", "2026-11-15T13:00:00.500000Z"),
  badMoment("moment-14", "2026-11-15T13:00:00.Z", "datetime_from_date_parsing"),
  badMoment("moment-15", true, "datetime_type"),
  badMoment("moment-16", "0000-01-01T00:00:00Z", "datetime_parsing"),
  readMoment("moment-17", "9999-12-31T23:59:59Z", "9999-12-31T23:59:59Z"),
  badMoment("moment-18", "9999-12-31T23:59:59-04:00", "datetime_parsing"),
  badMoment("moment-19", "0001-01-01T00:00:00+04:00", "datetime_parsing"),
  badMoment("moment-20", "2026-11-15T13:00:00Z ", "datetime_from_date_parsing"),
  readMoment("moment-21", 1763164800, "2025-11-15T00:00:00Z"),
  readMoment("moment-22", 20000000000, "2603-10-11T11:33:20Z"),
  readMoment("moment-23", 20000000001, "1970-08-20T11:33:20.001000Z"),
  readMoment("moment-24", 1.1234567, "1970-01-01T00:00:01.123457Z"),
  readMoment("moment-25", "-0.5", "1969-12-31T23:59:59.500000Z"),
  badMoment("moment-26", "1e3", "datetime_from_date_parsing"),
  badMoment("moment-27", 253402300800000, "datetime_parsing"),
  badMoment("moment-28", -62135596800001, "datetime_parsing"),
  badMoment("moment-29", "253402300800000", "datetime_from_date_parsing"),
  badMoment("moment-30", "-62135596800001", "datetime_parsing"),
  badMoment("moment-31", "0000-01-01", "timezone_aware", NO_ZONE),
  readMoment("moment-32", -1.25, "1969-12-31T23:59:58.750000Z"),
];

const group = (minimums: object = {}) => ({ id: 1, name: "Única", from_grade: "kup_10", ...minimums });
const withWeights = (male: unknown[], minimums: object = {}) => replaceStructure({ grade_groups: [group(minimums)], age_divisions: [{ id: 2, name: "Cadete", from_age: 10, weight_limits: { male, female: [] } }] });
const readWeights = (id: string, sent: unknown[], read: number[]): Case => ({ id, scene: draft, request: withWeights(sent), status: 200, body: { age_divisions: [{}, { weight_limits: { male: read } }] } });
const badWeights = (id: string, type: string, msg: string, sent: unknown[], ctx?: object): Case => ({
  id, scene: draft, request: withWeights(sent), status: 422, body: problems(...sent.map((input, position) => inBody(type, ["age_divisions", 0, "weight_limits", "male", position], msg, input, ctx))),
});
const readScores = (id: string, minimums: object): Case => ({ id, scene: draft, request: withWeights([], minimums), status: 200, body: { grade_groups: [minimums] } });
const badScore = (id: string, input: unknown, problem: (field: (string | number)[], input: unknown) => object): Case => ({ id, scene: draft, request: withWeights([], { poomsae_min_gold: input }), status: 422, body: problems(problem(["grade_groups", 0, "poomsae_min_gold"], input)) });
const NOT_A_NUMBER = "Tiene que ser un número";
const WEIGHT = "El peso tiene que ser un número finito con un decimal como máximo";
const SCORE = "El puntaje tiene que ser un número finito con 4 decimales como máximo";
const FREE = { error: {} };

const numbers: Case[] = [
  readWeights("number-01", ["40.5", " 41 ", "4.2e1", "4_3"], [40.5, 41, 42, 43]),
  readWeights("number-02", [true, 2], [1, 2]),
  badWeights("number-03", "float_parsing", NOT_A_NUMBER, ["abc", "", "1,5", "0x10"]),
  badWeights("number-04", "float_type", NOT_A_NUMBER, [null, [], {}]),
  badWeights("number-05", "value_error", WEIGHT, [40.05], FREE),
  badWeights("number-06", "value_error", WEIGHT, ["inf", "nan"], FREE),
  { id: "number-07", scene: draft, request: replaceStructure(withWeights([777]).body!.replace("777", "1e999")), status: 422, body: problems({ type: "value_error", loc: ["body", "age_divisions", 0, "weight_limits", "male", 0], msg: WEIGHT, ctx: FREE }) },
  readWeights("number-08", [0.1], [0.1]),
  readScores("number-09", { poomsae_min_gold: 9.1234 }),
  badScore("number-10", 9.12345, (field, input) => inBody("value_error", field, SCORE, input, FREE)),
  readScores("number-11", { poomsae_min_gold: 10, poomsae_min_silver: 0 }),
  badScore("number-12", 10.1, (field, input) => above(field, 10, input)),
  badScore("number-13", -0.1, (field, input) => below(field, 0, input)),
  badScore("number-14", 10.12345, (field, input) => above(field, 10, input)),
  badScore("number-15", "nan", (field, input) => above(field, 10, input)),
];

const inQuery = (type: string, name: string, msg: string, input: string, ctx?: object) => ({ type, loc: ["query", name], msg, input, ...(ctx ? { ctx } : {}) });
const oneOf = (name: string, options: string[], input: string) => {
  const quoted = options.map((option) => `'${option}'`);
  return inQuery("enum", name, `Tiene que ser uno de: ${quoted.join(" o ")}`, input, { expected: quoted.join(" or ") });
};
const GENDERS = ["male", "female"];
const NOT_YES_OR_NO = "Tiene que ser true o false";
const two = scene({ tournaments: [tournament(1, "FINISHED"), tournament(2, "FINISHED")], categories: [category(1), category(2, { tournament_id: 2 })] });
const asked = (id: string, query: string, status: number, body: unknown, who: string | null = null): Case => ({ id, scene: two, request: listCategories(query, who), status, body });

const queries: Case[] = [
  asked("query-01", "?tournament_id=", 422, problems(inQuery("int_parsing", "tournament_id", WHOLE, ""))),
  asked("query-02", "?tournament_id=1&tournament_id=2", 200, [{ id: 2 }]),
  asked("query-03", "?tournament=1&tournament_id=2", 200, [{ id: 2 }]),
  asked("query-04", "?gender=MALE", 422, problems(oneOf("gender", GENDERS, "MALE"))),
  asked("query-05", "?has_registrants=si", 422, problems(inQuery("bool_parsing", "has_registrants", NOT_YES_OR_NO, "si"))),
  asked("query-06", "?has_registrants=YES", 200, [], "admin"),
  asked("query-07", "?has_registrants=&discipline=x&gender=&grade_group_id=1.5&tournament_id=x", 422, problems(
    inQuery("int_parsing", "tournament_id", WHOLE, "x"), inQuery("int_parsing", "grade_group_id", WHOLE, "1.5"), oneOf("gender", GENDERS, ""), oneOf("discipline", ["sparring", "poomsae"], "x"), inQuery("bool_parsing", "has_registrants", NOT_YES_OR_NO, ""),
  )),
  {
    id: "query-08", scene: draft, request: replaceStructure({ grade_groups: [], age_divisions: 5 }, { id: "abc", query: "?validate_only=x" }), status: 422,
    body: problems({ type: "int_parsing", loc: ["path", "tournament_id"], msg: WHOLE, input: "abc" }, inQuery("bool_parsing", "validate_only", NOT_YES_OR_NO, "x"), inBody("list_type", "age_divisions", "Tiene que ser una lista", 5)),
  },
  asked("query-09", "?gender=MALE", 401, detail("Token inválido"), "garbage"),
  asked("query-10", "?tournament_id=+1.0", 200, [{ id: 1 }]),
  asked("query-11", "?tournament_id=2147483648", 422, problems(inQuery("less_than_equal", "tournament_id", "Tiene que ser 2147483647 o menos", "2147483648", { le: 2147483647 }))),
];

export const formats = [...dates, ...moments, ...numbers, ...queries];
