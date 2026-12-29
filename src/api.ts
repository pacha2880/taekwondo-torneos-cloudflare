import { Hono, type Context } from "hono";
import routes from "../contract/routes.json";
import { operations } from "./operations";

export type Call = { http: Context; storage: DurableObjectStorage; env: Env };
export type Operation = (call: Call) => Response | Promise<Response>;

const honoPath = (contractPath: string) => contractPath.replace(/\{(\w+)\}/g, ":$1");

export function createApi(storage: DurableObjectStorage, env: Env) {
  const api = new Hono();
  for (const { operation, method, path } of routes) {
    const implementation = operations[operation];
    api.on(method, honoPath(path), (http) =>
      implementation ? implementation({ http, storage, env }) : http.json({ detail: "Esta operación todavía no está disponible" }, 501),
    );
  }
  api.notFound((http) => http.json({ detail: "No existe esa ruta" }, 404));
  return api;
}
