import { type BracketMatch, type Entry, findMedalists, findResults, loserOf, rankByScore } from "./medals";
import { requireStarted } from "./published_results";
import { findRegistration } from "./registrations";
import { shownTime } from "./stored_values";

type Results = ReturnType<typeof findResults>[number];

const NO_PLACE = { place_min: null, place_max: null };
const only = (place: number) => ({ place_min: place, place_max: place });

const LOST_MATCH_STATUSES = ["FINISHED", "WALKOVER"];

const lostBy = (athleteId: number) => (match: BracketMatch) => LOST_MATCH_STATUSES.includes(match.status) && loserOf(match) === athleteId;

function placeOfLoser({ round_number }: BracketMatch, { matches, medals }: Results) {
  const roundsLeft = Math.max(...matches.map((match) => match.round_number)) - round_number;
  const isFinalDecided = medals.gold !== null;
  return roundsLeft === 1 && isFinalDecided ? only(4) : { place_min: 2 ** roundsLeft + 1, place_max: 2 ** (roundsLeft + 1) };
}

function placeByScore(athleteId: number, entries: Entry[]) {
  const position = rankByScore(entries).findIndex(({ athlete_id }) => athlete_id === athleteId);
  return position < 0 ? NO_PLACE : only(position + 1);
}

function findPlace({ athlete_id, is_disqualified }: Entry, results: Results) {
  const { gold, silver, bronze } = results.medals;
  if (results.isFestival || is_disqualified === 1) return NO_PLACE;
  const medal = [gold, silver, bronze].indexOf(athlete_id);
  if (medal >= 0) return only(medal + 1);
  const isOnlyEntry = results.entries.length === 1;
  if (results.discipline === "POOMSAE") return isOnlyEntry ? NO_PLACE : placeByScore(athlete_id, results.entries);
  const lost = results.matches.find(lostBy(athlete_id));
  return lost ? placeOfLoser(lost, results) : NO_PLACE;
}

export function showAwards(sql: SqlStorage, column: "id" | "tournament_id", value: number) {
  const categories = findResults(sql, column, value);
  const athletes = findMedalists(sql, categories.flatMap(({ entries }) => entries));

  const show = (entry: Entry, results: Results) => {
    const { registration_id, athlete_id, award_delivered_at, award_delivered_by } = entry;
    const { name, club_name } = athletes.get(athlete_id)!;
    return {
      registration_id,
      athlete_id,
      athlete_name: name,
      club_name,
      category_id: results.category_id,
      category_name: results.category_name,
      ...findPlace(entry, results),
      award_delivered: award_delivered_at !== null,
      award_delivered_at: award_delivered_at && shownTime(award_delivered_at),
      award_delivered_by,
    };
  };
  return categories.flatMap((results) =>
    results.entries.map((entry) => show(entry, results)).sort((one, other) => (one.place_min ?? Number.MAX_VALUE) - (other.place_min ?? Number.MAX_VALUE)),
  );
}

export function findRegistrationToAward(sql: SqlStorage, registrationId: number) {
  const registration = findRegistration(sql, registrationId);
  requireStarted(registration.status);
  return registration;
}

export const showAward = (sql: SqlStorage, { id, category_id }: { id: number; category_id: number }) => showAwards(sql, "id", category_id).find(({ registration_id }) => registration_id === id)!;

export const saveDelivery = (sql: SqlStorage, registrationId: number, deliveredAt: string | null, deliveredBy: string | null) =>
  sql.exec("UPDATE registrations SET award_delivered_at = ?, award_delivered_by = ? WHERE id = ?", deliveredAt, deliveredBy, registrationId);
