import { Hono, type Context } from "hono";
import routes from "../contract/routes.json";
import { alertUnexpectedError } from "./alerts";
import { LiveBoards } from "./live_boards";
import { LiveStreams } from "./live_streams";
import { operations } from "./operations";
import { Problem } from "./problems";

export type Call = { http: Context; storage: DurableObjectStorage; env: Env; liveBoards: LiveBoards; liveStreams: LiveStreams };
export type Operation = (call: Call) => Response | Promise<Response>;

const honoPath = (contractPath: string) => contractPath.replace(/\{(\w+)\}/g, ":$1");

const acceptedMethods = [...Map.groupBy(routes, ({ path }) => path)].map(([path, accepting]) => [path, accepting.map(({ method }) => method).sort()] as const);

export function createApi(storage: DurableObjectStorage, env: Env, finishAfterResponding: (work: Promise<void>) => void = () => {}) {
  const api = new Hono<{ Variables: { operation: string } }>();
  const liveBoards = new LiveBoards(storage);
  const liveStreams = new LiveStreams(liveBoards);
  const report = (error: Error, operation: string) => {
    console.error(error);
    finishAfterResponding(alertUnexpectedError(env, error, operation));
  };
  api.use(async (http, next) => {
    await next();
    try {
      liveStreams.announceChanges();
    } catch (error) {
      liveStreams.closeAll();
      report(error as Error, http.get("operation"));
    }
  });
  for (const { operation, method, path } of routes) {
    const implementation = operations[operation];
    api.on(method, honoPath(path), (http, next) => {
      const isHeadServedAsGet = http.req.method !== method;
      if (isHeadServedAsGet) return next();
      http.set("operation", operation);
      return implementation ? implementation({ http, storage, env, liveBoards, liveStreams }) : http.json({ detail: "Esta operación todavía no está disponible" }, 501);
    });
  }
  for (const [path, methods] of acceptedMethods) {
    const accepted = methods.join(", ");
    api.all(honoPath(path), (http) => http.json({ detail: `Esta ruta no acepta ${http.req.method}; acepta ${accepted}` }, 405, { Allow: accepted }));
  }
  api.onError((error, http) => {
    if (error instanceof Problem) return http.json({ detail: error.detail }, error.status, error.status === 401 ? { "WWW-Authenticate": "Bearer" } : {});
    report(error, http.get("operation"));
    return http.text("Internal Server Error", 500);
  });
  api.notFound((http) => http.json({ detail: "No existe esa ruta" }, 404));
  return api;
}
