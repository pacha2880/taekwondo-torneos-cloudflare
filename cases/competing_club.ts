import { enrolled, IN_SECOND, LIGHT, HEAVY, POOMSAE, running } from "./athlete_update.ts";
import { account } from "./family_access.ts";
import { AWARDS, STAFF } from "./registrations.ts";
import { changeCategory, createExhibition, editAthlete, editClub, editMyAthlete, enroll, enrollMine, listAwards, seeCandidates, seeClubMatches, seeLive, seePoomsaeRanking, seeQueue, seeRegistrants, seeScoresheet } from "./requests.ts";
import { athlete, bracket, type Case, category, match, NOW_STORED, podiums, points, ranking, registration, type Request, type Row, type Scene, scene, start, tournament, twoFighters } from "./scene.ts";

const ZORROS = 1, AGUILA = 2, OTHER = 3;
const CONFIRMED = { query: "?confirm_withdrawal=true" };
const IN_LIGHT = enrolled(1, LIGHT), IN_POOMSAE = enrolled(2, POOMSAE, { weigh_in_status: "NOT_REQUIRED" });
const ofAna = (statuses: string[], registrations: Row[], more: Scene = {}): Scene => running(statuses, registrations, { account_id: 1 }, { accounts: [account(1, "ana")], ...more });
const competeFor = (...clubs: number[]) => Object.fromEntries(clubs.map((club_id, index) => [index + 1, { club_id }]));
const toAguila = { family: (body: object = {}, more = {}) => editMyAthlete({ club_id: AGUILA, ...body }, more), administrator: (body: object = {}, more = {}) => editAthlete({ club_id: AGUILA, ...body }, more) };
const changing = (id: string, from: Scene, request: Request, ...clubs: number[]): Case => ({ id, scene: from, request, status: 200, body: { club_id: AGUILA, club: { name: "Águila" } }, after: { athletes: { 1: { club_id: AGUILA } }, registrations: competeFor(...clubs) } });
const keeping = (id: string, from: Scene, request: Request, ...clubs: number[]): Case => ({ id, scene: from, before: [request], request: seeRegistrants(), status: 200, body: [{ athlete_id: 1, club: "Zorros" }], after: { athletes: { 1: { club_id: AGUILA } }, registrations: competeFor(...clubs) } });
const closingAt = (registration_deadline: string) => ofAna(["REGISTRATION_OPEN"], [IN_LIGHT], { tournaments: [tournament(1, "REGISTRATION_OPEN", { registration_deadline })] });
const ONE_INSTANT_LATER = "2026-11-15 14:00:00.000001";

const byWhoAndWhen: Case[] = [
  changing("competingclub-01", ofAna(["REGISTRATION_OPEN"], [IN_LIGHT]), toAguila.family(), AGUILA),
  keeping("competingclub-02", ofAna(["WEIGH_IN"], [IN_LIGHT]), toAguila.family(), ZORROS),
  keeping("competingclub-03", ofAna(["IN_PROGRESS"], [IN_LIGHT]), toAguila.family(), ZORROS),
  keeping("competingclub-04", ofAna(["FINISHED"], [IN_LIGHT]), toAguila.family(), ZORROS),
  changing("competingclub-05", ofAna(["REGISTRATION_OPEN"], [IN_LIGHT]), toAguila.administrator(), AGUILA),
  changing("competingclub-06", ofAna(["WEIGH_IN"], [IN_LIGHT]), toAguila.administrator(), AGUILA),
  changing("competingclub-07", ofAna(["IN_PROGRESS"], [IN_LIGHT]), toAguila.administrator(), AGUILA),
  keeping("competingclub-08", ofAna(["FINISHED"], [IN_LIGHT]), toAguila.administrator(), ZORROS),
  keeping("competingclub-09", closingAt(NOW_STORED), toAguila.family(), ZORROS),
  changing("competingclub-10", closingAt(ONE_INSTANT_LATER), toAguila.family(), AGUILA),
  changing("competingclub-11", closingAt(NOW_STORED), toAguila.administrator(), AGUILA),
  changing("competingclub-12", ofAna(["REGISTRATION_OPEN", "WEIGH_IN", "FINISHED"], [1, 2, 3].map((id) => enrolled(id, (id - 1) * IN_SECOND + LIGHT))), toAguila.family(), AGUILA, ZORROS, ZORROS),
  changing("competingclub-13", ofAna(["FINISHED", "IN_PROGRESS", "WEIGH_IN"], [1, 2, 3].map((id) => enrolled(id, (id - 1) * IN_SECOND + LIGHT))), toAguila.administrator(), ZORROS, AGUILA, AGUILA),
  changing("competingclub-14", ofAna(["REGISTRATION_OPEN"], [IN_LIGHT, IN_POOMSAE]), toAguila.family(), AGUILA, AGUILA),
  keeping("competingclub-15", ofAna(["WEIGH_IN"], [IN_LIGHT, IN_POOMSAE]), toAguila.family(), ZORROS, ZORROS),
  changing("competingclub-16", ofAna(["IN_PROGRESS"], [IN_LIGHT, IN_POOMSAE]), toAguila.administrator(), AGUILA, AGUILA),
  changing("competingclub-17", ofAna(["REGISTRATION_OPEN"], [IN_LIGHT, enrolled(2, LIGHT, { athlete_id: 2, club_id: OTHER })]), toAguila.administrator(), AGUILA, OTHER),
  { id: "competingclub-18", scene: ofAna(["IN_PROGRESS"], [{ ...IN_LIGHT, club_id: AGUILA }]), request: editAthlete({ name: "Otro", club_id: ZORROS }), status: 200, body: { name: "Otro", club_id: ZORROS }, after: { registrations: competeFor(AGUILA) } },
  { ...changing("competingclub-19", ofAna(["REGISTRATION_OPEN"], [IN_LIGHT]), toAguila.family({ weight_kg: 40.1 }, CONFIRMED), AGUILA), after: { registrations: { 1: { category_id: HEAVY, club_id: AGUILA } } } },
  { id: "competingclub-20", scene: ofAna(["REGISTRATION_OPEN"], [IN_LIGHT]), request: toAguila.family({ weight_kg: 40.1 }), status: 409, after: { athletes: { 1: { club_id: ZORROS } }, registrations: { 1: { category_id: LIGHT, club_id: ZORROS } } } },
  { id: "competingclub-49", scene: ofAna(["DRAFT"], [IN_LIGHT]), request: toAguila.administrator(), status: 200, body: { club_id: AGUILA }, after: { registrations: competeFor(ZORROS) } },
];

