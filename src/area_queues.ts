import { Problem } from "./problems";

export const HAS_ROUNDS_IN_SQL = "EXISTS (SELECT 1 FROM round_scores WHERE match_id = matches.id)";
const IS_WAITING_IN_SQL = `matches.status = 'PENDING' AND NOT ${HAS_ROUNDS_IN_SQL}`;
export const IS_IN_COMBAT_IN_SQL = `matches.status = 'PENDING' AND ${HAS_ROUNDS_IN_SQL}`;

type WaitingCategory = { id: number; area_id: number | null; pending_matches: number };

type AreaWithLoad = { id: number; load: number };

function findLeastLoadedArea(areas: AreaWithLoad[]) {
  const leastLoad = Math.min(...areas.map(({ load }) => load));
  const area = areas.find(({ load }) => load === leastLoad);
  if (!area) throw new Error("El torneo no tiene áreas donde repartir los combates");
  return area;
}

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
    const area = findLeastLoadedArea(areas);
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

export function moveCategoriesToQueue(sql: SqlStorage, areaId: number, categoryIds: number[]) {
  const moved = sql
    .exec<{ id: number; area_id: number }>(
      `SELECT matches.id, area_id
      FROM brackets JOIN matches ON bracket_id = brackets.id
      WHERE category_id IN (SELECT value FROM json_each(?)) AND area_id <> ? AND ${IS_WAITING_IN_SQL}
      ORDER BY area_id, queue_position, matches.id`,
      JSON.stringify(categoryIds),
      areaId,
    )
    .toArray();
  moveToEndOfQueue(sql, areaId, moved.map(({ id }) => id));
  for (const leftId of new Set(moved.map(({ area_id }) => area_id))) renumberQueue(sql, leftId);
}

export function reorderQueue(sql: SqlStorage, areaId: number, matchIds: number[]) {
  const pending = sql
    .exec<{ id: number; queue_position: number }>(
      `SELECT id, queue_position FROM matches WHERE area_id = ? AND ${IS_WAITING_IN_SQL}`,
      areaId,
    )
    .toArray();
  const positionById = new Map(pending.map(({ id, queue_position }) => [id, queue_position]));
  if (matchIds.length !== pending.length || !matchIds.every((id) => positionById.has(id)))
    throw new Problem(422, "`match_ids` tiene que ser exactamente los combates pendientes del área, sin rounds");
  const positions = [...positionById.values()].sort((one, other) => one - other);
  const changed = matchIds.map((id, place) => ({ id, position: positions[place]! })).filter(({ id, position }) => positionById.get(id) !== position);
  sql.exec("UPDATE matches SET queue_position = value ->> 'position' FROM json_each(?) WHERE matches.id = value ->> 'id'", JSON.stringify(changed));
}

const findAreasWithLoad = (sql: SqlStorage, tournamentId: number) =>
  sql
    .exec<AreaWithLoad>(
      `SELECT id, (SELECT count(*) FROM matches WHERE area_id = areas.id AND ${IS_WAITING_IN_SQL}) AS load
      FROM areas WHERE tournament_id = ? ORDER BY id`,
      tournamentId,
    )
    .toArray();

const chooseArea = (sql: SqlStorage, tournamentId: number, areaId: number | null) => areaId ?? findLeastLoadedArea(findAreasWithLoad(sql, tournamentId)).id;

export function addBracketToQueue(sql: SqlStorage, bracketId: number, tournamentId: number, areaId: number | null) {
  const pending = sql.exec<{ id: number }>("SELECT id FROM matches WHERE bracket_id = ? AND status = 'PENDING' ORDER BY round_number, slot", bracketId).toArray();
  moveToEndOfQueue(sql, chooseArea(sql, tournamentId, areaId), pending.map(({ id }) => id));
}

function putJustBefore(sql: SqlStorage, matchId: number, nextMatchId: number) {
  const { area_id, queue_position } = sql.exec<{ area_id: number; queue_position: number }>("SELECT area_id, queue_position FROM matches WHERE id = ?", nextMatchId).one();
  sql.exec("UPDATE matches SET queue_position = queue_position + 1 WHERE area_id = ? AND queue_position >= ?", area_id, queue_position);
  sql.exec("UPDATE matches SET area_id = ?, queue_position = ? WHERE id = ?", area_id, queue_position, matchId);
}

export function returnToQueue(sql: SqlStorage, match: { id: number; bracket_id: number; tournament_id: number | null }, nextMatch: { id: number; area_id: number | null } | null) {
  if (nextMatch && nextMatch.area_id !== null) return putJustBefore(sql, match.id, nextMatch.id);
  const category = sql.exec<{ area_id: number | null }>("SELECT area_id FROM brackets LEFT JOIN categories ON categories.id = category_id WHERE brackets.id = ?", match.bracket_id).one();
  moveToEndOfQueue(sql, chooseArea(sql, match.tournament_id!, category.area_id), [match.id]);
}

export function emptyQueue(sql: SqlStorage, areaId: number, tournamentId: number) {
  const areas = findAreasWithLoad(sql, tournamentId).filter(({ id }) => id !== areaId);
  const waiting = sql
    .exec<{ id: number; bracket_id: number; category_id: number | null }>(
      `SELECT matches.id, bracket_id, category_id
      FROM matches JOIN brackets ON brackets.id = bracket_id
      WHERE area_id = ? AND ${IS_WAITING_IN_SQL}
      ORDER BY queue_position, matches.id`,
      areaId,
    )
    .toArray();
  for (const matches of Map.groupBy(waiting, ({ bracket_id }) => bracket_id).values()) {
    const area = findLeastLoadedArea(areas);
    area.load += matches.length;
    moveToEndOfQueue(sql, area.id, matches.map(({ id }) => id));
    sql.exec("UPDATE categories SET area_id = ? WHERE id = ? AND area_id IS NULL", area.id, matches[0]!.category_id);
  }
  sql.exec("UPDATE matches SET area_id = NULL, queue_position = NULL WHERE area_id = ?", areaId);
}
