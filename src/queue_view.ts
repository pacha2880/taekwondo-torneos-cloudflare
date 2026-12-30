import type { findArea } from "./areas";
import { categoryName } from "./category_name";
import { ROUNDS_TO_WIN_IN_SQL } from "./match_progress";
import { showMatchesWithPlace } from "./match_view";
import { shownTime, storedMinutesAfter } from "./stored_values";

type StoredBracket = {
  id: number;
  category_id: number | null;
  name: string | null;
  size: number;
  rounds_to_win: number;
  discipline: string | null;
  grade_group_name: string | null;
  age_label: string;
  gender: string;
  weight_label: string;
};
type Schedule = { matches_start_at: string | null; match_duration_minutes: number };

const IN_THE_LIST = "IN (SELECT value FROM json_each(?))";
const listOf = (ids: (number | null)[]) => JSON.stringify([...new Set(ids)]);

function readBrackets(sql: SqlStorage, bracketIds: number[]) {
  const brackets = sql
    .exec<StoredBracket>(
      `SELECT brackets.id, category_id, brackets.name, size, ${ROUNDS_TO_WIN_IN_SQL} AS rounds_to_win, discipline, grade_groups.name AS grade_group_name, age_label, gender, weight_label
      FROM brackets
      LEFT JOIN categories ON categories.id = category_id
      LEFT JOIN grade_groups ON grade_groups.id = grade_group_id
      WHERE brackets.id ${IN_THE_LIST}`,
      listOf(bracketIds),
    )
    .toArray();
  return new Map(
    brackets.map(({ id, category_id, name, size, rounds_to_win, discipline, ...category }) => [
      id,
      { bracket_id: id, category_id, bracket_name: discipline === null ? name : categoryName({ discipline, ...category }), bracket_rounds: Math.log2(size), rounds_to_win },
    ]),
  );
}

function readClubNames(sql: SqlStorage, clubIds: (number | null)[]) {
  const clubs = sql.exec<{ id: number; name: string }>(`SELECT id, name FROM clubs WHERE id ${IN_THE_LIST}`, listOf(clubIds)).toArray();
  return new Map<number | null, string>(clubs.map(({ id, name }) => [id, name]));
}

function estimateStarts(sql: SqlStorage, tournamentId: number, queue: { isPending: boolean; finished_at: string | null }[]) {
  const { matches_start_at, match_duration_minutes } = sql.exec<Schedule>("SELECT matches_start_at, match_duration_minutes FROM tournaments WHERE id = ?", tournamentId).one();
  if (matches_start_at === null) return queue.map(() => null);
  const lastFinish = queue.flatMap(({ finished_at }) => finished_at ?? []).sort().at(-1);
  let waiting = 0;
  return queue.map(({ isPending }) => (isPending ? shownTime(storedMinutesAfter(lastFinish ?? matches_start_at, match_duration_minutes * waiting++)) : null));
}

export function showQueue(sql: SqlStorage, area: ReturnType<typeof findArea>) {
  const queue = showMatchesWithPlace(sql, "area_id", area.id).sort((one, other) => one.match.queue_position! - other.match.queue_position! || one.match.id - other.match.id);
  const brackets = readBrackets(sql, queue.map(({ place }) => place.bracket_id));
  const clubNames = readClubNames(sql, queue.flatMap(({ place }) => [place.red_club_id, place.blue_club_id]));
  const starts = estimateStarts(sql, area.tournament_id, queue.map(({ match, place }) => ({ isPending: match.status === "pending", finished_at: place.finished_at })));
  return queue.map(({ match, place }, position) => ({
    ...match,
    ...brackets.get(place.bracket_id)!,
    athlete_red_club_name: clubNames.get(place.red_club_id) ?? null,
    athlete_blue_club_name: clubNames.get(place.blue_club_id) ?? null,
    area_name: area.name,
    area_color: area.color,
    estimated_start_at: starts[position],
  }));
}
