import { expect, test } from "vitest";
import { drawFirstRound, type Entrant } from "../src/draw";

const entrants = (...clubs: number[]): Entrant[] => clubs.map((club_id, index) => ({ athlete_id: index + 1, club_id, is_disqualified: 0 }));
const drawManyTimes = (enrolled: Entrant[]) => Array.from({ length: 200 }, () => drawFirstRound(enrolled));

test("cada atleta sale de rojo y de azul", () => {
  const reds = drawManyTimes(entrants(1, 2)).map(([match]) => match!.athlete_red_id);
  expect(new Set(reds)).toEqual(new Set([1, 2]));
});

test("un descalificado sale de rojo y de azul", () => {
  const [enabled, other] = entrants(1, 2);
  const reds = drawManyTimes([enabled!, { ...other!, is_disqualified: 1 }]).map(([match]) => match!.athlete_red_id);
  expect(new Set(reds)).toEqual(new Set([1, 2]));
});

test("si empatan clubes, el pase directo le puede tocar a cualquiera", () => {
  const withBye = drawManyTimes(entrants(1, 2, 3)).map(([match]) => match!.athlete_red_id);
  expect(new Set(withBye)).toEqual(new Set([1, 2, 3]));
});

test("cada atleta puede caer en cualquier lugar de la llave", () => {
  const slotsOfFirst = drawManyTimes(entrants(1, 2, 3, 4)).map((matches) => matches.findIndex(({ athlete_red_id, athlete_blue_id }) => athlete_red_id === 1 || athlete_blue_id === 1));
  expect(new Set(slotsOfFirst)).toEqual(new Set([0, 1]));
});
