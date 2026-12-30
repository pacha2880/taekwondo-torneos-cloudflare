import { firstDifference } from "./differences";
import type { Step } from "./games";
import { checkExhibitionDraw } from "./start";

type DrawnMatch = { id: number; athlete_red_id: number | null; athlete_blue_id: number | null; winner_id: number | null; athlete_red_name: string | null; athlete_blue_name: string | null; winner_name: string | null };
export type DrawnBracket = { id: number; matches: DrawnMatch[] };

const someone = <Value>(value: Value | null) => (value === null ? null : "alguien");

const withoutNames = (match: DrawnMatch) => ({
  ...match, athlete_red_id: someone(match.athlete_red_id), athlete_blue_id: someone(match.athlete_blue_id), winner_id: someone(match.winner_id),
  athlete_red_name: someone(match.athlete_red_name), athlete_blue_name: someone(match.athlete_blue_name), winner_name: someone(match.winner_name),
});

const withoutTheDraw = (bracket: DrawnBracket) => ({ ...bracket, matches: bracket.matches.map(withoutNames) });

export const drawsAnExhibition = ({ operation, response }: Step) => operation === "create_exhibition_bracket" && response.status === 201;

export const differenceIgnoringTheDraw = (expected: unknown, received: unknown) => firstDifference(withoutTheDraw(expected as DrawnBracket), withoutTheDraw(received as DrawnBracket));

export function checkExhibition(sql: SqlStorage, step: Step, answer: DrawnBracket) {
  const stored = sql
    .exec<DrawnMatch>(
      `SELECT matches.id, athlete_red_id, athlete_blue_id, winner_id, red.name AS athlete_red_name, blue.name AS athlete_blue_name, winner.name AS winner_name
      FROM matches LEFT JOIN athletes AS red ON red.id = athlete_red_id LEFT JOIN athletes AS blue ON blue.id = athlete_blue_id LEFT JOIN athletes AS winner ON winner.id = winner_id
      WHERE bracket_id = ? ORDER BY matches.id`,
      answer.id,
    )
    .toArray();
  const answered = answer.matches.map(({ id, athlete_red_id, athlete_blue_id, winner_id, athlete_red_name, athlete_blue_name, winner_name }) => ({ id, athlete_red_id, athlete_blue_id, winner_id, athlete_red_name, athlete_blue_name, winner_name }));
  const difference = firstDifference(stored, answered, "la llave guardada y la respuesta");
  if (difference) throw new Error(difference);
  checkExhibitionDraw(sql, answer.id, JSON.parse(step.body!).athlete_ids);
}
