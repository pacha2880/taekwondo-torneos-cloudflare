import { storedTime } from "./stored_values";
import { Refusal } from "./validation";

type Moment = { milliseconds: number; microseconds: number; minutesAheadOfUtc: number | null };

const WRITTEN = /^(\d{4}-\d{2}-\d{2})(?:[Tt _](\d{2}:\d{2})(?::(\d{2})(?:[.,](\d+))?)?([Zz]|[+\-−](?:[01]\d|2[0-3]):?[0-5]\d)?)?$/;
const NUMBER_AS_TEXT = /^[+-]?(\d+(\.\d*)?|\.\d+)$/;
const GREATEST_COUNT_OF_SECONDS = 20_000_000_000;
const MILLISECONDS_PER_MINUTE = 60_000;
const MILLISECONDS_PER_DAY = 86_400_000;
const START_OF_YEAR_0 = Date.parse("0000-01-01T00:00:00Z");
const START_OF_YEAR_1 = Date.parse("0001-01-01T00:00:00Z");
const LAST_MILLISECOND_OF_YEAR_9999 = Date.parse("9999-12-31T23:59:59.999Z");
const NOT_A_DATE = "Tiene que ser una fecha AAAA-MM-DD";
const NOT_A_MOMENT = "Tiene que ser una fecha y hora ISO 8601";

function readCountSince1970(count: number): Moment | null {
  const millisecondsPerUnit = Math.abs(count) > GREATEST_COUNT_OF_SECONDS ? 1 : 1000;
  const whole = Math.floor(count);
  const microseconds = Math.round((count - whole) * millisecondsPerUnit * 1000);
  const milliseconds = whole * millisecondsPerUnit + Math.floor(microseconds / 1000);
  return milliseconds >= START_OF_YEAR_0 && milliseconds <= LAST_MILLISECOND_OF_YEAR_9999 ? { milliseconds, microseconds: microseconds % 1000, minutesAheadOfUtc: 0 } : null;
}

function readZone(zone: string | undefined) {
  if (zone === undefined) return null;
  if (zone.toUpperCase() === "Z") return 0;
  const minutes = Number(zone.slice(1, 3)) * 60 + Number(zone.slice(-2));
  return zone.startsWith("+") ? minutes : -minutes;
}

function readWrittenMoment(written: string): Moment | null {
  const [, day, clock = "00:00", seconds = "00", fraction = "", zone] = WRITTEN.exec(written) ?? [];
  const sixDecimals = fraction.padEnd(6, "0").slice(0, 6);
  const standard = `${day}T${clock}:${seconds}.${sixDecimals.slice(0, 3)}Z`;
  const milliseconds = Date.parse(standard);
  const exists = !Number.isNaN(milliseconds) && new Date(milliseconds).toISOString() === standard;
  return exists ? { milliseconds, microseconds: Number(sixDecimals.slice(3)), minutesAheadOfUtc: readZone(zone) } : null;
}

const readMoment = (input: string | number) => (typeof input === "string" && !NUMBER_AS_TEXT.test(input) ? readWrittenMoment(input) : readCountSince1970(Number(input)));

export function date(input: unknown) {
  if (typeof input !== "string" && typeof input !== "number") return new Refusal("date_type", NOT_A_DATE);
  const moment = readMoment(input);
  if (!moment) return new Refusal("date_from_datetime_parsing", NOT_A_DATE, { error: "No se entiende como fecha" });
  if (moment.milliseconds % MILLISECONDS_PER_DAY !== 0 || moment.microseconds !== 0) return new Refusal("date_from_datetime_inexact", NOT_A_DATE);
  if (moment.milliseconds < START_OF_YEAR_1) return new Refusal("date_parsing", NOT_A_DATE, { error: "El año tiene que ser 1 o más" });
  return new Date(moment.milliseconds).toISOString().slice(0, "AAAA-MM-DD".length);
}

export function momentWithZone(input: unknown) {
  if (typeof input !== "string" && typeof input !== "number") return new Refusal("datetime_type", NOT_A_MOMENT);
  const moment = readMoment(input);
  if (!moment) return new Refusal(typeof input === "string" ? "datetime_from_date_parsing" : "datetime_parsing", NOT_A_MOMENT, { error: "No se entiende como fecha y hora" });
  if (moment.minutesAheadOfUtc === null) return new Refusal("timezone_aware", "Tiene que llevar zona horaria (por ejemplo Z o -04:00)");
  const inUtc = moment.milliseconds - moment.minutesAheadOfUtc * MILLISECONDS_PER_MINUTE;
  if (Math.min(moment.milliseconds, inUtc) < START_OF_YEAR_1 || inUtc > LAST_MILLISECOND_OF_YEAR_9999)
    return new Refusal("datetime_parsing", NOT_A_MOMENT, { error: "El año tiene que ir de 1 a 9999" });
  return storedTime(inUtc, moment.microseconds);
}
