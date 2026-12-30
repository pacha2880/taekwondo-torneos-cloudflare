import { ADMIN_PASSWORD, type Case, createUser, detail, login, loginWithBody, passwordOf, type Request, seeTeam, team as teamOf, updateUser, whoAmI } from "./scene.ts";

const WRONG = detail("Usuario o contraseña incorrectos");
const INVALID = detail("Token inválido");
const MISSING_TOKEN = detail("No autenticado: falta el token de acceso");
const FORBIDDEN = detail("No tienes permiso para esta acción");
const TAKEN = detail("Ya existe un usuario con ese nombre");
const NOT_FOUND = detail("Usuario no encontrado");
const CHALLENGE = { "WWW-Authenticate": "Bearer" };
const FORM = "application/x-www-form-urlencoded";
const BOUNDARY = "limite";

const missingField = (name: string) => ({ type: "missing", loc: ["body", name], msg: "Falta este campo", input: null });
const BOTH_MISSING = { detail: [missingField("username"), missingField("password")] };
const form = (fields: string[][]) => new URLSearchParams(fields).toString();
const MULTIPART = [["username", "table"], ["password", passwordOf("table")]].map(([name, value]) => `--${BOUNDARY}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`).join("") + `--${BOUNDARY}--\r\n`;
const CUT_MULTIPART = `--${BOUNDARY}\r\nContent-Disposition: form-data; name="username"\r\n\r\ntable`;
const filePart = (name: string, value: string) => `--${BOUNDARY}\r\nContent-Disposition: form-data; name="${name}"; filename="${name}.txt"\r\nContent-Type: text/plain\r\n\r\n${value}\r\n`;
const USERNAME_AS_FILE = `${filePart("username", "table")}--${BOUNDARY}\r\nContent-Disposition: form-data; name="password"\r\n\r\n${passwordOf("table")}\r\n--${BOUNDARY}--\r\n`;
const BOTH_AS_FILES = `${filePart("username", "table")}${filePart("password", passwordOf("table"))}--${BOUNDARY}--\r\n`;
const notText = (name: string) => ({ type: "string_type", loc: ["body", name], msg: "Tiene que ser un texto", input: null });
const TOO_MANY = detail("Demasiados intentos. Espera un minuto y vuelve a probar");
const from = (connection: string, request: Request): Request => ({ ...request, connection });
const attempts = (count: number, connection: string) => Array.from({ length: count }, () => from(connection, login("table")));
const token = (username: string, roles: string[], team: true | null) => ({ access_token: { sub: username, team, roles, starts: 0, lasts: 28800 }, token_type: "bearer", expires_in: 28800, roles });

const everyone = teamOf(["table", ["CONTROL_TABLE"]], ["weigher", ["WEIGH_IN", "AWARDS"]], ["chief", ["ADMIN"]], ["inactive_table", ["CONTROL_TABLE"], false]);
const tableNamedAdmin = teamOf(["admin", ["CONTROL_TABLE"]]);
const nobody = teamOf();
const NEW_PASSWORD = "otra clave más larga";
const table = { id: 1, username: "table", roles: ["control_table"], is_active: true };
const sixty = "🥋".repeat(60);
const eight = "🥋".repeat(8);
const spaced = "  clave con espacios  ";
const longest = "x".repeat(128);
const SECRETS = ["password", "clave", "scrypt", "argon2"];