const enrolling: Case[] = [
  { id: "competingclub-21", scene: ofAna(["REGISTRATION_OPEN"], []), request: enroll(), status: 201, body: { athlete: { club_id: ZORROS } }, after: { registrations: competeFor(ZORROS) } },
  { id: "competingclub-22", scene: ofAna(["WEIGH_IN"], [IN_LIGHT]), before: [toAguila.family()], request: enroll({ athlete_id: 1, category_id: POOMSAE }), status: 201, body: { athlete: { club_id: AGUILA, club: { name: "Águila" } } }, after: { registrations: competeFor(ZORROS, ZORROS) } },
  { id: "competingclub-23", scene: ofAna(["IN_PROGRESS", "REGISTRATION_OPEN"], [IN_LIGHT]), before: [toAguila.family()], request: enrollMine({ athlete_id: 1, category_id: IN_SECOND + LIGHT }), status: 201, body: { athlete: { club_id: AGUILA } }, after: { registrations: competeFor(ZORROS, AGUILA) } },
  { id: "competingclub-24", scene: ofAna(["REGISTRATION_OPEN"], [{ ...IN_LIGHT, club_id: OTHER }]), request: enrollMine({ athlete_id: 1, category_id: POOMSAE }), status: 201, after: { registrations: competeFor(OTHER, OTHER) } },
  { id: "competingclub-25", scene: ofAna(["REGISTRATION_OPEN"], [enrolled(1, LIGHT, { athlete_id: 2, club_id: OTHER })]), request: enroll(), status: 201, after: { registrations: competeFor(OTHER, ZORROS) } },
  { id: "competingclub-26", scene: ofAna(["WEIGH_IN"], [{ ...IN_LIGHT, club_id: OTHER }], STAFF), before: [editAthlete({ weight_kg: 40.1 }, CONFIRMED), editAthlete({ weight_kg: 40 }, CONFIRMED)], request: changeCategory({ category_id: LIGHT }), status: 200, after: { registrations: competeFor(OTHER) } },
];

const decidedIn = (status: string, more: Scene = {}) => ({ ...twoFighters({ ...points(1), area_id: null, queue_position: null }, more), tournaments: [tournament(1, status)], ...more });
const competingForAguila = (values: Row = {}) => registration(1, { club_id: AGUILA, ...values });
const moved = (more: Scene = {}) => scene({ ...STAFF, athletes: [athlete(1, ZORROS), athlete(2, OTHER)], registrations: [competingForAguila(), registration(2)], brackets: [bracket(2)], matches: [match(1, 1, 0, 1, 2)], ...more });
const shows = (id: string, from: Scene, request: Request, body: unknown): Case => ({ id, scene: from, request, status: 200, body });
const aloneInTwo = (...clubs: number[]) => scene({ athletes: [athlete(1, ZORROS), athlete(2, ZORROS)], categories: [category(1), category(2)], registrations: clubs.map((club_id, index) => registration(index + 1, { category_id: index + 1, club_id })) });
const exhibitionOfTwo = { ...aloneInTwo(AGUILA, OTHER), brackets: [bracket(2, { category_id: null, name: "Exhibición 1" })], matches: [match(1, 1, 0, 1, 2)] };
const withClubs = { athlete_red_club_name: "Águila", athlete_blue_club_name: "aguila" };
const fourWhoChanged = scene({ athletes: [1, 2, 3, 4].map((id) => athlete(id, id < 3 ? ZORROS : AGUILA)), registrations: [1, 2, 3, 4].map((id) => registration(id, { club_id: id % 2 ? ZORROS : AGUILA })) }, "WEIGH_IN");

