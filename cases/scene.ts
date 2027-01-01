import type { EmailAnswer, EmailSettings } from "../judge/email_service.ts";
import type { GoogleAnswer, IdToken } from "../judge/google_keys.ts";

export type Value = string | number | null;
export type Row = Record<string, Value>;
export type Scene = Record<string, Row[]>;
export type Request = { operation: string; method: string; path: string; body?: string; who: string | null; authorization?: string; contentType?: string | null; connection?: string; ifNoneMatch?: string; at?: string; idToken?: IdToken; status?: number; afterSleeping?: true };
export const LAST_ETAG = "{etag}";
export type LiveMessage = { event: "snapshot" | "area"; data: object };
export type Wake = { at?: string; settings?: EmailSettings; answers?: Record<string, EmailAnswer>; sends: object[]; alerts?: object[]; logged?: string[]; nextWake?: string | null };
export type WatchedMoment = { after?: Request; wake?: Wake; seconds?: number; receives: (LiveMessage | string)[]; closes?: true };
export type AlertService = "accepts" | "queues" | "rejects" | "redirects" | "unreachable" | "slow";
export type ExpectedAlerts = { service?: AlertService; without?: "ALERTS_URL" | "ALERTS_KEY"; sent: object[]; logged?: string[]; absent?: string[] };
export type ExpectedGoogle = { answers?: GoogleAnswer[]; downloads?: number; withoutProject?: true };
export type Case = {
  id: string;
  scene: Scene;
  before?: Request[];
  request: Request;
  status: number;
  body?: unknown;
  headers?: Record<string, string>;
  absent?: string[];
  after?: Record<string, Record<number, Row>>;
  passwords?: Record<number, string>;
  firstRound?: string[];
  laterRounds?: string[];
  repeat?: number;
  needs?: string[];
  storageFailure?: Error;
  alerts?: ExpectedAlerts;
  watched?: WatchedMoment[];
  wakes?: Wake[];
  settings?: EmailSettings;
  nextWake?: string | null;
  privateTexts?: string[];
  google?: ExpectedGoogle;
  atOnce?: number;
  count?: Record<string, number>;
};

export const operationsOf = ({ request, before = [], needs = [], watched = [] }: Case) => [request.operation, ...before.map(({ operation }) => operation), ...watched.flatMap(({ after }) => after?.operation ?? []), ...needs];

export const NOW = "2026-11-15T14:00:00.000Z";
export const NOW_STORED = "2026-11-15 14:00:00.000000";
export const NOW_SHOWN = "2026-11-15T14:00:00Z";

export const ADMIN_PASSWORD = "clave-del-administrador-del-juez";
export const passwordOf = (username: string) => `clave-de-${username}`;
export const PASSWORD_MARK = "clave:";

export const tournament = (id: number, status: string, values: Row = {}): Row => ({
  id, name: `Copa ${id}`, date: "2026-11-15", location: "El Alto", status, registration_deadline: "2026-11-14 00:00:00.000000",
  points_gold: 7, points_silver: 3, points_bronze: 1, points_without_fight: 1, points_festival: 7,
  matches_start_at: null, match_duration_minutes: 10, correction_window_minutes: 30, closing_emails_queued_at: null, ...values,
});

export const category = (id: number, values: Row = {}): Row => ({
  id, tournament_id: 1, discipline: "SPARRING", gender: "MALE", age_label: "Cadete", min_age: 10, max_age: null, weight_label: "Hasta 40 kg",
  min_weight: null, max_weight: 40, rounds_to_win: 2, grade_group_id: 1, age_division_id: 2, weight_position: 0, area_id: null, ...values,
});

export const athlete = (id: number, club: number, name = `Atleta ${id}`): Row => ({
  id, name, ci: null, birth_date: "2014-01-01", gender: "MALE", grade: "KUP_10", weight_kg: 40, height_cm: null, club_id: club, account_id: null,
});

