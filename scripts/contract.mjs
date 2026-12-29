import { readFileSync } from "node:fs";

const contract = JSON.parse(readFileSync("contract/openapi.json", "utf8"));
const wanted = process.argv[2];
const found = Object.entries(contract.paths).flatMap(([path, methods]) => Object.entries(methods).map(([method, definition]) => ({ path, method, definition }))).find(({ definition }) => definition.operationId === wanted);
if (!found) {
  console.error("Uso: npm run contract -- <operación>. Los nombres están en contract/routes.json");
  process.exit(1);
}

const pending = [];
const schemas = {};
const collect = (value) => {
  if (Array.isArray(value)) value.forEach(collect);
  else if (value && typeof value === "object") {
    if (value.$ref) pending.push(value.$ref.split("/").at(-1));
    Object.values(value).forEach(collect);
  }
};
collect(found.definition);
while (pending.length) {
  const name = pending.pop();
  if (schemas[name] || name === "HTTPValidationError" || name === "ValidationError") continue;
  schemas[name] = contract.components.schemas[name];
  collect(schemas[name]);
}
const { path, method, definition } = found;
console.log(JSON.stringify({ method: method.toUpperCase(), path, parameters: definition.parameters, requestBody: definition.requestBody, responses: definition.responses, schemas }, null, 1));
