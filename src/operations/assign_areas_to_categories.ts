import { requireRole } from "../access";
import type { Operation } from "../api";
import { moveCategoriesToQueue } from "../area_queues";
import { requireAreaOfTournament } from "../areas";
import { GENDERS } from "../category_structure";
import { DISCIPLINES, showCategoriesWithIds } from "../category_view";
import { Problem } from "../problems";
import { whereAll } from "../sql_filters";
import { storedOption } from "../stored_values";
import { findTournament } from "../tournament";
import { integer, list, oneOf, optionalOrNull, orNull, readBody, validate } from "../validation";

const FIELDS = {
  area_id: orNull(integer(1)),
  category_ids: optionalOrNull(list(integer(1), { maximum: 1000 })),
  age_division_id: optionalOrNull(integer(1)),
  gender: optionalOrNull(oneOf(GENDERS)),
  discipline: optionalOrNull(oneOf(DISCIPLINES)),
};

type Choice = { categoryIds: number[]; ageDivisionId: number | undefined; gender: string | undefined; discipline: string | undefined };

function requireOneWayToChoose({ categoryIds, ageDivisionId, gender, discipline }: Choice) {
  const hasFilter = [ageDivisionId, gender, discipline].some((filter) => filter !== undefined);
  if (categoryIds.length && hasFilter)
    throw new Problem(422, "Las categorías se eligen por lista de ids o por filtros (división de edad, género o modalidad), no por las dos a la vez");
  if (!categoryIds.length && !hasFilter) throw new Problem(422, "Falta indicar qué categorías: una lista de ids o un filtro (división de edad, género o modalidad)");
}

function findChosen(sql: SqlStorage, tournamentId: number, { categoryIds, ageDivisionId, gender, discipline }: Choice) {
  const { where, values } = whereAll([
    { condition: "tournament_id = ?", value: tournamentId },
    { condition: "id IN (SELECT value FROM json_each(?))", value: categoryIds.length ? JSON.stringify(categoryIds) : undefined },
    { condition: "age_division_id = ?", value: ageDivisionId },
    { condition: "gender = ?", value: gender && storedOption(gender) },
    { condition: "discipline = ?", value: discipline && storedOption(discipline) },
  ]);
  const chosen = sql.exec<{ id: number; area_id: number | null }>(`SELECT id, area_id FROM categories ${where}`, ...values).toArray();
  if (categoryIds.length && chosen.length < new Set(categoryIds).size) throw new Problem(422, "Alguna categoría no existe en este torneo");
  if (ageDivisionId !== undefined && !sql.exec("SELECT id FROM age_divisions WHERE id = ? AND tournament_id = ?", ageDivisionId, tournamentId).toArray().length)
    throw new Problem(422, "La división de edad no existe en este torneo");
  return chosen;
}

export const assign_areas_to_categories: Operation = async (call) => {
  const { http, storage } = call;
  const { sql } = storage;
  const sent = await readBody(http);
  await requireRole(call, "ADMIN");
  const { tournament_id, area_id, category_ids, age_division_id, gender, discipline } = validate(http, { tournament_id: integer() }, { sent, fields: FIELDS });
  const choice = { categoryIds: category_ids ?? [], ageDivisionId: age_division_id ?? undefined, gender: gender ?? undefined, discipline: discipline ?? undefined };

  const assigned = storage.transactionSync(() => {
    findTournament(sql, tournament_id);
    if (area_id !== null) requireAreaOfTournament(sql, area_id, tournament_id);
    requireOneWayToChoose(choice);
    const changedIds = findChosen(sql, tournament_id, choice)
      .filter((category) => category.area_id !== area_id)
      .map(({ id }) => id);
    sql.exec("UPDATE categories SET area_id = ? WHERE id IN (SELECT value FROM json_each(?))", area_id, JSON.stringify(changedIds));
    if (area_id !== null) moveCategoriesToQueue(sql, area_id, changedIds);
    return showCategoriesWithIds(sql, changedIds);
  });
  return http.json(assigned);
};