export const registration = (id: number, values: Row = {}): Row => ({
  id, athlete_id: id, category_id: 1, weigh_in_status: "CLEARED", first_weight_kg: null, second_weight_kg: null, poomsae_absence: null,
  award_delivered_at: null, award_delivered_by: null, registered_by_account_id: null, ...values,
});

export const match = (id: number, round: number, slot: number, red: number | null, blue: number | null, values: Row = {}): Row => ({
  id, bracket_id: 1, round_number: round, slot, athlete_red_id: red, athlete_blue_id: blue, winner_id: null, next_match_id: null, forfeited_athlete_id: null,
  status: "PENDING", area_id: 1, queue_position: id, phase: "PENDING", red_inspected: 0, blue_inspected: 0, finished_at: null, win_method: null, result_recorded_by: null, ...values,
});

export const bracket = (size: number, values: Row = {}): Row => ({ id: 1, category_id: 1, tournament_id: 1, name: null, size, generated_at: "2026-11-15 13:00:00.000000", ...values });

export const round = (id: number, matchId: number, number: number, red: number, blue: number, winner: number): Row => ({
  id, match_id: matchId, round_number: number, red_points: red, blue_points: blue, round_winner_id: winner, recorded_by: "table",
});

export const points = (winner: number): Row => ({ status: "FINISHED", winner_id: winner, win_method: "POINTS", finished_at: "2026-11-15 13:30:00.000000" });
export const withdrawal = (winner: number, gone: number): Row => ({ status: "WALKOVER", winner_id: winner, forfeited_athlete_id: gone, win_method: "WITHDRAWAL", finished_at: "2026-11-15 13:30:00.000000", result_recorded_by: "table" });
export const automatic = (winner: number): Row => ({ status: "WALKOVER", winner_id: winner });

export function scene(changes: Scene = {}, status = "IN_PROGRESS"): Scene {
  return {
    clubs: [{ id: 1, name: "Zorros" }, { id: 2, name: "Águila" }, { id: 3, name: "aguila" }],
    team_users: ["table", "inspector", "chief", "inactive_table"].map((username, index) => ({ id: index + 1, username, password_hash: "no-se-usa", is_active: username === "inactive_table" ? 0 : 1 })),
    team_user_roles: [{ user_id: 1, role: "CONTROL_TABLE" }, { user_id: 2, role: "INSPECTOR" }, { user_id: 3, role: "ADMIN" }, { user_id: 4, role: "CONTROL_TABLE" }],
    tournaments: [tournament(1, status)],
    age_divisions: [{ id: 1, tournament_id: 1, position: 0, name: "Festival", from_age: 0 }, { id: 2, tournament_id: 1, position: 1, name: "Cadete", from_age: 10 }],
    grade_groups: [{ id: 1, tournament_id: 1, position: 0, name: "Única", from_grade: "KUP_10", poomsae_min_gold: 8, poomsae_min_silver: 7, poomsae_min_bronze: 6 }],
    areas: [{ id: 1, tournament_id: 1, name: "Área 1", color: "#000000" }, { id: 2, tournament_id: 1, name: "Área 2", color: "#000000" }],
    categories: [category(1)],
    ...changes,
  };
}

export function withClubInEachRegistration({ registrations, ...others }: Scene): Scene {
  const clubOf = new Map(others.athletes?.map(({ id, club_id }) => [id, club_id]));
  return registrations ? { ...others, registrations: registrations.map((row) => ({ club_id: clubOf.get(row.athlete_id!)!, ...row })) } : others;
}

export const tableWithEveryRoleButAdmin: Scene = { team_user_roles: ["CONTROL_TABLE", "INSPECTOR", "WEIGH_IN", "AWARDS"].map((role) => ({ user_id: 1, role })) };

export const withTournament = (values: Row, base: Scene): Scene => ({ ...base, tournaments: [{ ...base.tournaments![0]!, ...values }] });

export const twoFighters = (final: Row = {}, more: Scene = {}): Scene =>
  scene({
    athletes: [athlete(1, 1), athlete(2, 2)],
    registrations: [registration(1), registration(2)],
    brackets: [bracket(2)],
    matches: [match(1, 1, 0, 1, 2, final)],
    ...more,
  });

