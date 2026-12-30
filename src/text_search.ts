const MARKS = /\p{M}/gu;
const FINAL_SIGMA = "ς";

export const withoutUppercase = (text: string) => text.toLowerCase().replaceAll(FINAL_SIGMA, "σ");

export const withoutCaseOrAccents = (text: string) => withoutUppercase(text.normalize("NFD").replace(MARKS, "").toLowerCase().toUpperCase());
