import type { Game } from "./games";

type Values = Record<string, SqlStorageValue>;
type Participant = { athlete: number; club: number; disqualified: boolean };
type Match = Values & { id: number; round_number: number; slot: number; athlete_red_id: number | null; athlete_blue_id: number | null; winner_id: number | null; next_match_id: number | null; status: string; area_id: number | null; queue_position: number | null };

const DISQUALIFIED = ["DISQUALIFIED", "NO_SHOW"];
const PLAYED = ["BYE", "FINISHED", "WALKOVER", "NO_CONTEST"];

function must(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

const sameNumbers = (left: number[], right: number[]) => JSON.stringify([...left].sort((a, b) => a - b)) === JSON.stringify([...right].sort((a, b) => a - b));

function clubSizes(participants: Participant[]) {
  const sizes = new Map<number, number>();
  for (const { club } of participants) sizes.set(club, (sizes.get(club) ?? 0) + 1);
  return [...sizes.values()];
}

function sizesAfterTakingFromTheLargest(sizes: number[], count: number) {
  const left = [...sizes];
  for (let taken = 0; taken < count; taken++) left[left.indexOf(Math.max(...left))]!--;
  return left.filter((size) => size > 0);
}

function seedingOrder(size: number): number[] {
  return size === 1 ? [1] : seedingOrder(size / 2).flatMap((seed) => [seed, size + 1 - seed]);
}

function checkFirstRound(category: string, participants: Participant[], firstRound: Match[]) {
  const size = firstRound.length * 2;
  const by = new Map(participants.map((participant) => [participant.athlete, participant]));
  const sides = firstRound.flatMap(({ athlete_red_id, athlete_blue_id }) => [athlete_red_id, athlete_blue_id]).filter((id) => id !== null);
  must(sameNumbers(sides, [...by.keys()]), `${category}: cada inscrito tiene que estar una sola vez en la primera ronda`);

  const seeds = seedingOrder(size);
  const byes: Participant[] = [];
  const pairs: [Participant, Participant][] = [];
  firstRound.forEach(({ slot, athlete_red_id, athlete_blue_id }) => {
    const isByePosition = Math.max(seeds[2 * slot]!, seeds[2 * slot + 1]!) > participants.length;
    must(isByePosition === (athlete_blue_id === null) && athlete_red_id !== null, `${category}: el pase directo no está en la posición que toca (posición ${slot})`);
    if (athlete_blue_id === null) byes.push(by.get(athlete_red_id!)!);
    else pairs.push([by.get(athlete_red_id!)!, by.get(athlete_blue_id)!]);
  });

  const enabled = participants.filter(({ disqualified }) => !disqualified);
  const enabledByes = byes.filter(({ disqualified }) => !disqualified);
  must(enabledByes.length === Math.min(byes.length, enabled.length), `${category}: los pases directos van primero a los habilitados`);
  const enabledWithRival = enabled.filter((participant) => !enabledByes.includes(participant));
  must(sameNumbers(clubSizes(enabledWithRival), sizesAfterTakingFromTheLargest(clubSizes(enabled), enabledByes.length)), `${category}: los pases directos salen de los clubes con más gente`);

  const disqualifiedWithRival = pairs.flat().filter(({ disqualified }) => disqualified).length;
  const mixed = pairs.filter(([red, blue]) => red.disqualified !== blue.disqualified);
  must(mixed.length === Math.min(enabledWithRival.length, disqualifiedWithRival), `${category}: cada descalificado va contra un habilitado mientras haya`);
  const fair = pairs.filter(([red, blue]) => !red.disqualified && !blue.disqualified);
  must(sameNumbers(clubSizes(fair.flat()), sizesAfterTakingFromTheLargest(clubSizes(enabledWithRival), mixed.length)), `${category}: los rivales de los descalificados salen de los clubes con más gente`);
  const clashes = fair.filter(([red, blue]) => red.club === blue.club).length;
  const unavoidable = Math.max(0, Math.max(0, ...clubSizes(fair.flat())) - fair.length);
  must(clashes === unavoidable, `${category}: hay ${clashes} choques del mismo club y el mínimo posible es ${unavoidable}`);
}

function checkResults(category: string, matches: Match[], disqualified: Set<number>) {
  for (const match of matches) {
    const origins = matches.filter(({ next_match_id }) => next_match_id === match.id);
    const sides = [match.athlete_red_id, match.athlete_blue_id];
    const present = sides.filter((side) => side !== null);
    let status = "PENDING";
    let winner: number | null = null;
    if (match.round_number === 1) {
      const fighters = present.filter((side) => !disqualified.has(side));
      if (present.length === 1 && fighters.length === 1) status = "BYE";
      else if (fighters.length === 1) status = "WALKOVER";
      else if (fighters.length === 0) status = "NO_CONTEST";
      if (fighters.length === 1) winner = fighters[0]!;
    } else {
      for (const origin of origins) must(sides[origin.slot % 2] === origin.winner_id, `${category}: el ganador del combate ${origin.id} no está en su lugar del ${match.id}`);
      if (origins.every((origin) => PLAYED.includes(origin.status)) && present.length < 2) {
        status = present.length ? "WALKOVER" : "NO_CONTEST";
        winner = present[0] ?? null;
      }
    }
    must(match.status === status && match.winner_id === winner, `${category}: el combate ${match.id} tiene que quedar ${status} con ganador ${winner}, y quedó ${match.status} con ${match.winner_id}`);
    for (const column of ["forfeited_athlete_id", "finished_at", "win_method", "result_recorded_by"]) must(match[column] === null, `${category}: el combate ${match.id} nace con ${column} vacío`);
    must(match.phase === "PENDING" && !match.red_inspected && !match.blue_inspected, `${category}: el combate ${match.id} nace sin llamar ni inspeccionar`);
  }
}

function checkShape(category: string, size: number, matches: Match[]) {
  const rounds = Math.log2(size);
  must(matches.length === size - 1, `${category}: una llave de ${size} tiene ${size - 1} combates y hay ${matches.length}`);
  for (const match of matches) {
    must(match.slot >= 0 && match.slot < size / 2 ** match.round_number, `${category}: el combate ${match.id} está fuera de su ronda`);
    const next = matches.find(({ id }) => id === match.next_match_id);
    if (match.round_number === rounds) must(match.next_match_id === null, `${category}: la final no tiene combate siguiente`);
    else must(next?.round_number === match.round_number + 1 && next.slot === Math.floor(match.slot / 2), `${category}: el combate ${match.id} no lleva al que le toca`);
  }
}

function checkQueues(areaBefore: Map<number, number | null>, categories: Values[], matchesByCategory: Map<number, Match[]>, areas: number[]) {
  const waiting = new Map([...matchesByCategory].map(([id, matches]) => [id, matches.filter(({ status }) => status === "PENDING")]).filter(([, matches]) => (matches as Match[]).length) as [number, Match[]][]);
  const load = new Map(areas.map((area) => [area, 0]));
  const areaOf = new Map(areaBefore);
  for (const [id, matches] of waiting) if (areaOf.get(id) !== null) load.set(areaOf.get(id)!, load.get(areaOf.get(id)!)! + matches.length);
  const unassigned = [...waiting].filter(([id]) => areaOf.get(id) === null).sort(([a, left], [b, right]) => right.length - left.length || a - b);
  for (const [id, matches] of unassigned) {
    const [area] = [...load].sort(([a, left], [b, right]) => left - right || a - b)[0]!;
    areaOf.set(id, area);
    load.set(area, load.get(area)! + matches.length);
  }
  for (const category of categories) must(category.area_id === areaOf.get(category.id as number), `categoría ${category.id}: le toca el área ${areaOf.get(category.id as number)} y quedó en ${category.area_id}`);

  const next = new Map(areas.map((area) => [area, 1]));
  const inOrder = [...waiting].flatMap(([id, matches]) => matches.map((match) => ({ id, match }))).sort((a, b) => a.match.round_number - b.match.round_number || a.id - b.id || a.match.slot - b.match.slot);
  for (const { id, match } of inOrder) {
    const area = areaOf.get(id)!;
    must(match.area_id === area && match.queue_position === next.get(area), `combate ${match.id}: le toca el lugar ${next.get(area)} del área ${area} y quedó en el ${match.queue_position} del área ${match.area_id}`);
    next.set(area, next.get(area)! + 1);
  }
  for (const match of [...matchesByCategory.values()].flat().filter(({ status }) => status !== "PENDING")) must(match.area_id === null && match.queue_position === null, `combate ${match.id}: nació terminado, no va a ninguna cola`);
}

export function checkExhibitionDraw(sql: SqlStorage, bracketId: number, athleteIds: number[]) {
  const label = `llave de exhibición ${bracketId}`;
  const people = sql.exec<{ athlete: number; club: number }>("SELECT DISTINCT r.athlete_id AS athlete, r.club_id AS club FROM registrations r JOIN categories c ON c.id = r.category_id WHERE c.tournament_id = (SELECT tournament_id FROM brackets WHERE id = ?) AND r.athlete_id IN (SELECT value FROM json_each(?))", bracketId, JSON.stringify(athleteIds)).toArray();
  const matches = sql.exec<Match>("SELECT * FROM matches WHERE bracket_id = ? ORDER BY round_number, slot", bracketId).toArray();
  checkShape(label, 2 ** Math.ceil(Math.log2(athleteIds.length)), matches);
  checkFirstRound(label, people.map((person) => ({ ...person, disqualified: false })), matches.filter(({ round_number }) => round_number === 1));
  checkResults(label, matches, new Set());
}

export function checkStart(game: Game, areaBefore: Map<number, number | null>, sql: SqlStorage, now: string) {
  const all = (query: string, ...values: SqlStorageValue[]) => sql.exec<Values>(query, ...values).toArray();
  const categories = all("SELECT c.*, d.position AS age_position FROM categories c JOIN age_divisions d ON d.id = c.age_division_id WHERE c.tournament_id = ? ORDER BY c.id", game.tournament_id);
  const matchesByCategory = new Map<number, Match[]>();
  for (const category of categories) {
    const label = `categoría ${category.id}`;
    const participants = all("SELECT r.athlete_id, r.club_id, r.weigh_in_status FROM registrations r WHERE r.category_id = ?", category.id!).map(
      (row): Participant => ({ athlete: row.athlete_id as number, club: row.club_id as number, disqualified: DISQUALIFIED.includes(row.weigh_in_status as string) }),
    );
    const brackets = all("SELECT * FROM brackets WHERE category_id = ?", category.id!);
    const needsBracket = category.discipline === "SPARRING" && category.age_position !== 0 && participants.length >= 2;
    must(brackets.length === (needsBracket ? 1 : 0), `${label}: ${needsBracket ? "tiene que tener una llave" : "no lleva llave"}`);
    if (!needsBracket) continue;
    const [bracket] = brackets;
    const size = 2 ** Math.ceil(Math.log2(participants.length));
    must(bracket!.size === size && bracket!.tournament_id === game.tournament_id && bracket!.name === null, `${label}: la llave tiene que ser de ${size}, del torneo y sin nombre`);
    must(String(bracket!.generated_at).slice(0, 19) === now.slice(0, 19).replace("T", " "), `${label}: la llave guarda la hora en que se sorteó`);
    const matches = all("SELECT * FROM matches WHERE bracket_id = ? ORDER BY round_number, slot", bracket!.id!) as Match[];
    checkShape(label, size, matches);
    checkFirstRound(label, participants, matches.filter(({ round_number }) => round_number === 1));
    checkResults(label, matches, new Set(participants.filter(({ disqualified }) => disqualified).map(({ athlete }) => athlete)));
    matchesByCategory.set(category.id as number, matches);
  }
  checkQueues(areaBefore, categories, matchesByCategory, all("SELECT id FROM areas WHERE tournament_id = ?", game.tournament_id).map(({ id }) => id as number));
}
