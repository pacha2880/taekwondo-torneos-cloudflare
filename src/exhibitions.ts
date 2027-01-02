import { canSeeTournament, type Requester } from "./access";
import { BRACKET_COLUMNS, type StoredBracket } from "./bracket_view";
import { entriesWithMedal, findMedalists, findMedals } from "./medals";
import { Problem } from "./problems";

type FirstRoundMatch = { athlete_red_id: number | null; athlete_blue_id: number | null };

const findFirstRounds = (sql: SqlStorage, tournamentId: number) =>
  sql
    .exec<FirstRoundMatch>(
      `SELECT athlete_red_id, athlete_blue_id
      FROM brackets JOIN matches ON bracket_id = brackets.id
      WHERE category_id IS NULL AND tournament_id = ? AND round_number = 1`,
      tournamentId,
    )
    .toArray();

export function findCandidates(sql: SqlStorage, tournamentId: number) {
  const champions = findMedals(sql, tournamentId).flatMap((medals) => (medals.without_fight && medals.gold !== null ? [{ ...medals, gold: medals.gold }] : []));
  const athletes = findMedalists(sql, champions.flatMap(entriesWithMedal));
  const firstRounds = findFirstRounds(sql, tournamentId);
  return champions.map(({ gold, category_id, category_name }) => ({
    ...athletes.get(gold)!,
    category_id,
    category_name,
    exhibition_brackets: firstRounds.filter(({ athlete_red_id, athlete_blue_id }) => athlete_red_id === gold || athlete_blue_id === gold).length,
  }));
}

export function requireTournamentThatExhibits(status: string) {
  if (status !== "IN_PROGRESS") throw new Problem(409, "Las llaves de exhibición solo se arman y se borran con el torneo en curso");
}

export function requireCandidates(sql: SqlStorage, tournamentId: number, athleteIds: number[]) {
  const candidateIds = new Set(findCandidates(sql, tournamentId).map(({ id }) => id));
  const others = athleteIds.filter((id) => !candidateIds.has(id));
  if (!others.length) return;
  const athletes = sql.exec<{ id: number; name: string }>("SELECT id, name FROM athletes WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(others)).toArray();
  const nameById = new Map(athletes.map(({ id, name }) => [id, name]));
  throw new Problem(422, `No son campeones sin pelea de este torneo: ${others.map((id) => nameById.get(id) ?? id).join(", ")}`);
}

export function nextExhibitionName(sql: SqlStorage, tournamentId: number) {
  const brackets = sql.exec<{ name: string }>("SELECT name FROM brackets WHERE category_id IS NULL AND tournament_id = ?", tournamentId).toArray();
  const taken = new Set(brackets.map(({ name }) => name));
  let number = taken.size + 1;
  while (taken.has(`Exhibición ${number}`)) number++;
  return `Exhibición ${number}`;
}

export function findExhibition(sql: SqlStorage, bracketId: number, requester: Requester | null) {
  const found = sql
    .exec<StoredBracket & { status: string }>(
      `SELECT ${BRACKET_COLUMNS}, status FROM brackets JOIN tournaments ON tournaments.id = tournament_id WHERE category_id IS NULL AND brackets.id = ?`,
      bracketId,
    )
    .toArray()[0];
  if (!found || !canSeeTournament(found.status, requester)) throw new Problem(404, "Llave de exhibición no encontrada");
  return found;
}

export const findExhibitionsOfTournament = (sql: SqlStorage, tournamentId: number) =>
  sql.exec<StoredBracket>(`SELECT ${BRACKET_COLUMNS} FROM brackets WHERE category_id IS NULL AND tournament_id = ? ORDER BY id`, tournamentId).toArray();
