import type { Context } from "hono";
import { withoutOuterSpaces } from "./outer_spaces";
import { type FieldProblem, Problem } from "./problems";
import { readBytes } from "./request_body";

const LEAST_INTEGER = -2147483648;
const GREATEST_INTEGER = 2147483647;
const WHOLE_NUMBER_AS_TEXT = /^[+-]?\d+(_\d+)*(\.0+)?$/;
const JSON_CONTENT = /^application\/([\w.-]+\+)?json\s*(;|$)/i;
const DECIMAL_NUMBER_AS_TEXT = /^[+-]?(\d+(_\d+)*(\.(\d+(_\d+)*)?)?|\.\d+(_\d+)*)(e[+-]?\d+(_\d+)*)?$/i;
const NOT_FINITE_AS_TEXT = /^[+-]?(inf|infinity|nan)$/i;
const NOT_A_NUMBER = "Tiene que ser un número";
const NOT_WHOLE = "Tiene que ser un número entero";

export class Refusal {
  constructor(
    readonly type: string,
    readonly msg: string,
    readonly ctx?: object,
  ) {}
}

type Refused = { path: (string | number)[]; refusal: Refusal; input: unknown };

export class InnerRefusals {
  constructor(readonly refused: Refused[]) {}
}

export const MISSING_FIELD = new Refusal("missing", "Falta este campo");
export const NOT_A_TEXT = new Refusal("string_type", "Tiene que ser un texto");

const NOT_AN_OBJECT = new Refusal("model_attributes_type", "Tiene que ser un objeto JSON");

export type Received = Map<string, unknown>;
type Field = { (input: unknown, received: Received): unknown; valueIfMissing?: unknown; readIfMissing?: (received: Received) => unknown };
type Fields = Record<string, Field>;
export type Accepted<Checked extends Field> = Exclude<ReturnType<Checked>, Refusal | InnerRefusals>;
type Values<Checked extends Fields> = { [Name in keyof Checked]: Accepted<Checked[Name]> };

function refusedAt(place: string | number, value: unknown, input: unknown): Refused[] {
  if (value instanceof Refusal) return [{ path: [place], refusal: value, input }];
  return value instanceof InnerRefusals ? value.refused.map((inner) => ({ ...inner, path: [place, ...inner.path] })) : [];
}

function readFields(received: Received, fields: Fields, sent: unknown) {
  const values: Record<string, unknown> = {};
  const refused: Refused[] = [];
  for (const [name, field] of Object.entries(fields))
    if (received.has(name)) {
      const input = received.get(name);
      values[name] = field(input, received);
      refused.push(...refusedAt(name, values[name], input));
    } else if (field.readIfMissing) {
      values[name] = field.readIfMissing(received);
      refused.push(...refusedAt(name, values[name], null));
    } else if ("valueIfMissing" in field) values[name] = field.valueIfMissing;
    else refused.push({ path: [name], refusal: MISSING_FIELD, input: sent });
  return { values, refused };
}

const tooGreat = (maximum: number) => new Refusal("less_than_equal", `Tiene que ser ${maximum} o menos`, { le: maximum });

const tooSmall = (minimum: number) => new Refusal("greater_than_equal", `Tiene que ser ${minimum} o más`, { ge: minimum });

const notAbove = (limit: number) => new Refusal("greater_than", `Tiene que ser mayor que ${limit}`, { gt: limit });

function readWholeNumber(input: unknown) {
  if (typeof input === "boolean") return Number(input);
  if (typeof input === "number") return Number.isInteger(input) ? input : new Refusal("int_from_float", NOT_WHOLE);
  if (typeof input !== "string") return new Refusal("int_type", NOT_WHOLE);
  const written = withoutOuterSpaces(input);
  return WHOLE_NUMBER_AS_TEXT.test(written) ? Number(written.replaceAll("_", "")) : new Refusal("int_parsing", NOT_WHOLE);
}

export const integer =
  (minimum = LEAST_INTEGER, maximum = GREATEST_INTEGER) =>
  (input: unknown) => {
    const number = readWholeNumber(input);
    if (number instanceof Refusal) return number;
    if (number > maximum) return tooGreat(maximum);
    if (number < minimum) return tooSmall(minimum);
    return number;
  };

function readDecimalNumber(input: unknown) {
  if (typeof input === "number" || typeof input === "boolean") return Number(input);
  if (typeof input !== "string") return new Refusal("float_type", NOT_A_NUMBER);
  const written = withoutOuterSpaces(input);
  if (NOT_FINITE_AS_TEXT.test(written)) return /nan/i.test(written) ? NaN : Number(`${written.startsWith("-") ? "-" : ""}Infinity`);
  return DECIMAL_NUMBER_AS_TEXT.test(written) ? Number(written.replaceAll("_", "")) : new Refusal("float_parsing", NOT_A_NUMBER);
}

