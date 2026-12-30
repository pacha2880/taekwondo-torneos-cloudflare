import type { Operation } from "../api";
import { findClub } from "../clubs";
import { integer, validate } from "../validation";

export const get_club: Operation = ({ http, storage }) => {
  const { club_id } = validate(http, { club_id: integer() });
  return http.json(findClub(storage.sql, club_id));
};
