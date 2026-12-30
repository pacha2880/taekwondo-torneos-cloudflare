import type { Context } from "hono";
import { type FieldProblem, Problem } from "./problems";

const LEAST_INTEGER = -2147483648;
const GREATEST_INTEGER = 2147483647;
const WHOLE_NUMBER_AS_TEXT = /^[+-]?\d+(_\d+)*(\.0+)?$/;
const JSON_CONTENT = /^application\/([\w.-]+\+)?json\s*(;|$)/i;
const NOT_WHOLE = "Tiene que ser un número entero";

export class Refusal {
  constructor(
    readonly type: string,
    readonly msg: string,
    readonly ctx?: object,
  ) {}
}

export class ItemRefusals {
  constructor(readonly byPosition: [position: number, refusal: Refusal][]) {}
}

export const MISSING_FIELD = new Refusal("missing", "Falta este campo");
export const NOT_A_TEXT = new Refusal("string_type", "Tiene que ser un texto");

type Field = { (input: unknown): unknown; valueIfMissing?: unknown };
type Fields = Record<string, Field>;
type Values<Checked extends Fields> = { [Name in keyof Checked]: Exclude<ReturnType<Checked[Name]>, Refusal | ItemRefusals> };

function readWholeNumber(input: unknown) {
  if (typeof input === "boolean") return Number(input);
  if (typeof input === "number") return Number.isInteger(input) ? input : new Refusal("int_from_float", NOT_WHOLE);
  if (typeof input !== "string") return new Refusal("int_type", NOT_WHOLE);
  return WHOLE_NUMBER_AS_TEXT.test(input.trim()) ? Number(input.replaceAll("_", "")) : new Refusal("int_parsing", NOT_WHOLE);
}

export const integer =
  (minimum = LEAST_INTEGER, maximum = GREATEST_INTEGER) =>
  (input: unknown) => {
    const number = readWholeNumber(input);
    if (number instanceof Refusal) return number;
    if (number > maximum) return new Refusal("less_than_equal", `Tiene que ser ${maximum} o menos`, { le: maximum });
    if (number < minimum) return new Refusal("greater_than_equal", `Tiene que ser ${minimum} o más`, { ge: minimum });
    return number;
  };

const quotedList = (options: readonly string[], lastJoiner: string) => {
  const quoted = options.map((option) => `'${option}'`);
  return `${quoted.slice(0, -1).join(", ")} ${lastJoiner} ${quoted.at(-1)}`;
};

export const oneOf =
  <Option extends string>(options: readonly Option[]) =>
  (input: unknown) =>
    options.find((option) => option === input) ?? new Refusal("enum", `Tiene que ser uno de: ${quotedList(options, "o")}`, { expected: quotedList(options, "or") });

export const text =
  ({ minimum, maximum, trimmed = false }: { minimum: number; maximum: number; trimmed?: boolean }) =>
  (input: unknown) => {
    if (typeof input !== "string" || !input.isWellFormed()) return NOT_A_TEXT;
    const value = trimmed ? input.trim() : input;
    const length = [...value].length;
    if (length < minimum) return new Refusal("string_too_short", minimum === 1 ? "No puede quedar vacío" : `Tiene que tener al menos ${minimum} caracteres`, { min_length: minimum });
    if (length > maximum) return new Refusal("string_too_long", `Puede tener hasta ${maximum} caracteres`, { max_length: maximum });
    return value;
  };

const YES = ["1", "true", "t", "yes", "y", "on"];
const NO = ["0", "false", "f", "no", "n", "off"];

export function yesOrNo(input: unknown) {
  if (typeof input === "boolean") return input;
  if (typeof input !== "string" && !Number.isInteger(input)) return new Refusal("bool_type", "Tiene que ser true o false");
  const answer = String(input).toLowerCase();
  if (YES.includes(answer)) return true;
  return NO.includes(answer) ? false : new Refusal("bool_parsing", "Tiene que ser true o false");
}

