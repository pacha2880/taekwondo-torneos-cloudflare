import { expect, test } from "vitest";
import { date } from "../src/dates";

const accepted: [string | number, string][] = [
  ["2026-11-15T00:00:00.0000009Z", "2026-11-15"],
  ["2026-11-15_00:00:00,0−2359", "2026-11-15"],
  ["2026-11-15t00:00", "2026-11-15"],
  [-62135596800000, "0001-01-01"],
  [19999958400, "2603-10-11"],
  [-86400, "1969-12-31"],
];
for (const [input, day] of accepted) test(`${input} es el día ${day}`, () => expect(date(input)).toBe(day));

const refused: [unknown, string][] = [
  ["2026-11-15T00:00:00.000001Z", "date_from_datetime_inexact"],
  ["2026-11-15T24:00:00Z", "date_from_datetime_parsing"],
  ["2026-11-15T00:00:00+24:00", "date_from_datetime_parsing"],
  ["2026-11-15T00:00:00.Z", "date_from_datetime_parsing"],
  ["2026-11-15Z", "date_from_datetime_parsing"],
  ["2026-13-01", "date_from_datetime_parsing"],
  ["2026-11-15\n", "date_from_datetime_parsing"],
  ["0000-01-01T00:00", "date_parsing"],
  [0.000001, "date_from_datetime_inexact"],
  [-62167219200001, "date_from_datetime_parsing"],
  [Infinity, "date_from_datetime_parsing"],
  [{}, "date_type"],
];
for (const [input, type] of refused) test(`${JSON.stringify(input)} da ${type}`, () => expect(date(input)).toMatchObject({ type }));
