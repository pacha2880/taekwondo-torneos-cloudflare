import { categoryName } from "./category_name";
import { isDisqualifiedInSql } from "./disqualification";
import { IS_FESTIVAL_IN_SQL } from "./festival";

type AwardedCategory = {
  id: number;
  discipline: string;
  gender: string;
  age_label: string;
  weight_label: string;
  grade_group_name: string | null;
  poomsae_min_gold: number | null;
  poomsae_min_silver: number | null;
  poomsae_min_bronze: number | null;
};
type Entry = { category_id: number; athlete_id: number; is_disqualified: number; score: number | null };
type BracketMatch = {
  category_id: number;
  id: number;
  next_match_id: number | null;
  status: string;
  athlete_red_id: number | null;
  athlete_blue_id: number | null;
  winner_id: number | null;
  forfeited_athlete_id: number | null;
};
type Medalist = { id: number; name: string; club_id: number; club_name: string };
type Medals = { gold: number | null; silver: number | null; bronze: number | null; without_fight: boolean };

const NO_MEDALS: Medals = { gold: null, silver: null, bronze: null, without_fight: false };

function lostFighting(match: BracketMatch | undefined) {
  if (match?.status !== "FINISHED") return null;
  return match.winner_id === match.athlete_red_id ? match.athlete_blue_id : match.athlete_red_id;
}

const withdrew = (match: BracketMatch | undefined) => match?.forfeited_athlete_id ?? null;

const wasContested = (match: BracketMatch) => match.status === "FINISHED" || match.forfeited_athlete_id !== null;

function medalsOfBracket(matches: BracketMatch[]): Medals {
  const final = matches.find(({ next_match_id }) => next_match_id === null);
  if (!final || final.winner_id === null) return NO_MEDALS;
  const gold = final.winner_id;
  const semifinals = matches.filter(({ next_match_id }) => next_match_id === final.id);
  const championSemifinal = semifinals.find(({ winner_id }) => winner_id === gold);
  const otherSemifinal = semifinals.find(({ winner_id }) => winner_id !== gold);

  const silver = withdrew(final) ?? lostFighting(final) ?? lostFighting(championSemifinal) ?? withdrew(championSemifinal);
  const bronzeCandidates = [lostFighting(championSemifinal), lostFighting(otherSemifinal), withdrew(championSemifinal), withdrew(otherSemifinal)];
  const bronze = bronzeCandidates.find((athleteId) => athleteId !== null && athleteId !== silver) ?? null;
  return { gold, silver, bronze, without_fight: !matches.some((match) => match.winner_id === gold && wasContested(match)) };
}

function medalsWithoutBracket(entries: Entry[]): Medals {
  const [only, ...others] = entries;
  if (!only || others.length || only.is_disqualified === 1) return NO_MEDALS;
  return { ...NO_MEDALS, gold: only.athlete_id, without_fight: true };
}

function medalsOfPoomsae(category: AwardedCategory, entries: Entry[]): Medals {
  const scored = entries.flatMap(({ athlete_id, score }) => (score === null ? [] : [{ athlete_id, score }])).sort((one, other) => other.score - one.score);
  const [first, second, third] = scored;
  if (!first) return NO_MEDALS;
  if (entries.length > 1) return { ...NO_MEDALS, gold: first.athlete_id, silver: second?.athlete_id ?? null, bronze: third?.athlete_id ?? null };

  const reaches = (minimum: number | null) => minimum === null || first.score >= minimum;
  if (reaches(category.poomsae_min_gold)) return { ...NO_MEDALS, gold: first.athlete_id };
  if (reaches(category.poomsae_min_silver)) return { ...NO_MEDALS, silver: first.athlete_id };
  if (reaches(category.poomsae_min_bronze)) return { ...NO_MEDALS, bronze: first.athlete_id };
  return NO_MEDALS;
}

export function findMedalists(sql: SqlStorage, athleteIds: number[]) {
  const medalists = sql
    .exec<Medalist>(
      `SELECT athletes.id, athletes.name, club_id, clubs.name AS club_name
      FROM athletes JOIN clubs ON clubs.id = club_id
      WHERE athletes.id IN (SELECT value FROM json_each(?))`,
      JSON.stringify(athleteIds),
    )
    .toArray();
  return new Map(medalists.map((medalist) => [medalist.id, medalist]));
}

export function findMedals(sql: SqlStorage, tournamentId: number) {
  const categories = sql
    .exec<AwardedCategory>(
      `SELECT categories.id, discipline, gender, age_label, weight_label, grade_groups.name AS grade_group_name,
        poomsae_min_gold, poomsae_min_silver, poomsae_min_bronze
      FROM categories
      JOIN age_divisions ON age_divisions.id = age_division_id
      LEFT JOIN grade_groups ON grade_groups.id = grade_group_id
      WHERE categories.tournament_id = ? AND NOT (${IS_FESTIVAL_IN_SQL})
      ORDER BY categories.id`,
      tournamentId,
    )
    .toArray();
  const entries = sql
    .exec<Entry>(
      `SELECT category_id, athlete_id, ${isDisqualifiedInSql("weigh_in_status")} AS is_disqualified, score
      FROM categories
      JOIN registrations ON category_id = categories.id
      LEFT JOIN poomsae_scores ON registration_id = registrations.id
      WHERE tournament_id = ?
      ORDER BY registrations.id`,
      tournamentId,
    )
    .toArray();
  const matches = sql
    .exec<BracketMatch>(
      `SELECT category_id, matches.id, next_match_id, status, athlete_red_id, athlete_blue_id, winner_id, forfeited_athlete_id
      FROM categories
      JOIN brackets ON category_id = categories.id
      JOIN matches ON bracket_id = brackets.id
      WHERE categories.tournament_id = ?`,
      tournamentId,
    )
    .toArray();
  const entriesByCategory = Map.groupBy(entries, ({ category_id }) => category_id);
  const matchesByCategory = Map.groupBy(matches, ({ category_id }) => category_id);

  const medalsOf = (category: AwardedCategory) => {
    const enrolled = entriesByCategory.get(category.id) ?? [];
    if (category.discipline === "POOMSAE") return medalsOfPoomsae(category, enrolled);
    const bracket = matchesByCategory.get(category.id);
    return bracket ? medalsOfBracket(bracket) : medalsWithoutBracket(enrolled);
  };
  return categories.map((category) => ({ category_id: category.id, category_name: categoryName(category), has_bracket: matchesByCategory.has(category.id), ...medalsOf(category) }));
}
