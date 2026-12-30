export const shownTimeWithoutZone = (stored: string) => stored.replace(" ", "T").replace(".000000", "");

export const shownTime = (stored: string) => `${shownTimeWithoutZone(stored)}Z`;

export const shownOption = (stored: string) => stored.toLowerCase();

export const shownRoles = (stored: string[]) => stored.map(shownOption).sort();

export const storedOption = (shown: string) => shown.toUpperCase();

export const storedNow = () => new Date().toISOString().replace("T", " ").replace("Z", "000");
