import { type Area, showAreasOfTournament } from "./areas";
import { showMatchesWithPlace } from "./match_view";
import { addNames, readNames, scheduleQueue } from "./queue_view";
import { shownOption } from "./stored_values";
import { currentStatus, findTournament, type StoredTournament } from "./tournament";

type NamedMatches = ReturnType<typeof addNames>;
type AreaWithQueue = Area & { queue: ReturnType<typeof scheduleQueue> };
export type LiveBoard = { tournament: StoredTournament; matches: NamedMatches; names: ReturnType<typeof readNames>; areas: AreaWithQueue[] };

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

function arrangeBoard({ tournament, areas, matches, names }: Omit<LiveBoard, "areas"> & { areas: Area[] }): LiveBoard {
  const matchesByArea = Map.groupBy(matches, ({ match }) => match.area_id);
  return { tournament, matches, names, areas: areas.map((area) => ({ ...area, queue: scheduleQueue(matchesByArea.get(area.id) ?? [], area, tournament) })) };
}

function readBoard(sql: SqlStorage, tournamentId: number) {
  const tournament = findTournament(sql, tournamentId);
  const matches = showMatchesWithPlace(sql, "bracket_id", findBracketIds(sql, tournamentId));
  const names = readNames(sql, matches);
  return arrangeBoard({ tournament, areas: showAreasOfTournament(sql, tournamentId), matches: addNames(matches, names), names });
}

function rereadBrackets(sql: SqlStorage, board: LiveBoard, bracketIds: Set<number>) {
  const untouched = board.matches.filter(({ place }) => !bracketIds.has(place.bracket_id));
  return arrangeBoard({ ...board, matches: [...untouched, ...addNames(showMatchesWithPlace(sql, "bracket_id", [...bracketIds]), board.names)] });
}

export class LiveBoards {
  readonly #storage: DurableObjectStorage;
  readonly #boards = new Map<number, LiveBoard>();
  readonly #changedMatchIds = new Set<number>();
  #changesWhenRead = 0;

  constructor(storage: DurableObjectStorage) {
    this.#storage = storage;
  }

  countChanges = () => this.#storage.sql.exec<{ changes: number }>("SELECT total_changes() AS changes").one().changes;

  #saveKeepingBoards<Result>(save: () => Result, changedMatchIds: number[]) {
    const isUpToDate = this.countChanges() === this.#changesWhenRead;
    const result = this.#storage.transactionSync(save);
    if (isUpToDate) {
      for (const id of changedMatchIds) this.#changedMatchIds.add(id);
      this.#changesWhenRead = this.countChanges();
    }
    return result;
  }

  saveMatch = <Result>(matchId: number, save: () => Result) => this.#saveKeepingBoards(save, [matchId]);

  saveWhatIsNotShown = <Result>(save: () => Result) => this.#saveKeepingBoards(save, []);

  forget = () => this.#boards.clear();

  #forgetIfAnythingElseChanged() {
    const changes = this.countChanges();
    if (changes === this.#changesWhenRead) return;
    this.forget();
    this.#changedMatchIds.clear();
    this.#changesWhenRead = changes;
  }

  #rereadChangedBrackets() {
    if (!this.#changedMatchIds.size) return;
    for (const [tournamentId, board] of this.#boards) {
      const bracketIds = new Set(board.matches.filter(({ match }) => this.#changedMatchIds.has(match.id)).map(({ place }) => place.bracket_id));
      if (bracketIds.size) this.#boards.set(tournamentId, rereadBrackets(this.#storage.sql, board, bracketIds));
    }
    this.#changedMatchIds.clear();
  }

  find(tournamentId: number) {
    this.#forgetIfAnythingElseChanged();
    this.#rereadChangedBrackets();
    const board = this.#boards.get(tournamentId) ?? readBoard(this.#storage.sql, tournamentId);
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

type NamedMatch = NamedMatches[number];

const byRound = (one: { round_number: number; id: number }, other: { round_number: number; id: number }) => one.round_number - other.round_number || one.id - other.id;

const outOfTheQueues = (match: NamedMatch["match"]) => ({ ...match, area_name: null, area_color: null, estimated_start_at: null });

export function showMatchesOf({ matches, areas }: LiveBoard, isTheirs: (match: NamedMatch) => boolean) {
  const theirs = matches.filter((match) => match.match.status !== "bye" && isTheirs(match)).map(({ match }) => match);
  const ids = new Set(theirs.map(({ id }) => id));
  const inAreas = areas.flatMap(({ queue }) => queue.filter(({ id }) => ids.has(id)).sort((one, other) => one.queue_position! - other.queue_position! || byRound(one, other)));
  const withoutArea = theirs.filter(({ area_id }) => area_id === null).sort(byRound);
  return [...inAreas, ...withoutArea.map(outOfTheQueues)];
}

export function showMatchesOfCategory({ matches, areas }: LiveBoard, categoryId: number) {
  const queued = new Map(areas.flatMap(({ queue }) => queue.map((match) => [match.id, match])));
  return matches
    .filter(({ match }) => match.category_id === categoryId)
    .map(({ match }) => queued.get(match.id) ?? outOfTheQueues(match))
    .sort((one, other) => one.round_number - other.round_number || one.slot - other.slot);
}
