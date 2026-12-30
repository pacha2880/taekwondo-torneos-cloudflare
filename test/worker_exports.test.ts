import { expect, test } from "vitest";
import configuration from "../wrangler.jsonc?raw";

test("el Worker exporta solo lo que Cloudflare acepta: funciones y su manejador", async () => {
  const [, entry] = /"main": "([^"]+)"/.exec(configuration)!;
  const exported: Record<string, unknown> = await import(/* @vite-ignore */ `/${entry}`);
  expect(Object.keys(exported).sort()).toEqual(["Database", "default"]);
});