const loggingIn: Case[] = [
  { id: "login-01", scene: everyone, request: login("admin", ADMIN_PASSWORD), status: 200, body: token("admin", ["admin"], null) },
  { id: "login-02", scene: everyone, request: login("weigher"), status: 200, body: token("weigher", ["awards", "weigh_in"], true) },
  { id: "login-03", scene: everyone, request: login("table", passwordOf("weigher")), status: 401, body: WRONG, headers: CHALLENGE },
  { id: "login-04", scene: everyone, request: login("nadie"), status: 401, body: WRONG, headers: CHALLENGE },
  { id: "login-05", scene: everyone, request: login("inactive_table"), status: 401, body: WRONG },
  { id: "login-06", scene: everyone, request: login("admin", "admin"), status: 401, body: WRONG },
  { id: "login-07", scene: tableNamedAdmin, request: login("admin"), status: 401, body: WRONG },
  { id: "login-08", scene: everyone, request: login("Table", passwordOf("table")), status: 401, body: WRONG },
  { id: "login-09", scene: everyone, request: login(" table", passwordOf("table")), status: 401, body: WRONG },
  { id: "login-10", scene: everyone, request: login("table", `${passwordOf("table")} `), status: 401, body: WRONG },
  { id: "login-11", scene: everyone, request: login("table", passwordOf("table").toUpperCase()), status: 401, body: WRONG },
  { id: "login-12", scene: everyone, request: { ...login("table"), authorization: "Bearer esto-no-es-un-token" }, status: 200, body: token("table", ["control_table"], true) },
  { id: "login-13", scene: tableNamedAdmin, request: login("admin", ADMIN_PASSWORD), status: 200, body: token("admin", ["admin"], null) },
  { id: "login-14", scene: everyone, request: loginWithBody("username=table"), status: 422, body: { detail: [missingField("password")] } },
  { id: "login-15", scene: everyone, request: login("table", ""), status: 422, body: { detail: [missingField("password")] } },
  { id: "login-16", scene: everyone, request: loginWithBody(""), status: 422, body: BOTH_MISSING },
  { id: "login-17", scene: everyone, request: loginWithBody(JSON.stringify({ username: "table", password: passwordOf("table") }), "application/json"), status: 422, body: BOTH_MISSING },
  { id: "login-18", scene: everyone, request: loginWithBody("{", "application/json"), status: 422, body: BOTH_MISSING },
  { id: "login-19", scene: everyone, request: { ...login("table"), contentType: null }, status: 422, body: BOTH_MISSING },
  { id: "login-20", scene: everyone, request: loginWithBody(MULTIPART, `multipart/form-data; boundary=${BOUNDARY}`), status: 200, body: token("table", ["control_table"], true) },
  { id: "login-21", scene: everyone, request: { ...login("table"), contentType: `${FORM}; charset=UTF-8` }, status: 200, body: token("table", ["control_table"], true) },
  { id: "login-22", scene: everyone, request: loginWithBody(form([["username", "nadie"], ["username", "table"], ["password", passwordOf("table")]])), status: 200, body: token("table", ["control_table"], true) },
  { id: "login-23", scene: everyone, request: loginWithBody(form([["grant_type", "password"], ["username", "table"], ["password", passwordOf("table")]])), status: 200, body: token("table", ["control_table"], true) },
  { id: "login-24", scene: everyone, request: loginWithBody("username=table&password=%F1%F1"), status: 401, body: WRONG },
  { id: "login-25", scene: teamOf(["a b+c", ["INSPECTOR"]]), request: loginWithBody("username=a+b%2Bc&password=clave-de-a+b%2Bc"), status: 200, body: token("a b+c", ["inspector"], true) },
  { id: "login-26", scene: everyone, before: attempts(30, "192.0.2.26"), request: from("192.0.2.26", login("table")), status: 429, body: TOO_MANY },
  { id: "login-27", scene: everyone, before: attempts(29, "192.0.2.27"), request: from("192.0.2.27", login("table")), status: 200, body: token("table", ["control_table"], true) },
  { id: "login-28", scene: everyone, before: attempts(30, "192.0.2.28"), request: from("198.51.100.28", login("table")), status: 200, body: token("table", ["control_table"], true) },
  { id: "login-29", scene: everyone, before: attempts(30, "192.0.2.29"), request: from("192.0.2.29", whoAmI("table")), status: 200, body: { username: "table" } },
  { id: "login-30", scene: everyone, before: attempts(30, "192.0.2.30"), request: from("192.0.2.30", loginWithBody("")), status: 429, body: TOO_MANY },
  { id: "login-35", scene: everyone, before: attempts(30, "2001:db8::5"), request: from("2001:db8:0:0:5:6:7:8", login("table")), status: 429, body: TOO_MANY },
  { id: "login-36", scene: everyone, before: attempts(30, "2001:db8:0:2::5"), request: from("2001:db8:0:3::5", login("table")), status: 200, body: token("table", ["control_table"], true) },
  { id: "login-38", scene: everyone, before: Array.from({ length: 30 }, () => login("table")), request: login("table"), status: 200, body: token("table", ["control_table"], true) },
  { id: "login-31", scene: everyone, request: { ...login("table"), contentType: `${FORM}; charset=UTF-8`.toUpperCase() }, status: 200, body: token("table", ["control_table"], true) },
  { id: "login-32", scene: everyone, request: loginWithBody(MULTIPART, "multipart/form-data"), status: 400, body: detail("No se pudo leer el formulario") },
  { id: "login-34", scene: everyone, request: loginWithBody(CUT_MULTIPART, `multipart/form-data; boundary=${BOUNDARY}`), status: 400, body: detail("No se pudo leer el formulario") },
  { id: "login-33", scene: everyone, request: loginWithBody(BOTH_AS_FILES, `multipart/form-data; boundary=${BOUNDARY}`), status: 422, body: { detail: [notText("username"), notText("password")] } },
  { id: "login-37", scene: everyone, request: loginWithBody(USERNAME_AS_FILE, `multipart/form-data; boundary=${BOUNDARY}`), status: 422, body: { detail: [notText("username")] } },
];

