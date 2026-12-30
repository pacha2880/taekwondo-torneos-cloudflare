import { expect, test } from "vitest";
import WRANGLER from "../wrangler.jsonc?raw";

test("los registros guardan la dirección de cada pedido sin su consulta, donde puede ir un CI buscado", () => {
  expect(JSON.parse(WRANGLER).observability).toMatchObject({ redact_query_string: true });
});
