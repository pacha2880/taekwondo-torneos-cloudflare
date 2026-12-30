import { decimalNumber } from "./validation";

export const weight = decimalNumber({ decimals: 1, refusal: "El peso tiene que ser un número finito con un decimal como máximo" });
