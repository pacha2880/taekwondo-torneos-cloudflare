import { refusedTo } from "./areas.ts";
import { NEXT_WEEK } from "./athlete_update.ts";
import { PRIVATE } from "./athletes.ts";
import { SECRET_ATHLETE } from "./calls.ts";
import { above, badPathId, below, BROKEN_JSON, EXPIRED, inBody, missing, NO_CATEGORY, NO_REGISTRATION, problems, REGISTRANTS_ARE_SECRET } from "./errors.ts";
import { poomsae, scores } from "./medals.ts";
import { AWARDS, STAFF } from "./registrations.ts";
import { clearAbsence, correctScore, markAbsence, recordScore, seePoomsaeRanking, seeScoreCorrections } from "./requests.ts";
import { athlete, type Case, category, detail, NOW_SHOWN, NOW_STORED, podiums, registration, type Request, type Row, type Scene, withTournament } from "./scene.ts";

const NOT_POOMSAE = detail("La inscripción no es de poomsae");
const TIED = detail("Otro competidor de la categoría ya tiene ese puntaje: cargá el del desempate");
const SCORE_FORMAT = "El puntaje tiene que ser un número finito con 4 decimales como máximo";
const NOT_A_NUMBER = "Tiene que ser un número";
const HALF_AN_HOUR_AGO = "2026-11-15 13:30:00.000000";
const HALF_AN_HOUR_AGO_SHOWN = "2026-11-15T13:30:00Z";
const SECOND_CATEGORY = category(2, { discipline: "POOMSAE", gender: "FEMALE" });

const score = (id: number, value: number, values: Row = {}): Row => ({ id, registration_id: id, score: value, recorded_by: "table", recorded_at: HALF_AN_HOUR_AGO, ...values });
const correction = (id: number, previous_score: number, values: Row = {}): Row => ({ id, registration_id: 1, corrected_by: "admin", corrected_at: "2026-11-15 13:40:00.000000", previous_score, ...values });
const competitors = (...states: Row[]) => states.map((state, index) => registration(index + 1, { weigh_in_status: "NOT_REQUIRED", ...state }));
const recent = (values: (number | null)[], more: Scene = {}) => scores(values, { poomsae_scores: values.flatMap((value, index) => (value === null ? [] : [score(index + 1, value)])), ...more });
const absent = (reason = "NO_SHOW") => recent([null, 8], { registrations: competitors({ poomsae_absence: reason }, {}) });
const at = (status: string, base: Scene) => withTournament({ status }, base);
const open = (base: Scene) => withTournament({ status: "REGISTRATION_OPEN", registration_deadline: NEXT_WEEK }, base);
const sparring = () => recent([null], { categories: [category(1)] });
const bothPoomsae = (values: (number | null)[]) => recent(values, { categories: [poomsae, SECOND_CATEGORY], registrations: competitors({}, { category_id: 2 }) });
const saved = (value: number, values: Row = {}): Case["after"] => ({ poomsae_scores: { 1: { registration_id: 1, score: value, recorded_by: "table", recorded_at: HALF_AN_HOUR_AGO, ...values } } });
const stays = (reason: string | null) => ({ registrations: { 1: { poomsae_absence: reason } } });
const rejects = (id: string, scene: Scene, request: Request, status: number, body: object, after: Case["after"] = {}): Case => ({ id, scene, request, status, body, after });
const accepts = (id: string, scene: Scene, request: Request, body: object, after: Case["after"] = {}, before: Request[] = []): Case => ({ id, scene, before, request, status: 200, body, after });

const RECORD_IN_PROGRESS = detail("El puntaje de poomsae solo se carga con el torneo en curso");
const MARK_IN_PROGRESS = detail("El ausente de poomsae solo se marca con el torneo en curso");
const CLEAR_IN_PROGRESS = detail("El ausente de poomsae solo se quita con el torneo en curso");
const CORRECT_IN_PROGRESS = detail("Solo se puede corregir un puntaje con el torneo en curso");
const MARKED_ABSENT = detail("El competidor está marcado ausente: quitá la marca para cargarle puntaje");
const wrongScore = (id: string, send: (body: unknown) => Request, body: unknown, ...found: object[]) => rejects(id, recent([null, 8]), send(body), 422, problems(...found), { poomsae_scores: { 2: { score: 8 } } });