const identifying: Case[] = [
  { id: "me-01", scene: nobody, request: whoAmI("admin"), status: 200, body: { username: "admin", roles: ["admin"] } },
  { id: "me-02", scene: everyone, request: whoAmI("weigher"), status: 200, body: { username: "weigher", roles: ["awards", "weigh_in"] } },
  { id: "me-03", scene: teamOf(["inspector", ["INSPECTOR"]]), request: whoAmI("inspector_claiming_admin"), status: 200, body: { username: "inspector", roles: ["inspector"] } },
  { id: "me-04", scene: tableNamedAdmin, request: whoAmI("admin_from_team"), status: 200, body: { username: "admin", roles: ["control_table"] } },
  { id: "me-05", scene: everyone, request: whoAmI(null), status: 401, body: MISSING_TOKEN, headers: CHALLENGE },
  { id: "me-06", scene: everyone, request: whoAmI("inactive_table"), status: 401, body: INVALID },
  { id: "me-07", scene: teamOf(["inspector", ["INSPECTOR"]]), request: whoAmI("inspector"), status: 200, body: { username: "inspector", roles: ["inspector"] } },
];

const listing: Case[] = [
  {
    id: "users-01", scene: everyone, request: seeTeam(), status: 200, absent: SECRETS,
    body: [table, { id: 2, username: "weigher", roles: ["awards", "weigh_in"], is_active: true }, { id: 3, username: "chief", roles: ["admin"], is_active: true }, { id: 4, username: "inactive_table", roles: ["control_table"], is_active: false }],
  },
  { id: "users-02", scene: nobody, request: seeTeam(), status: 200, body: [] },
  { id: "users-03", scene: everyone, request: seeTeam("table"), status: 403, body: FORBIDDEN },
  { id: "users-04", scene: everyone, request: seeTeam(null), status: 401, body: MISSING_TOKEN },
  { id: "users-05", scene: everyone, request: seeTeam("chief"), status: 200, body: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }] },
];

const creating: Case[] = [
  { id: "create-01", scene: everyone, request: createUser(), status: 201, body: { id: 5, username: "mesa1", roles: ["control_table"], is_active: true }, absent: SECRETS, after: { team_users: { 5: { username: "mesa1", is_active: 1 } } }, passwords: { 5: passwordOf("mesa1") } },
  { id: "create-02", scene: everyone, before: [createUser({ roles: ["weigh_in", "inspector"] })], request: login("mesa1"), status: 200, body: token("mesa1", ["inspector", "weigh_in"], true) },
  { id: "create-03", scene: everyone, request: createUser({ roles: ["weigh_in", "inspector", "control_table", "awards", "admin"] }), status: 201, body: { roles: ["admin", "awards", "control_table", "inspector", "weigh_in"] } },
  { id: "create-04", scene: everyone, request: createUser({ username: "table" }), status: 409, body: TAKEN },
  { id: "create-05", scene: everyone, request: createUser({ username: "TABLE" }), status: 409, body: TAKEN },
  { id: "create-06", scene: everyone, request: createUser({ username: "Inactive_Table" }), status: 409, body: TAKEN },
  { id: "create-07", scene: everyone, request: createUser({ username: "ADMIN" }), status: 409, body: TAKEN },
  { id: "create-08", scene: everyone, request: createUser({ username: " mesa1  " }), status: 201, body: { username: "mesa1" }, after: { team_users: { 5: { username: "mesa1" } } } },
  { id: "create-09", scene: everyone, request: createUser({ username: "table", password: "corta" }), status: 422, body: { detail: [{ type: "string_too_short", loc: ["body", "password"] }] } },
  { id: "create-10", scene: everyone, request: createUser({ id: 99, is_active: false }), status: 201, body: { id: 5, is_active: true } },
  { id: "create-11", scene: everyone, request: createUser({}, "table"), status: 403, body: FORBIDDEN },
  { id: "create-12", scene: everyone, request: createUser({}, null), status: 401, body: MISSING_TOKEN },
  { id: "create-13", scene: everyone, request: createUser({}, "chief"), status: 201, body: { id: 5 } },
  { id: "create-14", scene: everyone, request: createUser({ username: sixty }), status: 201, body: { username: sixty } },
  { id: "create-15", scene: everyone, request: createUser({ password: eight }), status: 201, passwords: { 5: eight } },
  { id: "create-16", scene: everyone, request: createUser({ password: longest }), status: 201, passwords: { 5: longest } },
  { id: "create-17", scene: everyone, before: [createUser({ username: "mesa2" })], request: createUser(), status: 201, passwords: { 5: passwordOf("mesa1"), 6: passwordOf("mesa1") } },
  { id: "create-18", scene: everyone, request: createUser({ username: " Table " }), status: 409, body: TAKEN },
  { id: "create-19", scene: teamOf(["Ñandú", ["INSPECTOR"]]), request: createUser({ username: "ñANDÚ" }), status: 409, body: TAKEN },
  { id: "create-20", scene: everyone, request: createUser({ username: ` ${sixty} ` }), status: 201, body: { username: sixty } },
  { id: "create-22", scene: everyone, request: createUser({ username: " Admin " }), status: 409, body: TAKEN },
  { id: "create-21", scene: everyone, request: createUser({ password: spaced }), status: 201, passwords: { 5: spaced } },
];

