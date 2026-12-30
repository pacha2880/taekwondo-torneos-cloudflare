const MARKS = /\p{M}/gu;
const FINAL_SIGMA = "ς";
const BETWEEN_DOTLESS_I = /[^ı]+/gu;

export const withoutUppercase = (text: string) => text.toLowerCase().replaceAll(FINAL_SIGMA, "σ");

const withSameLettersInAnyCase = (text: string) => text.toLowerCase().replace(BETWEEN_DOTLESS_I, (letters) => letters.toUpperCase());

export const withoutCaseOrAccents = (text: string) => withoutUppercase(withSameLettersInAnyCase(text.normalize("NFD").replace(MARKS, "")));
