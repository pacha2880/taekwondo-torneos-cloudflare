import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { afterEach, expect, test, vi } from "vitest";
import { ControlledAlarm } from "../judge/alarm";
import { sentBy } from "../judge/bindings";
import { seedDemoData } from "../scripts/seed_demo.mjs";
import { createApi } from "../src/api";

type Tournament = { id: number; name: string; date: string; status: string; registration_deadline: string };
type Registration = { weigh_in_status: string; category: { id: number; discipline: string }; athlete: { id: number; name: string; ci: string | null; birth_date: string } };
type Match = { status: string; round_scores: unknown[] };
type Athlete = Registration["athlete"];

const DAYS = ["2026-12-30T15:00:00.000Z", "2027-01-05T15:00:00.000Z", "2027-06-15T15:00:00.000Z"];

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

async function seedOn(now: string, name: string) {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
  const database = env.DATABASE.getByName(name);
  await new ControlledAlarm(database).takeControl();
  return runInDurableObject(database, async (_, { storage }) => {
    const api = createApi(storage, env);
    const Authorization = (await sentBy("admin", now))!;
    const call = async <Answer>(method: string, path: string, body?: object): Promise<Answer> => {
      const response = await api.request(path, { method, headers: { Authorization, "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
      if (!response.ok) throw new Error(`${method} ${path} respondió ${response.status}: ${await response.text()}`);
      return response.json<Answer>();
    };
    await seedDemoData(call, Date.now());

    const stageOf = async ({ id, name, date, status, registration_deadline }: Tournament) => {
      const registrations = await call<Registration[]>("GET", `/api/v1/registrations?tournament_id=${id}`);
      const byCategory = [...Map.groupBy(registrations, ({ category }) => category.id)];
      const brackets = status === "in_progress" || status === "finished" ? await Promise.all(byCategory.filter(([, enrolled]) => enrolled.length > 1).map(([category]) => call<{ matches: Match[] }>("GET", `/api/v1/categories/${category}/bracket`))) : [];
      const progressOf = ({ matches }: { matches: Match[] }) => (matches.every((match) => match.status !== "pending") ? "terminada" : matches.some(({ round_scores }) => round_scores.length) ? "a medias" : "sin empezar");
      const count = (values: string[]) => Object.fromEntries([...Map.groupBy(values, (value) => value)].map(([value, equal]) => [value, equal.length]));
      return {
        name,
        date,
        status,
        hasDeadline: registration_deadline !== null,
        registered: registrations.length,
        byCategory: byCategory.map(([, enrolled]) => enrolled.length).sort((one, other) => one - other),
        withoutAnyCi: byCategory.filter(([, enrolled]) => enrolled.every(({ weigh_in_status, athlete }) => weigh_in_status === "not_required" && athlete.ci === null)).length,
        weighIn: count(registrations.map(({ weigh_in_status }) => weigh_in_status)),
        brackets: count(brackets.map(progressOf)),
        exhibitions: brackets.length ? (await call<unknown[]>("GET", `/api/v1/tournaments/${id}/exhibition-brackets`)).length : 0,
      };
    };
    const tournaments = (await call<Tournament[]>("GET", "/api/v1/tournaments")).sort((one, other) => one.id - other.id);
    const athletes = (await call<Athlete[]>("GET", "/api/v1/athletes")).sort((one, other) => one.id - other.id);
    const structure = await call<{ grade_groups: { name: string }[]; age_divisions: { name: string; weight_limits: { male: number[] } }[] }>("GET", `/api/v1/tournaments/${tournaments[0]!.id}/category-structure`);
    const registered = storage.sql.exec<{ athlete_id: number }>("SELECT DISTINCT athlete_id FROM registrations").toArray();
    return { tournaments: await Promise.all(tournaments.map(stageOf)), athletes, structure, notRegistered: athletes.length - registered.length, clubs: (await call<unknown[]>("GET", "/api/v1/clubs")).length };
  });
}

test.each([
  [DAYS[0]!, ["2027-04-29", "2028-01-20", "2027-01-13", "2027-01-01", "2027-01-01"]],
  [DAYS[1]!, ["2027-05-05", "2028-01-26", "2027-01-19", "2027-01-01", "2027-01-01"]],
  [DAYS[2]!, ["2027-10-13", "2028-07-05", "2027-06-29", "2027-06-04", "2027-04-16"]],
])("la carga del %s deja los cinco torneos de prueba", async (now, dates) => {
  const { tournaments, structure, notRegistered, clubs } = await seedOn(now, `carga ${now}`);
  expect(tournaments.map(({ date }) => date)).toEqual(dates);
  expect(clubs).toBe(3);
  expect(structure.grade_groups[0]!.name).toBe("Iniciación");
  expect(structure.age_divisions.find(({ name }) => name === "Junior")!.weight_limits.male).toEqual([48, 55, 63, 68, 73]);
  expect(notRegistered).toBe(4);
  expect(tournaments.every(({ hasDeadline }) => hasDeadline)).toBe(true);
  expect(tournaments.map(({ date, hasDeadline, ...rest }) => rest)).toEqual([
    { name: "Copa de Prueba (en preparación)", status: "draft", registered: 0, byCategory: [], withoutAnyCi: 0, weighIn: {}, brackets: {}, exhibitions: 0 },
    { name: "Copa de Prueba (inscripciones abiertas)", status: "registration_open", registered: 23, byCategory: [1, 3, 4, 4, 5, 6], withoutAnyCi: 2, weighIn: { pending: 16, not_required: 7 }, brackets: {}, exhibitions: 0 },
    {
      name: "Copa de Prueba (pesaje)",
      status: "weigh_in",
      registered: 19,
      byCategory: [1, 2, 3, 4, 4, 5],
      withoutAnyCi: 2,
      weighIn: { pending: 1, failed_first: 1, second_allowed: 1, disqualified: 1, cleared: 9, not_required: 6 },
      brackets: {},
      exhibitions: 0,
    },
    {
      name: "Copa de Prueba (en curso)",
      status: "in_progress",
      registered: 49,
      byCategory: [1, 1, 5, 5, 6, 6, 7, 8, 10],
      withoutAnyCi: 0,
      weighIn: { disqualified: 1, no_show: 1, cleared: 47 },
      brackets: { terminada: 2, "a medias": 4, "sin empezar": 1 },
      exhibitions: 1,
    },
    { name: "Copa de Prueba (finalizado)", status: "finished", registered: 21, byCategory: [1, 3, 4, 5, 8], withoutAnyCi: 0, weighIn: { disqualified: 1, no_show: 1, cleared: 19 }, brackets: { terminada: 4 }, exhibitions: 0 },
  ]);
});

test("dos cargas del mismo día inventan a las mismas personas, con CI que nadie tiene", async () => {
  const [{ athletes }, { athletes: again }] = [await seedOn(DAYS[2]!, "primera carga"), await seedOn(DAYS[2]!, "segunda carga")];
  expect(again).toEqual(athletes);
  expect(athletes.flatMap(({ ci }) => (ci === null ? [] : [ci])).filter((ci) => !/^9\d{7}(-1A)?$/.test(ci))).toEqual([]);
});
