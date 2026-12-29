export const shownTimeWithoutZone = (stored: string) => stored.replace(" ", "T").replace(".000000", "");

export const shownTime = (stored: string) => `${shownTimeWithoutZone(stored)}Z`;

export const shownOption = (stored: string) => stored.toLowerCase();