const recording: Case[] = [
  accepts("score-01", recent([null, 8]), recordScore({ score: 7.835 }), { registration_id: 1, score: 7.835, recorded_by: "table", recorded_at: NOW_SHOWN, corrections: [] }, { poomsae_scores: { 3: { registration_id: 1, score: 7.835, recorded_by: "table", recorded_at: NOW_STORED } } }),
  accepts("score-02", recent([7.835]), recordScore({ score: 7.835 }, "chief"), { score: 7.835, recorded_by: "table", recorded_at: HALF_AN_HOUR_AGO_SHOWN }, saved(7.835)),
  rejects("score-03", recent([7.835]), recordScore({ score: 7.836 }), 409, detail("El competidor ya tiene puntaje: lo corrige el admin"), saved(7.835)),
  rejects("score-04", recent([null]), recordScore({ score: 7 }, "table", 99), 404, NO_REGISTRATION),
  rejects("score-05", sparring(), recordScore({ score: 7 }), 422, NOT_POOMSAE),
  rejects("score-06", at("FINISHED", sparring()), recordScore({ score: 7 }), 422, NOT_POOMSAE),
  rejects("score-07", at("FINISHED", recent([7])), recordScore({ score: 7 }), 409, RECORD_IN_PROGRESS, saved(7)),
  rejects("score-08", at("WEIGH_IN", recent([null])), recordScore({ score: 7 }), 409, RECORD_IN_PROGRESS),
  rejects("score-09", absent(), recordScore({ score: 7 }), 409, MARKED_ABSENT, stays("NO_SHOW")),
  rejects("score-10", absent(), recordScore({ score: 8 }), 409, MARKED_ABSENT),
  rejects("score-11", recent([null, 8]), recordScore({ score: 8 }), 422, TIED),
  accepts("score-12", bothPoomsae([null, 8]), recordScore({ score: 8 }), { score: 8 }),
  accepts("score-13", recent([null, 7.8351]), recordScore({ score: 7.835 }), { score: 7.835 }),
  accepts("score-14", recent([null, 8]), recordScore({ score: 0 }), { score: 0 }),
  accepts("score-15", recent([null, 8]), recordScore({ score: 10 }), { score: 10 }),
  accepts("score-16", recent([null, 8]), recordScore({ score: " 9.1234 ", recorded_by: "otro" }), { score: 9.1234, recorded_by: "table" }),
  wrongScore("score-17", recordScore, { score: 10.1 }, above("score", 10, 10.1)),
  wrongScore("score-18", recordScore, { score: -0.1 }, below("score", 0, -0.1)),
  wrongScore("score-19", recordScore, { score: 7.83555 }, inBody("value_error", "score", SCORE_FORMAT, 7.83555, { error: {} })),
  wrongScore("score-20", recordScore, {}, missing("score", {})),
  wrongScore("score-21", recordScore, { score: null }, inBody("float_type", "score", NOT_A_NUMBER, null)),
  wrongScore("score-22", recordScore, { score: "7,8" }, inBody("float_parsing", "score", NOT_A_NUMBER, "7,8")),
  rejects("score-23", recent([null]), recordScore("{", null), 422, BROKEN_JSON),
  rejects("score-24", recent([null]), recordScore({ score: 7 }, "table", "abc"), 422, problems(badPathId("registration_id", "abc"))),
  refusedTo("score-25", recent([7]), recordScore({ score: 7 }, "inspector"), saved(7)),
  refusedTo("score-26", recent([7], STAFF), recordScore({ score: 7 }, AWARDS), saved(7)),
  refusedTo("score-27", recent([7]), recordScore({ score: 7 }, null), saved(7)),
  accepts("score-28", recent([null]), recordScore({ score: 7 }, "chief"), { recorded_by: "chief" }, { poomsae_scores: { 1: { recorded_by: "chief" } } }),
  accepts("score-29", recent([null], { poomsae_score_corrections: [correction(1, 6), correction(2, 6.5, { corrected_at: "2026-11-15 13:50:00.000000" })] }), recordScore({ score: 7 }), { score: 7, recorded_at: NOW_SHOWN, corrections: [{ previous_score: 6 }, { previous_score: 6.5 }] }),
  accepts("score-30", recent([null, 8]), podiums(), [{ gold: { id: 1 }, silver: { id: 2 } }], {}, [podiums(), recordScore({ score: 9 })]),
  rejects("score-31", at("DRAFT", recent([null])), recordScore({ score: 7 }), 409, RECORD_IN_PROGRESS),
];

