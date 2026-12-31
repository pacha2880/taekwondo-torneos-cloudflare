import { runInDurableObject } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { afterAll, expect, test, vi } from "vitest";
import { ControlledAlarm } from "./alarm";
import { type Bindings, readBody, sentBy, withReadableToken } from "./bindings";
import { DATABASE_NAME } from "../src/index";
import { operations } from "../src/operations";
import { firstDifference } from "./differences";
import { EmailService } from "./email_service";
import { checkExhibition, differenceIgnoringTheDraw, drawsAnExhibition, type DrawnBracket } from "./exhibition";
import { withoutFreeTexts } from "./free_texts";
import { FAMILY_USER, standInForGoogle } from "./google_keys";
import type { Game, Step } from "./games";
import { type Message, WatchedStream } from "./live_messages";
import { checkStart } from "./start";
import { ExpectedTables } from "./tables";

const judging = env as Bindings;
const written = Object.keys(operations);
const requested = judging.JUDGED_OPERATIONS ? judging.JUDGED_OPERATIONS.split(",") : written;
const names = await (await judging.GAMES.fetch("http://games/")).json<string[]>();
const kindOf = (name: string) => name.replace(/\d+\.json\.gz$/, "");
const firstOfEachKind = (count: number) => Object.values(Object.groupBy(names, kindOf)).flatMap((ofOneKind) => ofOneKind!.slice(0, count));
const [part, parts] = judging.GAMES_PART.split("/").map(Number) as [number, number];
const chosen = (judging.GAMES_TO_PLAY === "all" ? names : firstOfEachKind(Number(judging.GAMES_TO_PLAY))).filter((_, position) => position % parts === part - 1);
const database = env.DATABASE.getByName(DATABASE_NAME);
const alarm = new ControlledAlarm(database);
const DRAWN_TABLES = ["brackets", "matches", "categories"];
const judged = new Map<string, number>();
const gamesWith = new Map<string, number>();
let played = 0;

const inStorage = <Result>(work: (storage: DurableObjectStorage) => Result) => runInDurableObject(database, (_, state) => work(state.storage));

async function send({ method, path, who, id_token, body, now, content_type }: Step) {
  const headers = new Headers();
  const credentials = await sentBy(who, now, id_token);
  if (credentials) headers.set("Authorization", credentials);
  if (body !== undefined) headers.set("Content-Type", content_type ?? "application/json");
  return exports.default.fetch(new Request(`http://judge${path}`, { method, headers, body, redirect: "manual" }));
}

const OPERATION_WITH_THE_CLOSING_EMAILS = "retry_outbox";
const OPERATION_THAT_BRINGS_THE_FAMILIES = "read_my_account";
const knowsWhoAsks = ({ who }: Step) => !who?.startsWith(FAMILY_USER) || written.includes(OPERATION_THAT_BRINGS_THE_FAMILIES);
const isJudged = (step: Step) => requested.includes(step.wake ? OPERATION_WITH_THE_CLOSING_EMAILS : step.operation) && knowsWhoAsks(step);

async function judgeWake({ wake, changes = {} }: Step, expected: ExpectedTables, emails: EmailService) {
  await inStorage(({ sql }) => expected.skipIdsUsedOffRecord(sql, changes));
  await alarm.ring();
  const difference = firstDifference(wake!.sends, emails.takeSent(), "correos que salen");
  if (difference) throw new Error(difference);
  const [problem] = emails.takeProblemsAndLeaks([]);
  if (problem) throw new Error(problem);
  expected.apply(changes);
  const wrongRow = await inStorage(({ sql }) => expected.firstDifference(sql));
  if (wrongRow) throw new Error(wrongRow);
}

const isStreamOpening = ({ operation, response }: Step) => operation === "stream_live_board" && response.status === 200;
const askSomethingAfterWritingDirectly = () => exports.default.fetch(new Request("http://judge/health"));

async function judge(game: Game, step: Step, expected: ExpectedTables, stream: WatchedStream) {
  const areaColumn = expected.columns.categories!.indexOf("area_id");
  const areaBefore = new Map([...expected.rows.get("categories")!.values()].filter((row) => row[1] === game.tournament_id).map((row) => [row[0] as number, row[areaColumn] as number | null]));
  await inStorage(({ sql }) => expected.skipIdsUsedOffRecord(sql, step.changes ?? {}));
  const response = await send(step);
  const opensStream = isStreamOpening(step) && response.ok;
  const text = opensStream ? "" : await response.text();
  if (response.status !== step.response.status) throw new Error(`se esperaba ${step.response.status} ${JSON.stringify(step.response.body).slice(0, 300)} y llegó ${response.status} ${text.slice(0, 300)}`);
  if (opensStream) {
    stream.open(response);
    await stream.check(step.response.body as Message[]);
  }
  const answer = opensStream ? null : await withReadableToken(readBody(response.status, text), step.now);
  const drawnBracket = drawsAnExhibition(step) ? (answer as DrawnBracket) : null;
  const compare = drawnBracket ? differenceIgnoringTheDraw : firstDifference;
  const difference = opensStream ? null : compare(withoutFreeTexts(step.response.body), withoutFreeTexts(answer));
  if (difference) throw new Error(difference);
  if (response.status === 401 && response.headers.get("WWW-Authenticate") !== "Bearer") throw new Error("un 401 lleva la cabecera WWW-Authenticate: Bearer");
  expected.apply(step.changes ?? {});
  const drew = step.operation === "start_tournament" && step.response.status === 200;
  await inStorage((storage) => {
    const wrongRow = expected.firstDifference(storage.sql, drew ? DRAWN_TABLES : [], drawnBracket?.id);
    if (wrongRow) throw new Error(wrongRow);
    if (!drew && !drawnBracket) return;
    if (drew) checkStart(game, areaBefore, storage.sql, step.now);
    if (drawnBracket) checkExhibition(storage.sql, step, drawnBracket);
    expected.overwrite(storage);
  });
}

