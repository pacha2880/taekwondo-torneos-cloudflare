import { type Case, type Request, scene } from "./scene.ts";

const health = (who: string | null): Request => ({ operation: "health_check", method: "GET", path: "/health", who });

const RUNNING = { status: "ok", version: "local" };

export const service: Case[] = [
  { id: "health-01", scene: scene(), request: health(null), status: 200, body: RUNNING },
  { id: "health-02", scene: scene(), request: health("garbage"), status: 200, body: RUNNING },
];