const ONE_OF_THE_REASONS = "Tiene que ser uno de: 'no_show' o 'withdrawn'";
const wrongReason = (id: string, body: unknown, found: object) => rejects(id, recent([null]), markAbsence(body), 422, problems(found), stays(null));
const reasonProblem = (input: unknown) => inBody("enum", "reason", ONE_OF_THE_REASONS, input, { expected: "'no_show' or 'withdrawn'" });

const marking: Case[] = [
  accepts("absence-01", recent([null]), markAbsence(), { registration_id: 1, reason: "no_show" }, stays("NO_SHOW")),
  accepts("absence-02", absent(), markAbsence({ reason: "withdrawn" }), { registration_id: 1, reason: "withdrawn" }, stays("WITHDRAWN")),
  rejects("absence-03", recent([7]), markAbsence(), 409, detail("El competidor ya tiene puntaje: el admin lo corrige a nulo primero"), stays(null)),
  rejects("absence-04", recent([null]), markAbsence({ reason: "no_show" }, "table", 99), 404, NO_REGISTRATION),
  rejects("absence-05", sparring(), markAbsence(), 422, NOT_POOMSAE, stays(null)),
  rejects("absence-06", at("FINISHED", sparring()), markAbsence(), 422, NOT_POOMSAE),
  rejects("absence-07", at("FINISHED", recent([null])), markAbsence(), 409, MARK_IN_PROGRESS, stays(null)),
  rejects("absence-08", at("WEIGH_IN", recent([null])), markAbsence(), 409, MARK_IN_PROGRESS, stays(null)),
  wrongReason("absence-09", { reason: "NO_SHOW" }, reasonProblem("NO_SHOW")),
  wrongReason("absence-10", { reason: null }, reasonProblem(null)),
  wrongReason("absence-11", {}, missing("reason", {})),
  rejects("absence-12", recent([null]), markAbsence("{", null), 422, BROKEN_JSON),
  rejects("absence-13", recent([null]), markAbsence({ reason: "no_show" }, "table", "abc"), 422, problems(badPathId("registration_id", "abc"))),
  refusedTo("absence-14", recent([null]), markAbsence({ reason: "no_show" }, "inspector"), stays(null)),
  refusedTo("absence-15", recent([null]), markAbsence({ reason: "no_show" }, null), stays(null)),
  accepts("absence-16", recent([null]), markAbsence({ reason: "withdrawn" }, "chief"), { reason: "withdrawn" }, stays("WITHDRAWN")),
  rejects("absence-17", at("DRAFT", recent([null])), markAbsence(), 409, MARK_IN_PROGRESS, stays(null)),
];

const clears = (id: string, scene: Scene, request = clearAbsence(), after: Case["after"] = stays(null)): Case => ({ id, scene, request, status: 204, body: null, after });

const clearing: Case[] = [
  clears("clearabsence-01", absent()),
  clears("clearabsence-02", recent([null])),
  clears("clearabsence-03", recent([7]), clearAbsence(), { ...stays(null), ...saved(7) }),
  rejects("clearabsence-04", recent([null]), clearAbsence(99), 404, NO_REGISTRATION),
  rejects("clearabsence-05", at("FINISHED", sparring()), clearAbsence(), 422, NOT_POOMSAE),
  rejects("clearabsence-06", at("FINISHED", absent()), clearAbsence(), 409, CLEAR_IN_PROGRESS, stays("NO_SHOW")),
  rejects("clearabsence-07", at("WEIGH_IN", recent([null])), clearAbsence(), 409, CLEAR_IN_PROGRESS),
  accepts("clearabsence-08", absent(), recordScore({ score: 7 }), { score: 7 }, stays(null), [clearAbsence()]),
  rejects("clearabsence-09", absent(), clearAbsence("abc"), 422, problems(badPathId("registration_id", "abc"))),
  refusedTo("clearabsence-10", absent(), clearAbsence(1, "inspector"), stays("NO_SHOW")),
  refusedTo("clearabsence-11", absent(), clearAbsence(1, null), stays("NO_SHOW")),
  clears("clearabsence-12", absent("WITHDRAWN"), clearAbsence(1, "chief")),
  rejects("clearabsence-13", at("DRAFT", recent([null])), clearAbsence(), 409, CLEAR_IN_PROGRESS),
];

