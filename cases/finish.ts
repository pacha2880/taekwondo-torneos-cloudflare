import { badPathId, CHALLENGE, FORBIDDEN, MISSING_TOKEN, NO_TOURNAMENT, problems } from "./errors.ts";
import { finish, watchLive } from "./requests.ts";
import { athlete, automatic, bracket, type Case, category, detail, fourFighters, match, points, registration, type Request, type Row, type Scene, scene, tableWithEveryRoleButAdmin, tournament, twoFighters, withdrawal, withTournament } from "./scene.ts";

const NOT_IN_PROGRESS = detail("Solo se puede finalizar un torneo en curso");
const FULL_NAME = "Única · Cadete · Masculino · Hasta 40 kg";
const toPlayIn = (...names: string[]) => detail(`Quedan combates por jugar en: ${names.join(", ")}`);
const withoutScoreIn = (...names: string[]) => detail(`Faltan puntajes de poomsae en: ${names.join(", ")}`);

const finishes = (id: string, from: Scene, request = finish()): Case => ({ id, scene: from, request, status: 200, body: { id: 1, name: "Copa 1", status: "finished" }, after: { tournaments: { 1: { status: "FINISHED" } } } });
const rejects = (id: string, from: Scene, body: object, request: Request = finish(), status = 409): Case => ({ id, scene: from, request, status, body, after: { tournaments: { 1: { status: from.tournaments![0]!.status! } } } });

const people = [1, 2, 3, 4].map((id) => athlete(id, 1));
const fightIn = (bracketId: number, values: Row = {}) => match(bracketId, 1, 0, 1, 2, { bracket_id: bracketId, ...values });
const exhibition = (id: number, values: Row = {}) => bracket(2, { id, category_id: null, name: `Exhibición ${id}`, ...values });
const withExhibition = (values: Row) => scene({ athletes: people, brackets: [bracket(2), exhibition(2)], matches: [fightIn(1, points(1)), fightIn(2, values)] });
const poomsae = (id: number, values: Row = {}) => category(id, { discipline: "POOMSAE", ...values });
const score = (registrationId: number): Row => ({ id: registrationId, registration_id: registrationId, score: 7 + registrationId / 10, recorded_by: "table", recorded_at: "2026-11-15 13:30:00.000000" });
const entry = (id: number, category_id: number, values: Row = {}) => registration(id, { category_id, weigh_in_status: "NOT_REQUIRED", ...values });
const performed = (more: Scene) => scene({ athletes: people, categories: [poomsae(1)], ...more });
const oneWithoutScore = performed({ registrations: [entry(1, 1), entry(2, 1)], poomsae_scores: [score(1)] });
const finished = twoFighters(points(1));
const inStatus = (status: string, values: Row = {}) => withTournament({ status, ...values }, finished);

