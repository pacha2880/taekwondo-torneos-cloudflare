import type { ContentfulStatusCode } from "hono/utils/http-status";

export type FieldProblem = { type: string; loc: (string | number)[]; msg: string; input: unknown; ctx?: object };

export class Problem extends Error {
  constructor(
    readonly status: ContentfulStatusCode,
    readonly detail: string | FieldProblem[],
  ) {
    super(`Pedido rechazado con ${status}`);
  }
}
