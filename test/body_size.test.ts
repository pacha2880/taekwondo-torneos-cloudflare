import { exports } from "cloudflare:workers";
import { expect, test } from "vitest";

const MOST_BYTES = 1_000_000;
const PIECE_BYTES = 100_000;

function sendInPieces(bytes: number) {
  let sent = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      const piece = Math.min(PIECE_BYTES, bytes - sent);
      if (piece === 0) return controller.close();
      sent += piece;
      controller.enqueue(new Uint8Array(piece).fill(" ".charCodeAt(0)));
    },
  });
  return { request: new Request("http://api/api/v1/clubs", { method: "POST", body, headers: { "Content-Type": "application/json" } }), countSent: () => sent };
}

test("sin Content-Length se cuenta lo que llega", async () => {
  const response = await exports.default.fetch(sendInPieces(MOST_BYTES + 1).request);
  expect([response.status, await response.json()]).toEqual([413, { detail: "El pedido es demasiado grande" }]);
});

test("sin Content-Length, justo el tope se lee entero", async () => {
  const response = await exports.default.fetch(sendInPieces(MOST_BYTES).request);
  expect([response.status, (await response.json<{ detail: { type: string }[] }>()).detail[0]!.type]).toEqual([422, "json_invalid"]);
});

test("no se espera al final de un pedido que no termina", async () => {
  const { request, countSent } = sendInPieces(Infinity);
  expect((await exports.default.fetch(request)).status).toBe(413);
  expect(countSent()).toBeLessThan(5 * MOST_BYTES);
});

test("una página web también puede leer ese error", async () => {
  const response = await exports.default.fetch(new Request("http://api/api/v1/clubs", { method: "POST", body: " ".repeat(MOST_BYTES + 1), headers: { Origin: "https://taekwondo-tournament-web.vercel.app" } }));
  expect([response.status, response.headers.get("Access-Control-Allow-Origin")]).toEqual([413, "https://taekwondo-tournament-web.vercel.app"]);
});