export const decimalNumber =
  ({ decimals, refusal, above = -Infinity, minimum = -Infinity, maximum = Infinity }: { decimals: number; refusal: string; above?: number; minimum?: number; maximum?: number }) =>
  (input: unknown) => {
    const number = readDecimalNumber(input);
    if (number instanceof Refusal) return number;
    if (maximum < Infinity && !(number <= maximum)) return tooGreat(maximum);
    if (above > -Infinity && !(number > above)) return notAbove(above);
    if (number < minimum) return tooSmall(minimum);
    return Number.isFinite(number) && Number(number.toFixed(decimals)) === number ? number : new Refusal("value_error", refusal, { error: {} });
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
    const value = trimmed ? withoutOuterSpaces(input) : input;
    const length = [...value].length;
    if (length < minimum) return new Refusal("string_too_short", minimum === 1 ? "No puede quedar vacío" : `Tiene que tener al menos ${minimum} caracteres`, { min_length: minimum });
    if (length > maximum) return new Refusal("string_too_long", `Puede tener hasta ${maximum} caracteres`, { max_length: maximum });
    return value;
  };

export const textMatching = (pattern: RegExp) => (input: unknown) => {
  if (typeof input !== "string" || !input.isWellFormed()) return NOT_A_TEXT;
  return pattern.test(input) ? input : new Refusal("string_pattern_mismatch", "No tiene el formato esperado", { pattern: pattern.source });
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

export const list =
  <Item>(item: (input: unknown) => Item | Refusal | InnerRefusals, { minimum = 0, maximum = Infinity } = {}) =>
  (input: unknown) => {
    if (!Array.isArray(input)) return new Refusal("list_type", "Tiene que ser una lista");
    const sizes = { field_type: "List", actual_length: input.length };
    if (input.length > maximum) return new Refusal("too_long", `Puede tener hasta ${maximum} elementos`, { ...sizes, max_length: maximum });
    const items = input.map((sent) => item(sent));
    const refused = items.flatMap((value, position) => refusedAt(position, value, input[position]));
    if (refused.length) return new InnerRefusals(refused);
    if (input.length < minimum) return new Refusal("too_short", `Tiene que tener al menos ${minimum === 1 ? "un elemento" : `${minimum} elementos`}`, { ...sizes, min_length: minimum });
    return items as Item[];
  };

export const withoutRepeating =
  <Item>(items: (input: unknown) => Item[] | Refusal | InnerRefusals, refusal: string) =>
  (input: unknown) => {
    const values = items(input);
    return Array.isArray(values) && new Set(values).size < values.length ? new Refusal("value_error", refusal, { error: {} }) : values;
  };

export const object =
  <Checked extends Fields>(fields: Checked) =>
  (input: unknown) => {
    if (typeof input !== "object" || input === null || Array.isArray(input)) return NOT_AN_OBJECT;
    const { values, refused } = readFields(new Map(Object.entries(input)), fields, input);
    return refused.length ? new InnerRefusals(refused) : (values as Values<Checked>);
  };

export const optional = <Value>(field: (input: unknown) => Value | Refusal, valueIfMissing: Value) => Object.assign((input: unknown) => field(input), { valueIfMissing });

export const readEvenIfMissing = <Value, ValueIfMissing>(field: (input: unknown, received: Received) => Value, readIfMissing: (received: Received) => ValueIfMissing) =>
  Object.assign((input: unknown, received: Received): Value | ValueIfMissing => field(input, received), { readIfMissing });

export const unchangedIfNull = <Value>(field: (input: unknown) => Value) => optional((input) => (input === null ? undefined : field(input)), undefined);

export const orNull = <Value>(field: (input: unknown) => Value) => (input: unknown) => (input === null ? null : field(input));

export const optionalOrNull = <Value>(field: (input: unknown) => Value) => optional(orNull(field), undefined);

export function requireFilled(changes: Record<string, unknown>, namesThatCanBeEmpty: string[] = []) {
  const emptied = Object.entries(changes).filter(([name, value]) => value === null && !namesThatCanBeEmpty.includes(name));
  if (emptied.length) throw new Problem(422, `Estos campos no pueden quedar vacíos: ${emptied.map(([name]) => name).join(", ")}`);
}

export const decodeKeepingFirstMark = (bytes: ArrayBuffer) => new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes);

export async function readBody(http: Context): Promise<unknown> {
  const bytes = await readBytes(http);
  if (!bytes.byteLength) return null;
  const text = decodeKeepingFirstMark(bytes);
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

  const check = (place: "path" | "query" | "body", received: Received, fields: Fields, sent: unknown) => {
    const read = readFields(received, fields, sent);
    Object.assign(values, read.values);
    problems.push(...read.refused.map(({ path, refusal, input }) => ({ ...refusal, loc: [place, ...path], input })));
  };

  const checkBody = (sent: unknown, fields: Body, rejectsOthers: boolean) => {
    if (sent === null) return problems.push({ type: "missing", loc: ["body"], msg: "Falta el cuerpo de la petición", input: null });
    if (typeof sent !== "object" || Array.isArray(sent)) return problems.push({ ...NOT_AN_OBJECT, loc: ["body"], input: sent });
    const received = new Map(Object.entries(sent));
    check("body", received, fields, sent);
    if (!rejectsOthers) return;
    for (const [name, input] of received) if (!Object.hasOwn(fields, name)) problems.push({ type: "extra_forbidden", loc: ["body", name], msg: "Este campo no existe", input });
  };

  check("path", new Map(Object.entries(http.req.param())), path, null);
  if (query) check("query", new Map(new URL(http.req.url).searchParams), query, null);
  if (body) checkBody(body.sent, body.fields, body.rejectsOthers ?? false);
  if (problems.length) throw new Problem(422, problems);
  return values as Values<Path> & Values<Query> & Values<Body>;
}
