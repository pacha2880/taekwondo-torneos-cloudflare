import { Problem } from "./problems";

type WaitingCategory = { id: number; area_id: number | null; pending_matches: number };

function assignAreas(sql: SqlStorage, tournamentId: number) {
  const categories = sql
    .exec<WaitingCategory>(
      `SELECT categories.id, categories.area_id, count(*) AS pending_matches
      FROM categories
      JOIN brackets ON category_id = categories.id
      JOIN matches ON bracket_id = brackets.id
      WHERE categories.tournament_id = ? AND status = 'PENDING'
      GROUP BY categories.id
      ORDER BY pending_matches DESC, categories.id`,
      tournamentId,
    )
    .toArray();
  const areas = sql
    .exec<{ id: number }>("SELECT id FROM areas WHERE tournament_id = ? ORDER BY id", tournamentId)
    .toArray()
    .map(({ id }) => ({ id, load: 0 }));

  for (const { area_id, pending_matches } of categories) for (const area of areas) if (area.id === area_id) area.load += pending_matches;
  for (const { id, area_id, pending_matches } of categories) {
    if (area_id !== null) continue;
    const leastLoad = Math.min(...areas.map(({ load }) => load));
    const area = areas.find(({ load }) => load === leastLoad);
    if (!area) throw new Error("El torneo no tiene áreas donde repartir los combates");
    area.load += pending_matches;
    sql.exec("UPDATE categories SET area_id = ? WHERE id = ?", area.id, id);
  }
}

function numberQueues(sql: SqlStorage, tournamentId: number) {
  sql.exec(
    `UPDATE matches SET area_id = queue.area_id, queue_position = queue.position
    FROM (
      SELECT matches.id, categories.area_id, row_number() OVER (PARTITION BY categories.area_id ORDER BY round_number, category_id, slot) AS position
      FROM categories
      JOIN brackets ON category_id = categories.id
      JOIN matches ON bracket_id = brackets.id
      WHERE categories.tournament_id = ? AND status = 'PENDING'
    ) AS queue
    WHERE matches.id = queue.id`,
    tournamentId,
  );
}

export function fillAreaQueues(sql: SqlStorage, tournamentId: number) {
  assignAreas(sql, tournamentId);
  numberQueues(sql, tournamentId);
}

export function requireQueueThatChanges(tournamentStatus: string | null) {
  if (tournamentStatus !== "IN_PROGRESS") throw new Problem(409, "La cola solo se mueve y se reordena con el torneo en curso");
}

export function moveToEndOfQueue(sql: SqlStorage, areaId: number, matchIds: number[]) {
  const { last } = sql.exec<{ last: number }>("SELECT coalesce(max(queue_position), 0) AS last FROM matches WHERE area_id = ?", areaId).one();
  sql.exec("UPDATE matches SET area_id = ?, queue_position = ? + key + 1 FROM json_each(?) WHERE matches.id = value", areaId, last, JSON.stringify(matchIds));
}

export function renumberQueue(sql: SqlStorage, areaId: number) {
  sql.exec(
    `UPDATE matches SET queue_position = numbered.position
    FROM (SELECT id, row_number() OVER (ORDER BY queue_position, id) AS position FROM matches WHERE area_id = ?) AS numbered
    WHERE matches.id = numbered.id AND queue_position <> numbered.position`,
    areaId,
  );
}
