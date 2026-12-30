import { runInDurableObject } from "cloudflare:test";
import { vi } from "vitest";
import type { Database } from "../src/index";

type DatabaseStub = DurableObjectStub<Database>;

export class ControlledAlarm {
  readonly #database: DatabaseStub;
  time: number | null = null;

  constructor(database: DatabaseStub) {
    this.#database = database;
  }

  async takeControl() {
    const prototype = await runInDurableObject(this.#database, (_, { storage }) => Object.getPrototypeOf(storage) as DurableObjectStorage);
    vi.spyOn(prototype, "setAlarm").mockImplementation(async (time) => {
      this.time = Number(time);
    });
    vi.spyOn(prototype, "getAlarm").mockImplementation(async () => this.time);
    vi.spyOn(prototype, "deleteAlarm").mockImplementation(async () => {
      this.time = null;
    });
  }

  async ring() {
    this.time = null;
    await runInDurableObject(this.#database, async (instance) => {
      const { alarm } = instance as { alarm?: () => void | Promise<void> };
      if (!alarm) throw new Error("falta alarm() en src/database.ts");
      await alarm.call(instance);
    });
  }

  async ringIfDue(now: string) {
    if (this.time !== null && this.time <= Date.parse(now)) await this.ring();
  }
}
