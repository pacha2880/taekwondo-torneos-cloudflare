import { canSeeTournament } from "../access";
import type { Operation } from "../api";
import { findMedals } from "../medals";
import { Problem } from "../problems";
import { integer, validate } from "../validation";

type Medalist = { id: number; name: string; club_id: number; club_name: string };

const NOT_STARTED = ["REGISTRATION_OPEN", "WEIGH_IN"];

export const list_tournament_podiums: Operation = ({ http, storage }) => {
  const { sql } = storage;
  const { tournament_id } = validate(http, { tournament_id: integer() });

  const tournament = sql.exec<{ status: string }>("SELECT status FROM tournaments WHERE id = ?", tournament_id).toArray()[0];
  if (!tournament || !canSeeTournament(tournament.status, null)) throw new Problem(404, "Torneo no encontrado");
  if (NOT_STARTED.includes(tournament.status)) throw new Problem(409, "Los resultados se conocen desde que empieza el torneo");

  const podiums = findMedals(sql, tournament_id);
  const medalistIds = podiums.flatMap(({ gold, silver, bronze }) => [gold, silver, bronze]).filter((athleteId) => athleteId !== null);
  const medalists = sql
    .exec<Medalist>(
      `SELECT athletes.id, athletes.name, club_id, clubs.name AS club_name
      FROM athletes JOIN clubs ON clubs.id = club_id
      WHERE athletes.id IN (SELECT value FROM json_each(?))`,
      JSON.stringify(medalistIds),
    )
    .toArray();
  const medalistById = new Map(medalists.map((medalist) => [medalist.id, medalist]));
  const medalist = (athleteId: number | null) => (athleteId === null ? null : medalistById.get(athleteId)!);

  return http.json(podiums.map((podium) => ({ ...podium, gold: medalist(podium.gold), silver: medalist(podium.silver), bronze: medalist(podium.bronze) })));
};
