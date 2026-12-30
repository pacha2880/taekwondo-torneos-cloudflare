import { CHALLENGE, FORBIDDEN, MISSING_TOKEN, NO_CLUB } from "./errors.ts";
import { type Case, call, detail, type ExpectedAlerts, type Request, scene } from "./scene.ts";

const TEST_ALERT = { nivel: "info", titulo: "Alerta de prueba" };
const NOT_CONFIGURED = detail("Las alertas no están configuradas en este servidor");
const UNREACHABLE = "No se pudo contactar al servicio de alertas";
const SQL_MESSAGE = "no such table";
const SEARCHED_CI = "7654321";

const sendTest = (who: string | null = "admin") => call("send_test_alert", "POST", "/alerts/test", who);
const seeClubs = call("list_clubs", "GET", "/clubs", null);
const seeClub = call("get_club", "GET", "/clubs/7", null);
const searchAthlete = call("list_athletes", "GET", `/athletes?q=${SEARCHED_CI}`, "admin");
const errorIn = (operation: string) => ({ nivel: "error", titulo: "Error 500 en la API: Error", detalle: operation, clave: `Error@${operation}` });

const failing = (id: string, request: Request, missingTable: string, alerts: ExpectedAlerts): Case => ({
  id, scene: scene(), needs: ["send_test_alert"], missingTable, request, status: 500, body: "Internal Server Error",
  alerts: { ...alerts, logged: [SQL_MESSAGE, ...(alerts.logged ?? [])], absent: [SQL_MESSAGE, ...(alerts.absent ?? [])] },
});

const testing: Case[] = [
  { id: "alert-01", scene: scene(), request: sendTest(), status: 204, body: null, alerts: { sent: [TEST_ALERT] } },
  { id: "alert-02", scene: scene(), request: sendTest(null), status: 401, body: MISSING_TOKEN, headers: CHALLENGE, alerts: { sent: [] } },
  { id: "alert-03", scene: scene(), request: sendTest("table"), status: 403, body: FORBIDDEN, alerts: { sent: [] } },
  { id: "alert-04", scene: scene(), request: sendTest(), status: 409, body: NOT_CONFIGURED, alerts: { without: "ALERTS_URL", sent: [] } },
  { id: "alert-05", scene: scene(), request: sendTest(), status: 409, body: NOT_CONFIGURED, alerts: { without: "ALERTS_KEY", sent: [] } },
  { id: "alert-06", scene: scene(), request: sendTest(), status: 502, body: detail("El servicio de alertas respondió 401"), alerts: { service: "rejects", sent: [TEST_ALERT] } },
  { id: "alert-07", scene: scene(), request: sendTest(), status: 502, body: detail("El servicio de alertas respondió 302"), alerts: { service: "redirects", sent: [TEST_ALERT] } },
  { id: "alert-08", scene: scene(), request: sendTest(), status: 502, body: detail(UNREACHABLE), alerts: { service: "unreachable", sent: [TEST_ALERT] } },
];

const unexpected: Case[] = [
  failing("alert-09", seeClubs, "clubs", { sent: [errorIn("list_clubs")] }),
  failing("alert-10", seeClubs, "clubs", { without: "ALERTS_URL", sent: [] }),
  failing("alert-11", seeClubs, "clubs", { service: "rejects", sent: [errorIn("list_clubs")], logged: ["No salió una alerta: El servicio de alertas respondió 401"] }),
  failing("alert-12", seeClubs, "clubs", { service: "unreachable", sent: [errorIn("list_clubs")], logged: [`No salió una alerta: ${UNREACHABLE}`] }),
  failing("alert-13", seeClubs, "clubs", { service: "slow", sent: [errorIn("list_clubs")] }),
  { id: "alert-14", scene: scene(), needs: ["send_test_alert"], request: seeClub, status: 404, body: NO_CLUB, alerts: { sent: [] } },
  failing("alert-15", searchAthlete, "athletes", { sent: [errorIn("list_athletes")], absent: [SEARCHED_CI] }),
  failing("alert-16", seeClub, "clubs", { sent: [errorIn("get_club")], absent: ["7"] }),
];

export const alerts = [...testing, ...unexpected];
