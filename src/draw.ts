export type Entrant = { athlete_id: number; club_id: number; is_disqualified: number };
export type FirstRoundMatch = { athlete_red_id: number; athlete_blue_id: number | null; status: string; winner_id: number | null };

const randomBelow = (limit: number) => Math.floor(Math.random() * limit);

function takeAtRandom<Item>(waiting: Item[], candidates = waiting): Item {
  const chosen = candidates[randomBelow(candidates.length)]!;
  waiting.splice(waiting.indexOf(chosen), 1);
  return chosen;
}

function takeFromLargestClub(waiting: Entrant[]) {
  const clubs = [...Map.groupBy(waiting, ({ club_id }) => club_id).values()];
  const largestSize = Math.max(...clubs.map((members) => members.length));
  return takeAtRandom(waiting, clubs.filter((members) => members.length === largestSize).flat());
}

function takeRivalFromAnotherClub(waiting: Entrant[], { club_id }: Entrant) {
  const fromOtherClubs = waiting.filter((entrant) => entrant.club_id !== club_id);
  return takeAtRandom(waiting, fromOtherClubs.length > 0 ? fromOtherClubs : waiting);
}

function seedingOrder(size: number): number[] {
  return size === 1 ? [1] : seedingOrder(size / 2).flatMap((seed) => [seed, size + 1 - seed]);
}

function smallestBracketSize(entrantCount: number) {
  let size = 2;
  while (size < entrantCount) size *= 2;
  return size;
}

function chooseOpponents(entrants: Entrant[], byeCount: number) {
  const enabled = entrants.filter(({ is_disqualified }) => is_disqualified === 0);
  const disqualified = entrants.filter(({ is_disqualified }) => is_disqualified === 1);
  const byes: Entrant[] = [];
  const pairs: [Entrant, Entrant][] = [];

  while (byes.length < byeCount) byes.push(enabled.length > 0 ? takeFromLargestClub(enabled) : takeAtRandom(disqualified));
  while (disqualified.length > 0 && enabled.length > 0) pairs.push([takeAtRandom(disqualified), takeFromLargestClub(enabled)]);
  while (enabled.length > 0) {
    const entrant = takeFromLargestClub(enabled);
    pairs.push([entrant, takeRivalFromAnotherClub(enabled, entrant)]);
  }
  while (disqualified.length > 0) pairs.push([takeAtRandom(disqualified), takeAtRandom(disqualified)]);
  return { byes, pairs };
}

function byeMatch({ athlete_id, is_disqualified }: Entrant): FirstRoundMatch {
  const sides = { athlete_red_id: athlete_id, athlete_blue_id: null };
  return is_disqualified === 1 ? { ...sides, status: "NO_CONTEST", winner_id: null } : { ...sides, status: "BYE", winner_id: athlete_id };
}

function pairMatch(pair: Entrant[]): FirstRoundMatch {
  const red = takeAtRandom(pair);
  const blue = takeAtRandom(pair);
  const sides = { athlete_red_id: red.athlete_id, athlete_blue_id: blue.athlete_id };
  if (red.is_disqualified === 1 && blue.is_disqualified === 1) return { ...sides, status: "NO_CONTEST", winner_id: null };
  if (red.is_disqualified === 1) return { ...sides, status: "WALKOVER", winner_id: blue.athlete_id };
  if (blue.is_disqualified === 1) return { ...sides, status: "WALKOVER", winner_id: red.athlete_id };
  return { ...sides, status: "PENDING", winner_id: null };
}

export function drawFirstRound(entrants: Entrant[]): FirstRoundMatch[] {
  const size = smallestBracketSize(entrants.length);
  const { byes, pairs } = chooseOpponents(entrants, size - entrants.length);
  const seeds = seedingOrder(size);
  return Array.from({ length: size / 2 }, (_, slot) => {
    const isBye = Math.max(seeds[2 * slot]!, seeds[2 * slot + 1]!) > entrants.length;
    return isBye ? byeMatch(takeAtRandom(byes)) : pairMatch(takeAtRandom(pairs));
  });
}
