import { expect, test } from "vitest";
import { date, momentWithZone } from "../src/dates";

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
  [".5", "date_from_datetime_inexact"],
  [-62167219200001, "date_from_datetime_parsing"],
  [Infinity, "date_from_datetime_parsing"],
  [{}, "date_type"],
];
for (const [input, type] of refused) test(`${JSON.stringify(input)} da ${type}`, () => expect(date(input)).toMatchObject({ type }));

const acceptedMoments: [string | number, string][] = [
  ["2026-12-31T23:59:59.999999-00:01", "2027-01-01 00:00:59.999999"],
  ["0001-01-01T00:00Z", "0001-01-01 00:00:00.000000"],
  ["2026-11-15 13:00:00,000001+0000", "2026-11-15 13:00:00.000001"],
  [1.9999999, "1970-01-01 00:00:02.000000"],
  [-0.000001, "1969-12-31 23:59:59.999999"],
  [".5", "1970-01-01 00:00:00.500000"],
  ["-.5", "1969-12-31 23:59:59.500000"],
  ["5.", "1970-01-01 00:00:05.000000"],
];
for (const [input, stored] of acceptedMoments) test(`${input} es el instante ${stored}`, () => expect(momentWithZone(input)).toBe(stored));

const refusedMoments: [unknown, string][] = [
  ["0000-12-31T23:00:00-04:00", "datetime_parsing"],
  ["2026-11-15T13:60:00Z", "datetime_from_date_parsing"],
  ["2026-11-15T13:00:60Z", "datetime_from_date_parsing"],
  ["2026-11-15T13:00:00+04:60", "datetime_from_date_parsing"],
  ["2026-11-15Z", "datetime_from_date_parsing"],
  [".", "datetime_from_date_parsing"],
  ["-.", "datetime_from_date_parsing"],
  ["5.5.5", "datetime_from_date_parsing"],
  [[], "datetime_type"],
];
for (const [input, type] of refusedMoments) test(`${JSON.stringify(input)} como instante da ${type}`, () => expect(momentWithZone(input)).toMatchObject({ type }));
