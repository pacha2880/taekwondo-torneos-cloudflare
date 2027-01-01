import { withSingleSpaces } from "./outer_spaces";
import { optional, text } from "./validation";

const MARKS = /\p{M}/gu;
const FINAL_SIGMA = "ς";
const BETWEEN_DOTLESS_I = /[^ı]+/gu;

export const withoutUppercase = (text: string) => text.toLowerCase().replaceAll(FINAL_SIGMA, "σ");

const withSameLettersInAnyCase = (text: string) => text.toLowerCase().replace(BETWEEN_DOTLESS_I, (letters) => letters.toUpperCase());

export const withoutCaseOrAccents = (text: string) => withoutUppercase(withSameLettersInAnyCase(text.normalize("NFD").replace(MARKS, "")));

export const comparableName = (name: string) => withSingleSpaces(withoutCaseOrAccents(name));

export const SEARCH_FILTERS = { q: optional(text({ minimum: 0, maximum: Infinity, trimmed: true }), "") };

export function textFinder(searched: string) {
  const comparable = withoutCaseOrAccents(searched);
  return (texts: (string | null)[]) => texts.some((text) => text !== null && withoutCaseOrAccents(text).includes(comparable));
}
