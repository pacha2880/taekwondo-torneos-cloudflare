import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { cases } from "../cases/index.ts";

const CASE_ID = new RegExp(`\\b(?:${[...new Set(cases.map(({ id }) => id.split("-")[0]))].join("|")})-\\d{2}\\b`, "g");
const COMMENT = /^\s*(\/\/|\/\*|\*\s|\{\/\*)|[;{},)]\s+\/\/\s/;
const MOST_BYTES_TO_READ_FOR_A_TASK = 32_000;
const problems = [];

const filesIn = (folder, ending) => readdirSync(folder, { recursive: true }).map((name) => join(folder, name).replaceAll("\\", "/")).filter((name) => name.endsWith(ending));
const read = (file) => readFileSync(file, "utf8");

const toBeCreated = new Set(filesIn("tasks", ".md").flatMap((task) => [...read(task).matchAll(/^- Crear: `([^`]+)`/gm)].map(([, file]) => file)));
const operationFiles = new Set(JSON.parse(read("contract/routes.json")).map(({ operation }) => `src/operations/${operation}.ts`));
const mayBeMissing = (file) => toBeCreated.has(file) || operationFiles.has(file);

const documents = ["AGENTS.md", "MEMORY.md", "README.md", "OPERATIONS.md", "BUGS.md", "GROUPS.md", ...["rules", "tasks", ".claude"].flatMap((folder) => filesIn(folder, ".md"))];
for (const document of documents) {
  const text = read(document);
  for (const [, target] of text.matchAll(/\]\((?!http)([^)#]+)[^)]*\)/g)) if (!existsSync(join(dirname(document), target))) problems.push(`${document}: el enlace ${target} no existe`);
  for (const [, target] of text.matchAll(/`((?:src|rules|cases|judge|contract|scripts|tasks|test)\/[\w./-]+\.\w+)`/g)) if (!existsSync(target) && !mayBeMissing(target) && !existsSync(target.replace("tasks/done/", "tasks/"))) problems.push(`${document}: el archivo ${target} no existe`);
}
for (const file of ["AGENTS.md", "MEMORY.md"]) if (read(file).split("\n").length > 60) problems.push(`${file} tiene más de 60 líneas`);

const inRules = new Set(filesIn("rules", ".md").flatMap((file) => read(file).match(CASE_ID) ?? []));
const inCases = new Set(cases.map(({ id }) => id));
if (inCases.size !== cases.length) problems.push("hay dos casos con el mismo número");
for (const id of inRules) if (!inCases.has(id)) problems.push(`la fila ${id} de las reglas no tiene su caso`);
for (const id of inCases) if (!inRules.has(id)) problems.push(`el caso ${id} no está en las reglas`);

for (const file of ["src", "cases", "judge", "test", "scripts"].flatMap((folder) => [...filesIn(folder, ".ts"), ...filesIn(folder, ".mjs")]))
  read(file).split("\n").forEach((line, index) => {
    if (COMMENT.test(line)) problems.push(`${file}:${index + 1}: hay un comentario; lo que dice va en un nombre, un test o las reglas`);
  });

const written = new Set([...read("src/operations/index.ts").matchAll(/^ {2}(\w+)(?:,|:)/gm)].map(([, operation]) => operation));
for (const task of filesIn("tasks/done", ".md")) {
  const operation = read(task).match(/^Operación: `(\w+)`/m)?.[1];
  if (operation && !written.has(operation)) problems.push(`${task}: está en done y la operación ${operation} no está en src/operations/index.ts`);
}

for (const task of filesIn("tasks", ".md").filter((file) => !file.startsWith("tasks/done/"))) {
  const reading = [...read(task).matchAll(/^- Leer: `([^`]+)`/gm)].map(([, file]) => file);
  const bytes = reading.filter((file) => existsSync(file)).reduce((total, file) => total + Buffer.byteLength(read(file)), 0);
  if (bytes > MOST_BYTES_TO_READ_FOR_A_TASK) problems.push(`${task}: manda leer ${bytes} bytes y el tope es ${MOST_BYTES_TO_READ_FOR_A_TASK}`);
}

console.log(problems.length ? problems.join("\n") : `Documentos en orden: ${inCases.size} casos, cada uno con su fila.`);
process.exit(problems.length ? 1 : 0);
