import { call } from "./scene.ts";

type Who = string | null;
type Id = number | string;

export const listTournaments = (who: Who = null) => call("list_tournaments", "GET", "/tournaments", who);
export const seeTournament = (id: Id = 1, who: Who = null) => call("get_tournament", "GET", `/tournaments/${id}`, who);
export const createTournament = (body: unknown, who: Who = "admin") => call("create_tournament", "POST", "/tournaments", who, body);
export const editTournament = (body: unknown, who: Who = "admin", id: Id = 1) => call("update_tournament", "PATCH", `/tournaments/${id}`, who, body);
export const openRegistration = (id: Id = 1, who: Who = "admin") => call("open_registration", "POST", `/tournaments/${id}/open-registration`, who);
export const closeRegistration = (id: Id = 1, who: Who = "admin") => call("close_registration", "POST", `/tournaments/${id}/close-registration`, who);
export const seeStructure = (id: Id = 1, who: Who = null) => call("get_category_structure", "GET", `/tournaments/${id}/category-structure`, who);
export const replaceStructure = (body: unknown, { id = 1, query = "", who = "admin" }: { id?: Id; query?: string; who?: Who } = {}) =>
  call("update_category_structure", "PUT", `/tournaments/${id}/category-structure${query}`, who, body);
export const listCategories = (query = "", who: Who = null) => call("list_categories", "GET", `/categories${query}`, who);
export const seeCategory = (id: Id = 1, who: Who = null) => call("get_category", "GET", `/categories/${id}`, who);
export const seeRegistrants = (id: Id = 1, who: Who = null) => call("list_category_registrants", "GET", `/categories/${id}/registrants`, who);
export const seeEligible = (id: Id = 1, who: Who = "admin") => call("list_eligible_athletes", "GET", `/categories/${id}/eligible-athletes`, who);
export const listClubs = (who: Who = null) => call("list_clubs", "GET", "/clubs", who);
export const seeClub = (id: Id = 1, who: Who = null) => call("get_club", "GET", `/clubs/${id}`, who);
export const createClub = (body: unknown, who: Who = "admin") => call("create_club", "POST", "/clubs", who, body);
export const editClub = (body: unknown, who: Who = "admin", id: Id = 1) => call("update_club", "PATCH", `/clubs/${id}`, who, body);
export const createAthlete = (body: unknown, who: Who = "admin") => call("create_athlete", "POST", "/athletes", who, body);
export const listAthletes = (query = "", who: Who = "admin") => call("list_athletes", "GET", `/athletes${query}`, who);
export const seeAthlete = (id: Id = 1, who: Who = "admin") => call("get_athlete", "GET", `/athletes/${id}`, who);
export const seeWhereFits = (query = "?tournament_id=1", who: Who = "admin", id: Id = 1) => call("list_eligible_categories", "GET", `/athletes/${id}/eligible-categories${query}`, who);
export const editAthlete = (body: unknown, { id = 1, query = "", who = "admin" }: { id?: Id; query?: string; who?: Who } = {}) => call("update_athlete", "PATCH", `/athletes/${id}${query}`, who, body);
