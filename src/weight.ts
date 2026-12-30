import { decimalNumber } from "./validation";

const IN_KILOGRAMS = { decimals: 1, refusal: "El peso tiene que ser un número finito con un decimal como máximo" };

export const weight = decimalNumber(IN_KILOGRAMS);

export const weightOnTheScale = decimalNumber({ ...IN_KILOGRAMS, above: 0 });
