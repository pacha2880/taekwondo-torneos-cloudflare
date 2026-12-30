import type { Context, MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { Problem } from "./problems";

const MOST_BYTES = 1_000_000;

const checkSize = bodyLimit({ maxSize: MOST_BYTES, onError: (http) => http.json({ detail: "El pedido es demasiado grande" }, 413) });

async function unlessInterrupted<Read>(reading: Promise<Read>) {
  try {
    return await reading;
  } catch {
    throw new Problem(400, "El pedido no llegó entero");
  }
}

export const refuseTooGreatBody: MiddlewareHandler = async (http, next) => (await unlessInterrupted(checkSize(http, async () => {}))) ?? next();

export const readBytes = (http: Context) => unlessInterrupted(http.req.arrayBuffer());
