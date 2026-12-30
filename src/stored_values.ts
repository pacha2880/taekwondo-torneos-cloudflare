export const shownTimeWithoutZone = (stored: string) => stored.replace(" ", "T").replace(".000000", "");

export const shownTime = (stored: string) => `${shownTimeWithoutZone(stored)}Z`;

export const shownOption = (stored: string) => stored.toLowerCase();

export const shownRoles = (stored: string[]) => stored.map(shownOption).sort();

export const storedOption = (shown: string) => shown.toUpperCase();

export const storedTime = (milliseconds: number, microseconds: number) => new Date(milliseconds).toISOString().replace("T", " ").replace("Z", String(microseconds).padStart(3, "0"));

export const storedNow = () => storedTime(Date.now(), 0);

export const storedMinutesAfter = (stored: string, minutes: number) => storedTime(Date.parse(`${stored.slice(0, -3).replace(" ", "T")}Z`) + minutes * 60_000, Number(stored.slice(-3)));

export const havePassedMinutesSince = (stored: string, minutes: number) => storedNow() > storedMinutesAfter(stored, minutes);
