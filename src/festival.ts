export const IS_FESTIVAL_IN_SQL = "age_divisions.position = 0";

export const isFestival = (sql: SqlStorage, categoryId: number) =>
  sql
    .exec<{ is_festival: number }>(`SELECT ${IS_FESTIVAL_IN_SQL} AS is_festival FROM categories JOIN age_divisions ON age_divisions.id = age_division_id WHERE categories.id = ?`, categoryId)
    .one().is_festival === 1;