const NO_SCORE = detail("El competidor no tiene puntaje que corregir");
const TOO_LATE = detail("Pasó el plazo para corregir este puntaje");
const recordedAt = (recorded_at: string, values: Row = {}) => withTournament(values, recent([7], { poomsae_scores: [score(1, 7, { recorded_at })] }));
const logged = (previous_score: number, values: Row = {}, id = 1) => ({ poomsae_score_corrections: { [id]: { registration_id: 1, corrected_by: "admin", corrected_at: NOW_STORED, previous_score, ...values } } });

const correcting: Case[] = [
  accepts("scorecorrect-01", recent([7, 8]), correctScore({ score: 9.5 }), { registration_id: 1, score: 9.5, recorded_by: "table", recorded_at: HALF_AN_HOUR_AGO_SHOWN, corrections: [{ corrected_by: "admin", corrected_at: NOW_SHOWN, previous_score: 7 }] }, { ...saved(9.5), ...logged(7) }),
  { id: "scorecorrect-02", scene: recent([7, 8]), before: [correctScore({ score: null })], request: seePoomsaeRanking(), status: 200, body: [{ registration_id: 2, place: 1 }, { registration_id: 1, score: null, place: null }], after: logged(7) },
  { id: "scorecorrect-03", scene: recent([7]), request: correctScore({ score: null }), status: 204, body: null, after: logged(7) },
  accepts("scorecorrect-04", recent([7]), recordScore({ score: 6 }), { score: 6, recorded_by: "table", recorded_at: NOW_SHOWN, corrections: [{ previous_score: 7 }] }, {}, [correctScore({ score: null })]),
  accepts("scorecorrect-05", recent([7]), correctScore({ score: 6 }), { score: 6, recorded_at: HALF_AN_HOUR_AGO_SHOWN, corrections: [{ previous_score: 7 }, { previous_score: 9 }] }, logged(9, {}, 2), [correctScore({ score: 9 })]),
  accepts("scorecorrect-06", recent([7]), correctScore({ score: 7 }), { score: 7, corrections: [{ previous_score: 7 }] }, logged(7)),
  rejects("scorecorrect-07", recent([null, 8]), correctScore({ score: 7 }), 409, NO_SCORE),
  rejects("scorecorrect-08", absent(), correctScore({ score: null }), 409, NO_SCORE, stays("NO_SHOW")),
  rejects("scorecorrect-09", recent([7]), correctScore({ score: 6 }, "admin", 99), 404, NO_REGISTRATION),
  rejects("scorecorrect-10", at("FINISHED", sparring()), correctScore({ score: 6 }), 422, NOT_POOMSAE),
  rejects("scorecorrect-11", at("FINISHED", recent([7])), correctScore({ score: 6 }), 409, CORRECT_IN_PROGRESS, saved(7)),
  rejects("scorecorrect-12", at("FINISHED", recent([null])), correctScore({ score: 6 }), 409, CORRECT_IN_PROGRESS),
  rejects("scorecorrect-13", recordedAt("2026-11-15 13:29:59.999000"), correctScore({ score: 6 }), 409, TOO_LATE, saved(7, { recorded_at: "2026-11-15 13:29:59.999000" })),
  rejects("scorecorrect-14", recordedAt("2026-11-15 13:29:59.999000"), correctScore({ score: null }), 409, TOO_LATE, saved(7, { recorded_at: "2026-11-15 13:29:59.999000" })),
  rejects("scorecorrect-15", withTournament({ correction_window_minutes: 29 }, recent([7])), correctScore({ score: 6 }), 409, TOO_LATE, saved(7)),
  accepts("scorecorrect-16", recordedAt("2026-11-15 10:00:00.000000", { correction_window_minutes: 240 }), correctScore({ score: 6 }), { score: 6, recorded_at: "2026-11-15T10:00:00Z" }),
  rejects("scorecorrect-17", recent([7, 8]), correctScore({ score: 8 }), 422, TIED, saved(7)),
  rejects("scorecorrect-18", withTournament({ correction_window_minutes: 29 }, recent([7, 8])), correctScore({ score: 8 }), 409, TOO_LATE, saved(7)),
  accepts("scorecorrect-19", bothPoomsae([7, 8]), correctScore({ score: 8 }), { score: 8 }),
  wrongScore("scorecorrect-20", correctScore, {}, missing("score", {})),
  wrongScore("scorecorrect-21", correctScore, { score: 10.5 }, above("score", 10, 10.5)),
  rejects("scorecorrect-22", recent([7]), correctScore("{", null), 422, BROKEN_JSON),
  rejects("scorecorrect-23", recent([7]), correctScore({ score: 6 }, "admin", "abc"), 422, problems(badPathId("registration_id", "abc"))),
  refusedTo("scorecorrect-24", recent([7]), correctScore({ score: 6 }, "table"), saved(7)),
  refusedTo("scorecorrect-25", recent([7]), correctScore({ score: 6 }, null), saved(7)),
  accepts("scorecorrect-26", recent([7]), correctScore({ score: 6 }, "chief"), { recorded_by: "table", corrections: [{ corrected_by: "chief" }] }, { ...saved(6), ...logged(7, { corrected_by: "chief" }) }),
  accepts("scorecorrect-27", recent([7, 8]), podiums(), [{ gold: { id: 1 }, silver: { id: 2 } }], {}, [podiums(), correctScore({ score: 9 })]),
  accepts("scorecorrect-28", recent([7, 8]), podiums(), [{ gold: { id: 2 }, silver: null }], {}, [podiums(), correctScore({ score: null })]),
  rejects("scorecorrect-29", at("DRAFT", recent([null])), correctScore({ score: 7 }), 409, CORRECT_IN_PROGRESS),
];

