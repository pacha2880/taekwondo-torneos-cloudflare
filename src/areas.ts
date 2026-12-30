type Area = { id: number; tournament_id: number; name: string; color: string };

const AREAS = "SELECT id, tournament_id, name, color FROM areas";

export const showAreasOfTournament = (sql: SqlStorage, tournamentId: number) => sql.exec<Area>(`${AREAS} WHERE tournament_id = ? ORDER BY id`, tournamentId).toArray();
