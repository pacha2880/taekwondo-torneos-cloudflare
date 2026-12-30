import { call, type Case, detail, loginWithBody, type Request, scene } from "./scene.ts";

const health = (who: string | null): Request => ({ operation: "health_check", method: "GET", path: "/health", who });

const RUNNING = { status: "ok", version: "local" };

const MOST_BYTES = 1_000_000;
const TOO_GREAT = detail("El pedido es demasiado grande");
const CLUB = JSON.stringify({ name: "Cóndores" });
const clubOfBytes = (bytes: number) => CLUB + " ".repeat(bytes - new TextEncoder().encode(CLUB).length);
const createClubOfBytes = (bytes: number, who: string | null) => call("create_club", "POST", "/clubs", who, clubOfBytes(bytes));

export const service: Case[] = [
  { id: "health-01", scene: scene(), request: health(null), status: 200, body: RUNNING },
  { id: "health-02", scene: scene(), request: health("garbage"), status: 200, body: RUNNING },
  { id: "size-01", scene: scene(), request: createClubOfBytes(MOST_BYTES + 1, null), status: 413, body: TOO_GREAT },
  { id: "size-02", scene: scene(), request: createClubOfBytes(MOST_BYTES, null), status: 401 },
  { id: "size-03", scene: scene(), request: createClubOfBytes(MOST_BYTES, "admin"), status: 201, body: { name: "Cóndores" } },
  { id: "size-04", scene: scene(), request: call("update_club", "PATCH", "/clubs/1", "admin", clubOfBytes(MOST_BYTES + 1)), status: 413, body: TOO_GREAT, after: { clubs: { 1: { name: "Zorros" } } } },
  { id: "size-05", scene: scene(), request: loginWithBody("a".repeat(MOST_BYTES + 1)), status: 413, body: TOO_GREAT },
];