const updating: Case[] = [
  { id: "update-01", scene: everyone, request: updateUser(1, {}), status: 200, body: table, absent: SECRETS, passwords: { 1: passwordOf("table") } },
  { id: "update-02", scene: everyone, request: updateUser(1, { password: null, roles: null, is_active: null }), status: 200, body: table, passwords: { 1: passwordOf("table") } },
  { id: "update-03", scene: everyone, request: updateUser(2, { roles: ["inspector", "awards"] }), status: 200, body: { roles: ["awards", "inspector"] } },
  { id: "update-04", scene: everyone, before: [updateUser(1, { password: NEW_PASSWORD })], request: login("table", NEW_PASSWORD), status: 200, body: token("table", ["control_table"], true) },
  { id: "update-05", scene: everyone, before: [updateUser(1, { password: NEW_PASSWORD })], request: login("table"), status: 401, body: WRONG },
  { id: "update-06", scene: everyone, before: [updateUser(1, { password: NEW_PASSWORD })], request: whoAmI("table"), status: 200, body: { username: "table" } },
  { id: "update-07", scene: everyone, request: updateUser(2, { is_active: false }), status: 200, body: { id: 2, username: "weigher", roles: ["awards", "weigh_in"], is_active: false }, after: { team_users: { 2: { is_active: 0 } } } },
  { id: "update-08", scene: everyone, before: [updateUser(1, { is_active: false })], request: whoAmI("table"), status: 401, body: INVALID },
  { id: "update-09", scene: everyone, before: [updateUser(1, { is_active: false }), updateUser(1, { is_active: true })], request: login("table"), status: 200, body: token("table", ["control_table"], true) },
  { id: "update-10", scene: everyone, before: [updateUser(1, { roles: ["inspector"] })], request: whoAmI("table"), status: 200, body: { roles: ["inspector"] } },
  { id: "update-11", scene: everyone, request: updateUser(99, { is_active: true }), status: 404, body: NOT_FOUND },
  { id: "update-12", scene: everyone, request: updateUser(99, { password: "corta" }), status: 422, body: { detail: [{ type: "string_too_short", loc: ["body", "password"] }] } },
  { id: "update-13", scene: everyone, request: updateUser(1, { username: "mesa1" }), status: 422, body: { detail: [{ type: "extra_forbidden", loc: ["body", "username"], msg: "Este campo no existe", input: "mesa1" }] }, after: { team_users: { 1: { username: "table" } } } },
  { id: "update-14", scene: everyone, request: updateUser(1, { roles: ["admin"] }, "table"), status: 403, body: FORBIDDEN },
  { id: "update-15", scene: everyone, request: updateUser(1, {}, null), status: 401, body: MISSING_TOKEN },
  { id: "update-16", scene: everyone, before: [updateUser(3, { roles: ["awards"] }, "chief")], request: seeTeam("chief"), status: 403, body: FORBIDDEN },
  { id: "update-17", scene: everyone, request: updateUser(1, { roles: ["awards"] }), status: 200, body: { roles: ["awards"] }, passwords: { 1: passwordOf("table") } },
  { id: "update-18", scene: everyone, request: updateUser(1, { password: NEW_PASSWORD, roles: ["admin"], is_active: false }), status: 200, body: { roles: ["admin"], is_active: false }, passwords: { 1: NEW_PASSWORD } },
];

export const team = [...loggingIn, ...identifying, ...listing, ...creating, ...updating];
