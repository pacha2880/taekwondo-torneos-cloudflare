import { type Area, showAreasOfTournament } from "./areas";
import { showMatchesWithPlace } from "./match_view";
import { addNames, scheduleQueue } from "./queue_view";
import { shownOption } from "./stored_values";
import { currentStatus, findTournament, type StoredTournament } from "./tournament";

type NamedMatches = ReturnType<typeof addNames>;
type AreaWithQueue = Area & { queue: ReturnType<typeof scheduleQueue> };
export type LiveBoard = { tournament: StoredTournament; matches: NamedMatches; areas: AreaWithQueue[] };

const findBracketIds = (sql: SqlStorage, tournamentId: number) =>
  sql
    .exec<{ id: number }>(
      `SELECT id FROM brackets WHERE category_id IN (SELECT id FROM categories WHERE tournament_id = ?1)
      UNION ALL
      SELECT id FROM brackets WHERE category_id IS NULL AND tournament_id = ?1`,
      tournamentId,
    )
    .toArray()
    .map(({ id }) => id);

function readBoard(sql: SqlStorage, tournamentId: number): LiveBoard {
  const tournament = findTournament(sql, tournamentId);
  const matches: NamedMatches = addNames(sql, showMatchesWithPlace(sql, "bracket_id", findBracketIds(sql, tournamentId)));
  const matchesByArea = Map.groupBy(matches, ({ match }) => match.area_id);
  const areas = showAreasOfTournament(sql, tournamentId).map((area) => ({ ...area, queue: scheduleQueue(matchesByArea.get(area.id) ?? [], area, tournament) }));
  return { tournament, matches, areas };
}

export class LiveBoards {
  readonly #sql: SqlStorage;
  readonly #boards = new Map<number, LiveBoard>();
  #changesWhenRead = 0;

  constructor(sql: SqlStorage) {
    this.#sql = sql;
  }

  #forgetIfAnythingChanged() {
    const { changes } = this.#sql.exec<{ changes: number }>("SELECT total_changes() AS changes").one();
    if (changes !== this.#changesWhenRead) this.#boards.clear();
    this.#changesWhenRead = changes;
  }

  find(tournamentId: number) {
    this.#forgetIfAnythingChanged();
    const board = this.#boards.get(tournamentId) ?? readBoard(this.#sql, tournamentId);
    this.#boards.set(tournamentId, board);
    return board;
  }
}

function showArea({ id, name, color, queue }: AreaWithQueue) {
  const pending = queue.filter(({ status }) => status === "pending");
  const current_match = pending.find(({ in_combat }) => in_combat) ?? null;
  return { id, name, color, current_match, next_matches: pending.filter((match) => match !== current_match) };
}

export const showBoard = ({ tournament, areas }: LiveBoard) => ({
  tournament_id: tournament.id,
  tournament_name: tournament.name,
  status: shownOption(currentStatus(tournament)),
  areas: areas.map(showArea),
});
