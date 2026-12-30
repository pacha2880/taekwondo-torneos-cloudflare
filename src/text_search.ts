const MARKS = /\p{M}/gu;
const FINAL_SIGMA = "ς";

export const withoutCaseOrAccents = (text: string) => text.normalize("NFD").replace(MARKS, "").toLowerCase().toUpperCase().toLowerCase().replaceAll(FINAL_SIGMA, "σ");
