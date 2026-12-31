import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { afterEach, expect, test, vi } from "vitest";
import { sentBy } from "../judge/bindings";
import { type IdToken, standInForGoogle } from "../judge/google_keys";
import { createApi } from "../src/api";
import { DATABASE_NAME } from "../src/index";
import { LiveBoards } from "../src/live_boards";
import { LiveStreams } from "../src/live_streams";

const NOW = "2026-11-15T14:00:00.000Z";

standInForGoogle();

afterEach(() => vi.useRealTimers());

const tokenOfAna = async (idToken?: IdToken) => (await sentBy("family:ana", NOW, idToken))!;

const answerTo = (authorization: string, method = "GET", path = "") =>
  runInDurableObject(env.DATABASE.getByName("entrada"), async (_, { storage }) => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(NOW) });
    return (await createApi(storage, env).request(`/api/v1/account${path}`, { method, headers: { Authorization: authorization, "Content-Type": "application/json" }, body: method === "PATCH" ? "{}" : undefined })).status;
  });

test.each([
  ["exp", -29, 200],
  ["exp", -30, 401],
  ["iat", 30, 200],
  ["iat", 31, 401],
  ["auth_time", 30, 200],
  ["auth_time", 31, 401],
])("%s a %i segundos de ahora responde %i", async (claim, secondsFromNow, status) => {
  expect(await answerTo(await tokenOfAna({ claims: { [claim]: { secondsFromNow } } }))).toBe(status);
});

test.each(["!!", "=", "."])("una firma buena seguida de %s no vale", async (extra) => {
  expect(await answerTo(await tokenOfAna())).toBe(200);
  expect(await answerTo((await tokenOfAna()) + extra)).toBe(401);
});

test.each([["GET", "/athletes/0"], ["PATCH", "/athletes/0"], ["GET", "/athletes/0/eligible-categories?tournament_id=1"], ["DELETE", "/registrations/0"]])("%s %s: un id 0 en la ruta es uno que no existe", async (method, path) => {
  expect(await answerTo(await tokenOfAna(), method, path)).toBe(404);
});

test("con alguien mirando la pantalla en vivo, que entre o cambie una familia no hace leer los combates de nuevo", async () => {
  await runInDurableObject(env.DATABASE.getByName(DATABASE_NAME), async (_, { storage }) => {
    storage.sql.exec("INSERT INTO tournaments (id, name, date, location, status) VALUES (1, 'Copa', '2030-05-05', 'El Alto', 'IN_PROGRESS')");
    const liveBoards = new LiveBoards(storage);
    const liveStreams = new LiveStreams(liveBoards);
    const api = createApi(storage, env, () => {}, liveBoards, liveStreams);
    const enter = async (name: string) => api.request("/api/v1/account", { headers: { Authorization: (await sentBy("family:ana", new Date().toISOString(), { claims: { name } }))! } });

    const viewer = liveStreams.open(liveBoards.find(1));
    const board = liveBoards.find(1);
    for (const name of ["Ana", "Ana María"]) {
      const response = await enter(name);
      expect([response.status, await response.json()]).toEqual([200, { id: 1, email: "ana@correo.example", name, is_active: true }]);
      expect(liveBoards.find(1)).toBe(board);
    }
    await viewer.cancel();
  });
});
