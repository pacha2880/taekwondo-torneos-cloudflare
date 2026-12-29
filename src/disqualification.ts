export const isDisqualifiedInSql = (weighInStatusColumn: string) => `${weighInStatusColumn} IN ('DISQUALIFIED', 'NO_SHOW')`;
