import { Hono, type Context } from "hono";
import routes from "../contract/routes.json";
import { alertUnexpectedError } from "./alerts";
import { allowOtherOrigins } from "./cors";
import { GoogleKeys } from "./google_keys";
import { LiveBoards } from "./live_boards";
import { LiveStreams } from "./live_streams";
import { operations } from "./operations";
import { Problem } from "./problems";
import { refuseTooGreatBody } from "./request_body";

export type Call = { http: Context; storage: DurableObjectStorage; env: Env; liveBoards: LiveBoards; liveStreams: LiveStreams; googleKeys: GoogleKeys };
export type Operation = (call: Call) => Response | Promise<Response>;

const honoPath = (contractPath: string) => contractPath.replace(/\{(\w+)\}/g, ":$1");

const acceptedMethods = [...Map.groupBy(routes, ({ path }) => path)].map(([path, accepting]) => [path, accepting.map(({ method }) => method).sort()] as const);

const contractPaths = acceptedMethods.map(([path]) => new RegExp(`^${path.replace(/\{\w+\}/g, "[^/]+")}$`));

function withoutFinalSlashes(path: string) {
  let end = path.length;
  while (path[end - 1] === "/") end--;
  return path.slice(0, end);
}

function addressWithoutFinalSlashes({ path, url }: { path: string; url: string }) {
  const known = withoutFinalSlashes(path);
  if (known === path || !contractPaths.some((contractPath) => contractPath.test(known))) return null;
  const address = new URL(url);
  address.pathname = withoutFinalSlashes(address.pathname);
  return address.href;
}

export function createApi(storage: DurableObjectStorage, env: Env, finishAfterResponding: (work: Promise<void>) => void = () => {}, liveBoards = new LiveBoards(storage), liveStreams = new LiveStreams(liveBoards)) {
  const api = new Hono<{ Variables: { operation: string } }>();
  const googleKeys = new GoogleKeys(storage, liveBoards);
  const report = (error: Error, operation: string) => {
    console.error(error);
    finishAfterResponding(alertUnexpectedError(env, error, operation));
  };
  api.use(allowOtherOrigins(env));
  api.on(["POST", "PUT", "PATCH", "DELETE"], "*", refuseTooGreatBody);
  api.use(async (http, next) => {
    await next();
    liveStreams.announceChangesOrClose((error) => report(error, http.get("operation")));
  });
  for (const { operation, method, path } of routes) {
    const implementation = operations[operation];
    api.on(method, honoPath(path), (http, next) => {
      const isHeadServedAsGet = http.req.method !== method;
      if (isHeadServedAsGet) return next();
      http.set("operation", operation);
      return implementation ? implementation({ http, storage, env, liveBoards, liveStreams, googleKeys }) : http.json({ detail: "Esta operación todavía no está disponible" }, 501);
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
  api.notFound((http) => {
    const address = addressWithoutFinalSlashes(http.req);
    return address ? http.redirect(address, 307) : http.json({ detail: "No existe esa ruta" }, 404);
  });
  return api;
}
