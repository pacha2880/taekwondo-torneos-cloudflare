export const shownTimeWithoutZone = (stored: string) => stored.replace(" ", "T").replace(".000000", "");

export const shownTime = (stored: string) => `${shownTimeWithoutZone(stored)}Z`;

export const shownOption = (stored: string) => stored.toLowerCase();

export const shownRoles = (stored: string[]) => stored.map(shownOption).sort();

export const storedOption = (shown: string) => shown.toUpperCase();

export const storedTime = (milliseconds: number, microseconds: number) => new Date(milliseconds).toISOString().replace("T", " ").replace("Z", String(microseconds).padStart(3, "0"));

export const storedNow = () => storedTime(Date.now(), 0);

const readStoredTime = (stored: string) => ({ milliseconds: Date.parse(`${stored.slice(0, -3).replace(" ", "T")}Z`), microseconds: Number(stored.slice(-3)) });

export function storedMinutesAfter(stored: string, minutes: number) {
  const { milliseconds, microseconds } = readStoredTime(stored);
  return storedTime(milliseconds + minutes * 60_000, microseconds);
}

export function firstMillisecondFrom(stored: string) {
  const { milliseconds, microseconds } = readStoredTime(stored);
  return microseconds > 0 ? milliseconds + 1 : milliseconds;
}

export const havePassedMinutesSince = (stored: string, minutes: number) => storedNow() > storedMinutesAfter(stored, minutes);
