import { type Case, athlete, detail, forfeit, fourFighters, loadRound, podiums, points, ranking, registration, scene, seeBracket, start, twoFighters, withTournament } from "./scene.ts";

const MISSING = detail("No autenticado: falta el token de acceso");
const INVALID = detail("Token inválido");
const FORBIDDEN = detail("No tienes permiso para esta acción");
const CHALLENGE = { "WWW-Authenticate": "Bearer" };
const PRIVATE = ["7654321", "2013-03-07", "41.37", "163", "42.19", "40.83"];
const withPrivateData = fourFighters(points(1), points(3), points(3), {
  athletes: [1, 2, 3, 4].map((id) => ({ ...athlete(id, 1), ci: `7654321-${id}`, birth_date: "2013-03-07", weight_kg: 41.37, height_cm: 163 })),
  registrations: [1, 2, 3, 4].map((id) => registration(id, { first_weight_kg: 42.19, second_weight_kg: 40.83 })),
});
const tableNamedAdmin = twoFighters({}, { team_users: [{ id: 1, username: "admin", password_hash: "no-se-usa", is_active: 1 }], team_user_roles: [{ user_id: 1, role: "CONTROL_TABLE" }] });
const draft = withTournament({ status: "DRAFT" }, scene());

export const access: Case[] = [
  { id: "access-01", scene: twoFighters(), request: loadRound(1, 1, 5, 3, null), status: 401, body: MISSING },
  { id: "access-02", scene: twoFighters(), request: { ...loadRound(1, 1, 5, 3, null), authorization: "Basic abc" }, status: 401, body: MISSING },
  { id: "access-03", scene: twoFighters(), request: loadRound(1, 1, 5, 3, "expired"), status: 401, body: detail("El token venció; inicia sesión de nuevo") },
  { id: "access-04", scene: twoFighters(), request: loadRound(1, 1, 5, 3, "foreign_signature"), status: 401, body: INVALID },
  { id: "access-05", scene: twoFighters(), request: loadRound(1, 1, 5, 3, "garbage"), status: 401, body: INVALID },
  { id: "access-06", scene: twoFighters(), request: loadRound(1, 1, 5, 3, "without_expiry"), status: 401, body: INVALID },
  { id: "access-07", scene: twoFighters(), request: loadRound(1, 1, 5, 3, "unknown_user"), status: 401, body: INVALID },
  { id: "access-08", scene: twoFighters(), request: loadRound(1, 1, 5, 3, "inactive_table"), status: 401, body: INVALID },
  { id: "access-09", scene: twoFighters(), request: forfeit(1, 1, {}, "inspector"), status: 403, body: FORBIDDEN },
  { id: "access-10", scene: twoFighters(), request: loadRound(1, 1, 5, 3, "inspector_claiming_admin"), status: 403, body: FORBIDDEN },
  { id: "access-11", scene: twoFighters(), request: loadRound(1, 1, 5, 3, "expired_20_seconds_ago"), status: 201 },
  { id: "access-12", scene: twoFighters(), request: loadRound(1, 1, 5, 3, "chief"), status: 201, after: { round_scores: { 1: { recorded_by: "chief" } } } },
  { id: "access-13", scene: scene({}, "REGISTRATION_OPEN"), request: start("table"), status: 403, body: FORBIDDEN },
  { id: "access-14", scene: fourFighters(), request: seeBracket(1, "expired"), status: 401, body: detail("El token venció; inicia sesión de nuevo") },
  { id: "access-15", scene: fourFighters(), request: podiums("garbage"), status: 200 },
  { id: "access-16", scene: draft, request: seeBracket(1, null), status: 404, body: detail("Categoría no encontrada") },
  { id: "access-17", scene: draft, request: seeBracket(1, "table"), status: 404, body: detail("Categoría no encontrada") },
  { id: "access-18", scene: draft, request: seeBracket(1, "chief"), status: 404, body: detail("Esta categoría todavía no tiene una llave") },
  { id: "access-19", scene: draft, request: podiums("admin"), status: 404, body: detail("Torneo no encontrado") },
  { id: "access-20", scene: twoFighters(), request: { ...seeBracket(), authorization: "Basic abc" }, status: 200, body: { id: 1 } },
  { id: "access-21", scene: twoFighters(), request: { ...seeBracket(), authorization: "Bearer" }, status: 401, body: INVALID },
  { id: "access-22", scene: twoFighters(), request: seeBracket(1, "expired_with_foreign_signature"), status: 401, body: INVALID },
  { id: "access-23", scene: twoFighters(), request: seeBracket(1, "issued_5_minutes_from_now"), status: 401, body: INVALID },
  { id: "access-24", scene: twoFighters(), request: seeBracket(1, "expired_40_seconds_ago"), status: 401, body: detail("El token venció; inicia sesión de nuevo") },
  { id: "access-25", scene: withPrivateData, request: seeBracket(), status: 200, body: { id: 1 }, absent: PRIVATE },
  { id: "access-26", scene: withPrivateData, request: podiums(), status: 200, body: [{ gold: { id: 3 } }], absent: PRIVATE },
  { id: "access-27", scene: withPrivateData, request: ranking(), status: 200, body: [{ club_id: 1 }], absent: PRIVATE },
  { id: "access-28", scene: scene(), request: start("admin_from_team"), status: 401, body: INVALID },
  { id: "access-29", scene: tableNamedAdmin, request: start("admin_from_team"), status: 403, body: FORBIDDEN },
  { id: "access-30", scene: twoFighters(), request: loadRound(1, 1, 5, 3, null), status: 401, body: MISSING, headers: CHALLENGE },
  { id: "access-31", scene: twoFighters(), request: seeBracket(1, "garbage"), status: 401, body: INVALID, headers: CHALLENGE },
];
