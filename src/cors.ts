import type { MiddlewareHandler } from "hono";

const ANY_ORIGIN = "*";
const ACCEPTED_BY_THE_API = {
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, If-None-Match",
  "Access-Control-Max-Age": "600",
};

const readOrigins = ({ CORS_ORIGINS }: Env) => CORS_ORIGINS.split(",").map((origin) => origin.trim().replace(/\/$/, "")).filter((origin) => origin !== "");

export function allowOtherOrigins(env: Env): MiddlewareHandler {
  const origins = readOrigins(env);
  const allowsAny = origins.includes(ANY_ORIGIN);
  return async (http, next) => {
    const origin = http.req.header("Origin");
    const isAllowed = origin !== undefined && (allowsAny || origins.includes(origin));
    const isAskingBefore = http.req.method === "OPTIONS" && http.req.header("Access-Control-Request-Method") !== undefined;
    if (isAllowed && isAskingBefore) http.res = http.body(null, 204, ACCEPTED_BY_THE_API);
    else await next();
    if (origins.length && !allowsAny) http.header("Vary", "Origin", { append: true });
    if (!isAllowed) return;
    http.header("Access-Control-Allow-Origin", allowsAny ? ANY_ORIGIN : origin);
    http.header("Access-Control-Expose-Headers", "ETag");
  };
}