export const finishing: Case[] = [
  finishes("finish-01", finished),
  rejects("finish-02", twoFighters(), toPlayIn(FULL_NAME)),
  rejects(
    "finish-03",
    scene({
      athletes: people, categories: [category(1), category(2, { gender: "FEMALE" }), category(3, { weight_label: "Hasta 50 kg" })],
      brackets: [exhibition(1), exhibition(2), bracket(2, { id: 3, category_id: 2 }), bracket(2, { id: 4, category_id: 1 }), bracket(2, { id: 5, category_id: 3 })],
      matches: [fightIn(1), fightIn(2), fightIn(3), fightIn(4), fightIn(5, points(1))],
    }),
    toPlayIn(FULL_NAME, "Única · Cadete · Femenino · Hasta 40 kg", "Exhibición 1", "Exhibición 2"),
  ),
  rejects("finish-04", fourFighters(), toPlayIn(FULL_NAME)),
  rejects("finish-05", fourFighters(points(1), points(3)), toPlayIn(FULL_NAME)),
  finishes(
    "finish-06",
    scene({
      athletes: people, categories: [1, 2, 3, 4, 5].map((id) => category(id)), brackets: [1, 2, 3, 4, 5].map((id) => bracket(2, { id, category_id: id })),
      matches: [fightIn(1, points(1)), fightIn(2, withdrawal(1, 2)), fightIn(3, automatic(1)), fightIn(4, { status: "BYE", winner_id: 1, athlete_blue_id: null }), fightIn(5, { status: "NO_CONTEST" })],
    }),
  ),
  rejects("finish-07", withExhibition({}), toPlayIn("Exhibición 2")),
  finishes("finish-08", withExhibition(points(1))),
  rejects("finish-09", oneWithoutScore, withoutScoreIn("Poomsae · Única · Cadete · Masculino")),
  finishes("finish-10", performed({ registrations: [entry(1, 1), entry(2, 1, { poomsae_absence: "NO_SHOW" }), entry(3, 1, { poomsae_absence: "WITHDRAWN" })], poomsae_scores: [score(1)] })),
  rejects(
    "finish-11",
    performed({ categories: [poomsae(1), poomsae(2, { gender: "FEMALE" }), poomsae(3, { age_label: "Juvenil" })], registrations: [entry(1, 2), entry(2, 1), entry(3, 1), entry(4, 3)], poomsae_scores: [score(4)] }),
    withoutScoreIn("Poomsae · Única · Cadete · Masculino", "Poomsae · Única · Cadete · Femenino"),
  ),
  rejects("finish-12", twoFighters({}, { categories: [category(1), poomsae(2)], registrations: [registration(1), registration(2), entry(3, 2, { athlete_id: 1 })] }), toPlayIn(FULL_NAME)),
  finishes("finish-13", scene({ athletes: people, categories: [category(1, { age_division_id: 1, grade_group_id: null }), category(2)], registrations: [entry(1, 1), entry(2, 1), registration(3, { category_id: 2 })] })),
  finishes("finish-14", scene()),
  rejects("finish-15", inStatus("FINISHED"), NOT_IN_PROGRESS),
  rejects("finish-16", inStatus("REGISTRATION_OPEN"), NOT_IN_PROGRESS),
  rejects("finish-17", inStatus("DRAFT"), NOT_IN_PROGRESS),
  { id: "finish-18", scene: finished, request: finish(99), status: 404, body: NO_TOURNAMENT },
  finishes(
    "finish-19",
    twoFighters(points(1), {
      tournaments: [tournament(1, "IN_PROGRESS"), tournament(2, "IN_PROGRESS")], categories: [category(1), category(2, { tournament_id: 2 }), poomsae(3, { tournament_id: 2 })],
      registrations: [registration(1), registration(2), entry(3, 3, { athlete_id: 1 })],
      brackets: [bracket(2), bracket(2, { id: 2, category_id: 2, tournament_id: 2 }), exhibition(3, { tournament_id: 2 })], matches: [fightIn(1, points(1)), fightIn(2), fightIn(3)],
    }),
  ),
  rejects("finish-20", { ...finished, ...tableWithEveryRoleButAdmin }, FORBIDDEN, finish(1, "table"), 403),
  { ...rejects("finish-21", finished, MISSING_TOKEN, finish(1, null), 401), headers: CHALLENGE },
  finishes("finish-22", finished, finish(1, "chief")),
  { id: "finish-23", scene: finished, request: finish("abc"), status: 422, body: problems(badPathId("tournament_id", "abc")) },
  {
    id: "finish-24", scene: finished, request: watchLive(), status: 200,
    watched: [{ receives: ["retry: 3000", { event: "snapshot", data: { status: "in_progress" } }] }, { after: finish(), receives: [{ event: "snapshot", data: { status: "finished" } }] }],
  },
  rejects("finish-25", performed({ registrations: [entry(1, 1)], poomsae_score_corrections: [{ id: 1, registration_id: 1, corrected_by: "admin", corrected_at: "2026-11-15 13:40:00.000000", previous_score: 7 }] }), withoutScoreIn("Poomsae · Única · Cadete · Masculino")),
];
