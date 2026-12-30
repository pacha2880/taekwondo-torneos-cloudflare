const FROM_FIRST_TO_LAST_LETTER = /\P{White_Space}(?:.*\P{White_Space})?/su;

export const withoutOuterSpaces = (text: string) => FROM_FIRST_TO_LAST_LETTER.exec(text)?.[0] ?? "";

export const withSingleSpaces = (text: string) => withoutOuterSpaces(text).split(/\p{White_Space}+/u).join(" ");