export const filledList =
  <Item>(item: (input: unknown) => Item | Refusal, maximum: number) =>
  (input: unknown) => {
    if (!Array.isArray(input)) return new Refusal("list_type", "Tiene que ser una lista");
    const sizes = { field_type: "List", actual_length: input.length };
    if (!input.length) return new Refusal("too_short", "Tiene que tener al menos un elemento", { ...sizes, min_length: 1 });
    if (input.length > maximum) return new Refusal("too_long", `Puede tener hasta ${maximum} elementos`, { ...sizes, max_length: maximum });
    const items: Item[] = [];
    const refusals: [number, Refusal][] = [];
    for (const [position, sent] of input.entries()) {
      const value = item(sent);
      if (value instanceof Refusal) refusals.push([position, value]);
      else items.push(value);
    }
    return refusals.length ? new ItemRefusals(refusals) : items;
  };

export const optional = <Value>(field: (input: unknown) => Value | Refusal, valueIfMissing: Value) => Object.assign((input: unknown) => field(input), { valueIfMissing });

export const unchangedIfNull = <Value>(field: (input: unknown) => Value) => optional((input) => (input === null ? undefined : field(input)), undefined);

export const optionalOrNull = <Value>(field: (input: unknown) => Value) => optional((input) => (input === null ? null : field(input)), undefined);

export async function readBody(http: Context): Promise<unknown> {
  const bytes = await http.req.arrayBuffer();
  if (!bytes.byteLength) return null;
  const text = new TextDecoder().decode(bytes);
  if (!JSON_CONTENT.test(http.req.header("Content-Type") ?? "")) return text;
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch (error) {
    const position = Number(/position (\d+)/.exec((error as Error).message)?.[1] ?? text.length);
    throw new Problem(422, [{ type: "json_invalid", loc: ["body", position], msg: "El cuerpo no es un JSON válido", input: {}, ctx: { error: "JSON mal formado" } }]);
  }
}

export function validate<Path extends Fields, Body extends Fields = {}, Query extends Fields = {}>(
  http: Context,
  path: Path,
  body?: { sent: unknown; fields: Body; rejectsOthers?: boolean },
  query?: Query,
) {
  const problems: FieldProblem[] = [];
  const values: Record<string, unknown> = {};

  const check = (place: "path" | "query" | "body", name: string, field: Field, input: unknown) => {
    const value = field(input);
    if (value instanceof Refusal) problems.push({ ...value, loc: [place, name], input });
    else if (value instanceof ItemRefusals) for (const [position, refusal] of value.byPosition) problems.push({ ...refusal, loc: [place, name, position], input: (input as unknown[])[position] });
    else values[name] = value;
  };

  const checkReceived = (place: "query" | "body", received: Map<string, unknown>, fields: Fields, sent: unknown) => {
    for (const [name, field] of Object.entries(fields))
      if (received.has(name)) check(place, name, field, received.get(name));
      else if ("valueIfMissing" in field) values[name] = field.valueIfMissing;
      else problems.push({ ...MISSING_FIELD, loc: [place, name], input: sent });
  };

  const checkBody = (sent: unknown, fields: Body, rejectsOthers: boolean) => {
    if (sent === null) return problems.push({ type: "missing", loc: ["body"], msg: "Falta el cuerpo de la petición", input: null });
    if (typeof sent !== "object" || Array.isArray(sent)) return problems.push({ type: "model_attributes_type", loc: ["body"], msg: "Tiene que ser un objeto JSON", input: sent });
    const received = new Map(Object.entries(sent));
    checkReceived("body", received, fields, sent);
    if (!rejectsOthers) return;
    for (const [name, input] of received) if (!Object.hasOwn(fields, name)) problems.push({ type: "extra_forbidden", loc: ["body", name], msg: "Este campo no existe", input });
  };

  for (const [name, field] of Object.entries(path)) check("path", name, field, http.req.param(name));
  if (query) checkReceived("query", new Map(new URL(http.req.url).searchParams), query, null);
  if (body) checkBody(body.sent, body.fields, body.rejectsOthers ?? false);
  if (problems.length) throw new Problem(422, problems);
  return values as Values<Path> & Values<Query> & Values<Body>;
}