async function play(name: string) {
  const game = await (await judging.GAMES.fetch(`http://games/${name}`)).json<Game>();
  const toJudge = new Set(game.steps.filter(isJudged).map(({ operation }) => operation));
  if (!toJudge.size) return;
  const expected = new ExpectedTables(game);
  await inStorage((storage) => {
    storage.sql.exec("DELETE FROM sqlite_sequence");
    expected.overwrite(storage);
  });
  const stream = new WatchedStream();
  const emails = game.steps.some(({ wake }) => wake) ? await EmailService.start(database) : null;
  try {
    await playSteps(name, game, expected, stream, emails);
  } finally {
    emails?.stop();
  }
  played++;
  for (const operation of toJudge) gamesWith.set(operation, (gamesWith.get(operation) ?? 0) + 1);
}

async function playSteps(name: string, game: Game, expected: ExpectedTables, stream: WatchedStream, emails: EmailService | null) {
  for (const [position, step] of game.steps.entries()) {
    vi.setSystemTime(new Date(step.now));
    emails?.configure(step.settings, step.wake?.answers);
    if (isStreamOpening(step)) await stream.stop();
    if (step.before) {
      expected.apply(step.before);
      await inStorage((storage) => storage.transactionSync(() => expected.write(storage.sql, step.before!)));
    }
    if (!isJudged(step)) {
      if (step.changes) {
        expected.apply(step.changes);
        await inStorage((storage) => storage.transactionSync(() => expected.write(storage.sql, step.changes!)));
      }
      if (step.events) await askSomethingAfterWritingDirectly();
    }
    try {
      if (isJudged(step)) await (step.wake ? judgeWake(step, expected, emails!) : judge(game, step, expected, stream));
      if (step.events) await stream.check(step.events);
    } catch (error) {
      const request = `${step.method} ${step.path} ${step.body ?? ""} (${step.who ?? "sin token"})`;
      throw new Error(`partida ${name}, paso ${position}, ${step.operation}\n  pedido: ${request}\n  ${(error as Error).message}`);
    }
    if (isJudged(step)) judged.set(step.operation, (judged.get(step.operation) ?? 0) + 1);
  }
  await stream.stop();
}

vi.useFakeTimers({ toFake: ["Date"] });
standInForGoogle();

await alarm.takeControl();

test("lo que se juzga está escrito", () => {
  expect(requested.filter((operation) => !written.includes(operation)), "faltan en src/operations/index.ts").toEqual([]);
});

test("hay partidas que juzgar", () => {
  expect(chosen.length, `la parte ${judging.GAMES_PART} no tiene partidas`).toBeGreaterThan(0);
});

test.runIf(requested.includes("start_tournament"))("el sorteo cambia de una vez a otra", async () => {
  const game = await (await judging.GAMES.fetch(`http://games/${names[0]}`)).json<Game>();
  const expected = new ExpectedTables(game);
  const start = game.steps.find(({ operation, response }) => operation === "start_tournament" && response.status === 200)!;
  for (const step of game.steps.slice(0, game.steps.indexOf(start) + 1)) if (step.before) expected.apply(step.before);
  vi.setSystemTime(new Date(start.now));
  const draws = new Set<string>();
  for (let attempt = 0; attempt < 12; attempt++) {
    await inStorage((storage) => expected.overwrite(storage));
    expect((await send(start)).status).toBe(200);
    draws.add(await inStorage((storage) => JSON.stringify(storage.sql.exec("SELECT athlete_red_id, athlete_blue_id FROM matches WHERE round_number = 1 ORDER BY id").toArray())));
  }
  expect(draws.size, "doce sorteos del mismo torneo salieron casi iguales").toBeGreaterThan(6);
});

test.runIf(requested.includes("create_exhibition_bracket"))("el sorteo de una exhibición cambia de una vez a otra", async () => {
  for (const name of names.filter((candidate) => candidate.startsWith("exhibition-"))) {
    const game = await (await judging.GAMES.fetch(`http://games/${name}`)).json<Game>();
    const position = game.steps.findIndex((step) => drawsAnExhibition(step) && (step.response.body as DrawnBracket).matches.length > 1);
    if (position < 0) continue;
    const expected = new ExpectedTables(game);
    for (const step of game.steps.slice(0, position)) for (const changes of [step.before, step.changes]) expected.apply(changes ?? {});
    const create = game.steps[position]!;
    expected.apply(create.before ?? {});
    vi.setSystemTime(new Date(create.now));
    const draws = new Set<string>();
    for (let attempt = 0; attempt < 12; attempt++) {
      await inStorage((storage) => expected.overwrite(storage));
      const { matches } = await (await send(create)).json<DrawnBracket>();
      draws.add(JSON.stringify(matches.map(({ athlete_red_id, athlete_blue_id }) => [athlete_red_id, athlete_blue_id])));
    }
    return expect(draws.size, "doce sorteos de la misma exhibición salieron casi iguales").toBeGreaterThan(2);
  }
  throw new Error("ninguna partida arma una exhibición de tres o más");
});

for (const name of chosen) test(`partida ${name}`, () => play(name));

afterAll(() => {
  console.log(`Juez: ${played} partidas. Pasos iguales: ${JSON.stringify(Object.fromEntries(judged))}. Partidas con cada operación: ${JSON.stringify(Object.fromEntries(gamesWith))}`);
});