const showing: Case[] = [
  shows("competingclub-27", moved({ matches: [match(1, 1, 0, 1, 2, points(1))] }), ranking(), [{ club_id: AGUILA, club_name: "Águila", gold: 1 }, { club_id: OTHER, silver: 1 }]),
  shows("competingclub-28", moved({ matches: [match(1, 1, 0, 1, 2, points(1))] }), podiums(), [{ gold: { id: 1, club_id: AGUILA, club_name: "Águila" }, silver: { id: 2, club_id: OTHER } }]),
  shows("competingclub-29", moved(), seeQueue(), [withClubs]),
  shows("competingclub-30", moved(), seeLive(), { areas: [{ next_matches: [withClubs] }, {}] }),
  shows("competingclub-31", moved(), seeClubMatches(AGUILA), [{ id: 1, ...withClubs }]),
  shows("competingclub-32", moved(), seeClubMatches(ZORROS), []),
  shows("competingclub-33", moved(), seeRegistrants(), [{ athlete_id: 1, club: "Águila" }, { athlete_id: 2, club: "aguila" }]),
  shows("competingclub-34", moved(), listAwards(1, AWARDS), [{ athlete_id: 1, club_name: "Águila" }, { athlete_id: 2, club_name: "aguila" }]),
  shows("competingclub-35", moved(), seeScoresheet(), { matches: [withClubs], places: [{ club_name: "Águila" }, { club_name: "aguila" }] }),
  shows("competingclub-36", moved({ categories: [category(1, { discipline: "POOMSAE" })], brackets: [], matches: [] }), seePoomsaeRanking(), [{ athlete_id: 1, club_name: "Águila" }, { athlete_id: 2, club_name: "aguila" }]),
  shows("competingclub-37", moved({ categories: [category(1, { age_division_id: 1, grade_group_id: null })], registrations: [competingForAguila()], brackets: [], matches: [] }), ranking(), [{ club_id: AGUILA, festival: 1 }]),
  shows("competingclub-38", aloneInTwo(AGUILA, OTHER), seeCandidates(), [{ id: 1, club_id: AGUILA, club_name: "Águila" }, { id: 2, club_id: OTHER }]),
  shows("competingclub-39", exhibitionOfTwo, seeQueue(), [{ bracket_name: "Exhibición 1", ...withClubs }]),
  shows("competingclub-40", exhibitionOfTwo, seeClubMatches(ZORROS), []),
  { ...shows("competingclub-41", fourWhoChanged, start(), {}), repeat: 12 },
  shows("competingclub-42", scene({ athletes: [athlete(1, ZORROS)], registrations: [competingForAguila({ weigh_in_status: "PENDING" })] }, "WEIGH_IN"), start(), { not_weighed_in: [{ athlete_id: 1, club: "Águila" }] }),
  { id: "competingclub-43", scene: scene({ athletes: [1, 2, 3, 4].map((id) => athlete(id, id < 3 ? ZORROS : AGUILA)), categories: [1, 2, 3, 4].map((id) => category(id)), registrations: [1, 2, 3, 4].map((id) => registration(id, { category_id: id, club_id: id % 2 ? ZORROS : AGUILA })) }), before: [createExhibition({ athlete_ids: [1, 2, 3, 4] })], request: seeClubMatches(ZORROS), status: 200, body: [{}, {}], repeat: 12 },
  { id: "competingclub-44", scene: decidedIn("FINISHED"), before: [podiums(), ranking(), editAthlete({ club_id: OTHER })], request: ranking(), status: 200, body: [{ club_id: ZORROS, gold: 1 }, { club_id: AGUILA, silver: 1 }] },
  { id: "competingclub-45", scene: decidedIn("FINISHED"), before: [podiums(), ranking(), editAthlete({ club_id: OTHER })], request: podiums(), status: 200, body: [{ gold: { club_id: ZORROS }, silver: { club_id: AGUILA } }] },
  { id: "competingclub-46", scene: decidedIn("IN_PROGRESS"), before: [podiums(), editAthlete({ club_id: OTHER })], request: podiums(), status: 200, body: [{ gold: { club_id: OTHER }, silver: { club_id: AGUILA } }] },
  { id: "competingclub-47", scene: decidedIn("FINISHED"), before: [ranking(), editClub({ name: "Tigres" })], request: ranking(), status: 200, body: [{ club_id: ZORROS, club_name: "Tigres" }, {}] },
  { id: "competingclub-48", scene: moved(), before: [seeLive(), editAthlete({ club_id: OTHER })], request: seeLive(), status: 200, body: { areas: [{ next_matches: [{ athlete_red_club_name: "aguila" }] }, {}] } },
];

export const competingClubs = [...byWhoAndWhen, ...enrolling, ...showing];
