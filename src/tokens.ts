import { Problem } from "./problems";

const ACCEPTED_CLOCK_DIFFERENCE_SECONDS = 30;

export const invalidToken = () => new Problem(401, "Token inválido");

const secondsNow = () => Date.now() / 1000;

export function requirePast(time: number) {
  if (time > secondsNow() + ACCEPTED_CLOCK_DIFFERENCE_SECONDS) throw invalidToken();
}

export function requireNotExpired(expiry: number) {
  if (expiry <= secondsNow() - ACCEPTED_CLOCK_DIFFERENCE_SECONDS) throw new Problem(401, "El token venció; inicia sesión de nuevo");
}