const LATER = "2026-11-15 13:50:00.123000";
const listingLog: Case[] = [
  accepts("scorelog-01", recent([6.5], { poomsae_score_corrections: [correction(1, 7), correction(2, 6, { corrected_by: "chief", corrected_at: LATER })] }), seeScoreCorrections(), [{ corrected_by: "admin", corrected_at: "2026-11-15T13:40:00Z", previous_score: 7 }, { corrected_by: "chief", corrected_at: "2026-11-15T13:50:00.123000Z", previous_score: 6 }]),
  accepts("scorelog-02", recent([7]), seeScoreCorrections(), []),
  accepts("scorelog-03", recent([null], { poomsae_score_corrections: [correction(1, 7)] }), seeScoreCorrections(), [{ previous_score: 7 }]),
  accepts("scorelog-04", recent([5, 8], { poomsae_score_corrections: [correction(1, 1, { corrected_at: LATER }), correction(2, 2), correction(3, 3), correction(4, 4, { registration_id: 2 })] }), seeScoreCorrections(), [{ previous_score: 2 }, { previous_score: 3 }, { previous_score: 1 }]),
  accepts("scorelog-05", sparring(), seeScoreCorrections(), []),
  accepts("scorelog-06", at("FINISHED", recent([5], { poomsae_score_corrections: [correction(1, 7)] })), seeScoreCorrections(1, "chief"), [{ previous_score: 7 }]),
  rejects("scorelog-07", recent([7]), seeScoreCorrections(99), 404, NO_REGISTRATION),
  rejects("scorelog-08", recent([7]), seeScoreCorrections("abc"), 422, problems(badPathId("registration_id", "abc"))),
  refusedTo("scorelog-09", recent([7]), seeScoreCorrections(1, "table"), {}),
  refusedTo("scorelog-10", recent([7]), seeScoreCorrections(1, null), {}),
];

const named = (names: string[], states: Row[] = []) =>
  recent(names.map(() => null), { athletes: names.map((name, index) => athlete(index + 1, 1, name)), registrations: competitors(...names.map((_, index) => states[index] ?? {})) });
const inOrder = (...registrationIds: number[]) => registrationIds.map((registration_id) => ({ registration_id, score: null, place: null }));
const ABSENT = { poomsae_absence: "WITHDRAWN" };