export const fourFighters = (first: Row = {}, second: Row = {}, final: Row = {}, more: Scene = {}): Scene =>
  scene({
    athletes: [athlete(1, 1), athlete(2, 2), athlete(3, 3), athlete(4, 1)],
    registrations: [1, 2, 3, 4].map((id) => registration(id)),
    brackets: [bracket(4)],
    matches: [
      match(1, 1, 0, 1, 2, { next_match_id: 3, ...first }),
      match(2, 1, 1, 3, 4, { next_match_id: 3, ...second }),
      match(3, 2, 0, (first.winner_id as number) ?? null, (second.winner_id as number) ?? null, final),
    ],
    ...more,
  });

export const enrolled = (people: [club: number, status: string][], more: Scene = {}): Scene =>
  scene({ athletes: people.map(([club], index) => athlete(index + 1, club)), registrations: people.map(([, weigh_in_status], index) => registration(index + 1, { weigh_in_status })), ...more }, "REGISTRATION_OPEN");

export const call = (operation: string, method: string, path: string, who: string | null, body?: unknown): Request => ({
  operation, method, path: `/api/v1${path}`, who, ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
});

export const loadRound = (matchId: number | string, number: unknown, red: unknown, blue: unknown, who: string | null = "table") =>
  call("create_round_score", "POST", `/matches/${matchId}/rounds`, who, { round_number: number, red_points: red, blue_points: blue });
export const roundWithBody = (body: string, who: string | null = "table", matchId: number | string = 1) => call("create_round_score", "POST", `/matches/${matchId}/rounds`, who, body);
export const forfeit = (matchId: number, athleteId: number, more: object = {}, who: string | null = "table") => call("forfeit_match", "POST", `/matches/${matchId}/forfeit`, who, { athlete_id: athleteId, ...more });
export const undo = (matchId: number, who: string | null = "table") => call("undo_forfeit", "DELETE", `/matches/${matchId}/forfeit`, who);
export const seeBracket = (categoryId: number | string = 1, who: string | null = null) => call("get_bracket", "GET", `/categories/${categoryId}/bracket`, who);
export const podiums = (who: string | null = null, id: number | string = 1) => call("list_tournament_podiums", "GET", `/tournaments/${id}/podiums`, who);
export const ranking = (id: number | string = 1) => call("get_tournament_ranking", "GET", `/tournaments/${id}/ranking`, null);
export const start = (who: string | null = "admin", id: number = 1) => call("start_tournament", "POST", `/tournaments/${id}/start`, who);
const FORM = "application/x-www-form-urlencoded";
export const loginWithBody = (body: string | undefined, contentType: string | null = FORM): Request => ({ ...call("login", "POST", "/auth/login", null, body), contentType });
export const login = (username: string, password = passwordOf(username)) => loginWithBody(new URLSearchParams({ username, password }).toString());
export const whoAmI = (who: string | null) => call("read_current_user", "GET", "/auth/me", who);
export const seeTeam = (who: string | null = "admin") => call("list_team_users", "GET", "/team-users", who);
export const createUser = (values: object = {}, who: string | null = "admin") => call("create_team_user", "POST", "/team-users", who, { username: "mesa1", password: passwordOf("mesa1"), roles: ["control_table"], ...values });
export const updateUser = (id: number | string, body: unknown, who: string | null = "admin") => call("update_team_user", "PATCH", `/team-users/${id}`, who, body);
export const detail = (text: string) => ({ detail: text });

type TeamUser = [username: string, roles: string[], isActive?: boolean];
export const team = (...users: TeamUser[]): Scene =>
  scene({
    team_users: users.map(([username, , isActive = true], index) => ({ id: index + 1, username, password_hash: PASSWORD_MARK + passwordOf(username), is_active: isActive ? 1 : 0 })),
    team_user_roles: users.flatMap(([, roles], index) => roles.map((role) => ({ user_id: index + 1, role }))),
  });
