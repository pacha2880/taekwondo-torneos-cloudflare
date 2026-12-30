export const shownTimeWithoutZone = (stored: string) => stored.replace(" ", "T").replace(".000000", "");

export const shownTime = (stored: string) => `${shownTimeWithoutZone(stored)}Z`;

export const shownOption = (stored: string) => stored.toLowerCase();

export const shownRoles = (stored: string[]) => stored.map(shownOption).sort();

export const storedOption = (shown: string) => shown.toUpperCase();

export const storedTime = (milliseconds: number, microseconds: number) => new Date(milliseconds).toISOString().replace("T", " ").replace("Z", String(microseconds).padStart(3, "0"));

export const storedNow = () => storedTime(Date.now(), 0);