const rankings: Case[] = [
  accepts("poomsaeranking-01", recent([7.5, 9, null, 8.25, null, 6], { registrations: competitors({}, {}, { poomsae_absence: "NO_SHOW" }, {}, {}, {}) }), seePoomsaeRanking(), [
    { registration_id: 2, athlete_id: 2, name: "Atleta 2", club_name: "Águila", score: 9, place: 1, absence: null },
    { registration_id: 4, athlete_id: 4, name: "Atleta 4", club_name: "Zorros", score: 8.25, place: 2, absence: null },
    { registration_id: 1, score: 7.5, place: 3 },
    { registration_id: 6, score: 6, place: 4 },
    { registration_id: 5, athlete_id: 5, name: "Atleta 5", club_name: "Águila", score: null, place: null, absence: null },
    { registration_id: 3, name: "Atleta 3", score: null, place: null, absence: "no_show" },
  ]),
  accepts("poomsaeranking-02", named(["ana", "Zoe", "Ana", "Zoe"]), seePoomsaeRanking(), inOrder(3, 2, 4, 1)),
  accepts("poomsaeranking-03", named(["Beto", "Carla", "Ana", "Zoe"], [ABSENT, {}, { poomsae_absence: "NO_SHOW" }]), seePoomsaeRanking(), [{ registration_id: 2 }, { registration_id: 4 }, { registration_id: 3, absence: "no_show" }, { registration_id: 1, absence: "withdrawn" }]),
  accepts("poomsaeranking-04", recent([]), seePoomsaeRanking(), []),
  accepts("poomsaeranking-05", recent([1]), seePoomsaeRanking(), [{ score: 1, place: 1 }]),
  accepts("poomsaeranking-06", at("WEIGH_IN", recent([null])), seePoomsaeRanking(), inOrder(1)),
  accepts("poomsaeranking-07", at("FINISHED", recent([8])), seePoomsaeRanking(), [{ place: 1 }]),
  rejects("poomsaeranking-08", open(recent([null])), seePoomsaeRanking(), 403, REGISTRANTS_ARE_SECRET),
  rejects("poomsaeranking-09", open(recent([null])), seePoomsaeRanking(1, "table"), 403, REGISTRANTS_ARE_SECRET),
  accepts("poomsaeranking-10", open(recent([null])), seePoomsaeRanking(1, "chief"), inOrder(1)),
  rejects("poomsaeranking-11", at("DRAFT", recent([null])), seePoomsaeRanking(), 404, NO_CATEGORY),
  rejects("poomsaeranking-12", at("DRAFT", recent([null])), seePoomsaeRanking(1, "table"), 404, NO_CATEGORY),
  accepts("poomsaeranking-13", at("DRAFT", recent([null])), seePoomsaeRanking(1, "admin"), inOrder(1)),
  rejects("poomsaeranking-14", recent([8]), seePoomsaeRanking(99), 404, NO_CATEGORY),
  rejects("poomsaeranking-15", sparring(), seePoomsaeRanking(), 422, detail("La categoría no es de poomsae")),
  rejects("poomsaeranking-16", open(sparring()), seePoomsaeRanking(), 403, REGISTRANTS_ARE_SECRET),
  rejects("poomsaeranking-17", recent([8]), seePoomsaeRanking(1, "expired"), 401, EXPIRED),
  rejects("poomsaeranking-18", recent([8]), seePoomsaeRanking("abc"), 422, problems(badPathId("category_id", "abc"))),
  { id: "poomsaeranking-19", scene: recent([8], { athletes: [SECRET_ATHLETE] }), request: seePoomsaeRanking(), status: 200, body: [{ registration_id: 1, score: 8 }], absent: PRIVATE },
  accepts("poomsaeranking-20", bothPoomsae([7, 8]), seePoomsaeRanking(2), [{ registration_id: 2, place: 1 }]),
  accepts("poomsaeranking-21", withTournament({ status: "REGISTRATION_OPEN", registration_deadline: NOW_STORED }, recent([null])), seePoomsaeRanking(), inOrder(1)),
];

export const poomsaeScores = [...recording, ...marking, ...clearing, ...correcting, ...listingLog, ...rankings];
