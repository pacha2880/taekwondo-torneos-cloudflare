import { PRIVATE } from "./athletes.ts";
import { SECRET_ATHLETE } from "./calls.ts";
import { badPathId, CHALLENGE, FORBIDDEN, MISSING_TOKEN, NO_TOURNAMENT, problems } from "./errors.ts";
import { closeRegistration, editTournament, openRegistration, retryOutbox, seeOutbox, watchLive } from "./requests.ts";
import { athlete, type Case, category, detail, NOW, NOW_SHOWN, NOW_STORED, registration, type Request, type Row, type Scene, scene, tableWithEveryRoleButAdmin, tournament, type Wake } from "./scene.ts";

const NO_KEY = detail("No hay clave de Brevo configurada");
const ORGANIZER = "organizador@torneo.example";
const SENDER = { email: "avisos@torneo.example", name: "Copa Inventada" };
const SPARRING_NAME = "Única · Cadete · Masculino · Hasta 40 kg";
const POOMSAE_NAME = "Poomsae · Única · Cadete · Masculino";
const HEADER = "Torneo: Copa 1\nFecha: 20/11/2026\nLugar: El Alto";
const LATER = "2026-11-15 15:00:00.000000";
const AT_THE_DEADLINE = "2026-11-15T15:00:00.000Z";
const A_MINUTE_LATER = "2026-11-15T14:01:00.000Z";
const MIDNIGHT = "2026-11-16T00:00:00.000Z";
const KEY_REJECTED = { nivel: "error", titulo: "Brevo rechazó la clave: un correo de cierre quedó retenido", detalle: "closing_emails", clave: "clave rechazada@closing_emails" };
const ATTEMPTS_EXHAUSTED = { nivel: "error", titulo: "Un correo de cierre agotó sus intentos: un administrador puede reintentarlo", detalle: "closing_emails", clave: "intentos agotados@closing_emails" };
const NOT_WRITTEN = { nivel: "error", titulo: "Error en los correos de cierre: Error", detalle: "closing_emails", clave: "Error@closing_emails" };

const addressOf = (id: number) => `cuenta${id}@familia.example`;
const account = (id: number, values: Row = {}): Row => ({ id, firebase_uid: `uid-${id}`, email: addressOf(id), name: `Familia ${id}`, is_active: 1, created_at: "2026-10-01 12:00:00.000000", ...values });
const numbered = <Item>(count: number, build: (id: number) => Item) => Array.from({ length: count }, (_, index) => build(index + 1));
const child = (id: number, account_id: number | null, values: Row = {}): Row => ({ ...athlete(id, 1), account_id, ...values });
const cup = (id: number, status: string, values: Row = {}) => tournament(id, status, { date: "2026-11-20", ...values });

const enrolled = (more: Scene = {}, values: Row = {}): Scene =>
  scene({ tournaments: [cup(1, "REGISTRATION_OPEN", values)], accounts: [account(1), account(2)], athletes: [child(1, 1), child(2, 2)], registrations: [registration(1), registration(2)], ...more });
const onlyOne = (more: Scene = {}, values: Row = {}) => enrolled({ accounts: [account(1)], athletes: [child(1, 1)], registrations: [registration(1)], ...more }, values);

const email = (id: number, status: string, values: Row = {}): Row => ({
  id, tournament_id: 1, account_id: id, to_email: addressOf(id), subject: "Inscritos en Copa 1", body: `Texto ${id}`, status, attempts: 0, last_error: null, created_at: "2026-11-15 13:00:00.000000", sent_at: null, ...values,
});
const outbox = (emails: Row[], more: Scene = {}): Scene =>
  scene({ tournaments: [cup(1, "REGISTRATION_OPEN", { closing_emails_queued_at: "2026-11-15 13:00:00.000000" }), cup(2, "FINISHED", { closing_emails_queued_at: "2026-11-15 13:00:00.000000" })], accounts: numbered(Math.max(3, ...emails.map(({ account_id }) => Number(account_id))), (id) => account(id)), outbox_emails: emails, ...more });

const familyText = (greeting: string, lines: string) => `${greeting}\n\nSe cerraron las inscripciones. Estos son tus atletas inscritos:\n\n${HEADER}\n\n${lines}\n\nSi algo no coincide, comunícate con el organizador.`;
const copyText = (...sections: string[]) => `Se cerraron las inscripciones.\n\n${HEADER}\n\n${sections.join("\n\n")}`;
const line = (name: string, categoryName = SPARRING_NAME, discipline = "Combate") => `- ${name}: ${categoryName} (${discipline})`;
const to = (address: string, textContent?: string) => ({ to: [{ email: address }], ...(textContent === undefined ? {} : { textContent }) });
const toAccounts = (...ids: number[]) => ids.map((id) => to(addressOf(id)));
const FIRST_FAMILY = familyText("Hola Familia 1,", line("Atleta 1"));

const seen = (id: string, from: Scene, wakes: Wake[], body: object[], more: Partial<Case> = {}): Case => ({ id, scene: from, needs: ["retry_outbox"], wakes, request: seeOutbox(), status: 200, body, ...more });
const queued = (id: number, status: string, values: object = {}) => ({ to_email: addressOf(id), status, ...values });
const COPY = { account_id: null, to_email: ORGANIZER };
const markedAt = (stored: string | null, id = 1): Case["after"] => ({ tournaments: { [id]: { closing_emails_queued_at: stored } } });
const NO_COPY = { ORGANIZER_EMAIL: null };
const NO_KEY_SET = { BREVO_API_KEY: null };

const listing: Case[] = [
  {
    id: "outbox-01", request: seeOutbox(), status: 200,
    scene: outbox([email(3, "HELD"), email(1, "SENT", { sent_at: "2026-11-15 13:01:00.250000" }), email(2, "FAILED", { attempts: 5, last_error: "Brevo respondió 500: caído" }), email(4, "PENDING", { account_id: null, to_email: ORGANIZER, attempts: 1 })]),
    body: [
      { id: 1, tournament_id: 1, account_id: 1, to_email: addressOf(1), subject: "Inscritos en Copa 1", body: "Texto 1", status: "sent", attempts: 0, last_error: null, created_at: "2026-11-15T13:00:00Z", sent_at: "2026-11-15T13:01:00.250000Z" },
      { id: 2, status: "failed", attempts: 5, last_error: "Brevo respondió 500: caído", sent_at: null }, { id: 3, status: "held" }, { id: 4, status: "pending", attempts: 1, ...COPY },
    ],
  },
  { id: "outbox-02", scene: outbox([]), request: seeOutbox(), status: 200, body: [] },
  { id: "outbox-03", scene: outbox([email(1, "SENT", { tournament_id: 2 }), email(2, "HELD")]), request: seeOutbox(), status: 200, body: [{ id: 2 }] },
  { id: "outbox-04", scene: outbox([]), request: seeOutbox(99), status: 404, body: NO_TOURNAMENT },
  { id: "outbox-05", scene: outbox([email(1, "HELD")], tableWithEveryRoleButAdmin), request: seeOutbox(1, "table"), status: 403, body: FORBIDDEN },
  { id: "outbox-06", scene: outbox([email(1, "HELD")]), request: seeOutbox(1, null), status: 401, body: MISSING_TOKEN, headers: CHALLENGE },
  { id: "outbox-07", scene: outbox([email(1, "HELD")]), request: seeOutbox(1, "chief"), status: 200, body: [{ id: 1 }] },
  { id: "outbox-08", scene: scene({}, "DRAFT"), request: seeOutbox(), status: 200, body: [] },
  { id: "outbox-09", scene: outbox([]), request: seeOutbox("abc"), status: 422, body: problems(badPathId("tournament_id", "abc")) },
];

const TWO_TO_RETRY = outbox([email(1, "HELD", { attempts: 2, last_error: "Brevo respondió 401: no" }), email(2, "FAILED", { attempts: 5, last_error: "Brevo respondió 500: caído" }), email(3, "SENT", { attempts: 1, last_error: "Brevo respondió 500: caído", sent_at: NOW_STORED })]);
const RETRIED = { status: "pending", attempts: 0, last_error: null };
const STILL_HELD: Case["after"] = { outbox_emails: { 1: { status: "HELD", attempts: 2, last_error: "Brevo respondió 401: no" }, 2: { status: "FAILED", attempts: 5 } } };
const retries = (id: string, from: Scene, body: object[], more: Partial<Case> = {}): Case => ({ id, scene: from, request: retryOutbox(), settings: {}, status: 200, body, ...more });
const refuses = (id: string, request: Request, status: number, body: object, more: Partial<Case> = {}): Case => ({ id, scene: TWO_TO_RETRY, request, settings: {}, status, body, after: STILL_HELD, nextWake: null, ...more });
const sentTimes = (count: number, sent_at = NOW_STORED) => numbered(count, (id) => email(id, "SENT", { account_id: null, sent_at }));

const retrying: Case[] = [
  retries("retry-01", TWO_TO_RETRY, [{ id: 1, ...RETRIED }, { id: 2, ...RETRIED }, { id: 3, status: "sent", attempts: 1, last_error: "Brevo respondió 500: caído", sent_at: NOW_SHOWN }], { nextWake: NOW, after: { outbox_emails: { 1: { status: "PENDING", attempts: 0, last_error: null }, 2: { status: "PENDING", attempts: 0, last_error: null }, 3: { status: "SENT" } } } }),
  retries("retry-02", outbox([email(1, "PENDING", { attempts: 3, last_error: "Brevo respondió 500: caído" })]), [{ id: 1, status: "pending", attempts: 3, last_error: "Brevo respondió 500: caído" }], { nextWake: NOW }),
  refuses("retry-03", retryOutbox(), 409, NO_KEY, { settings: NO_KEY_SET }),
  refuses("retry-04", retryOutbox(99), 404, NO_TOURNAMENT, { settings: NO_KEY_SET }),
  retries("retry-05", outbox([email(1, "HELD"), email(2, "HELD", { tournament_id: 2 })]), [{ id: 1, ...RETRIED }], { after: { outbox_emails: { 2: { status: "HELD" } } } }),
  retries("retry-06", outbox([]), [], { nextWake: null }),
  refuses("retry-07", retryOutbox(1, "table"), 403, FORBIDDEN, { scene: { ...TWO_TO_RETRY, ...tableWithEveryRoleButAdmin } }),
  refuses("retry-08", retryOutbox(1, null), 401, MISSING_TOKEN, { headers: CHALLENGE }),
  refuses("retry-09", retryOutbox("abc"), 422, problems(badPathId("tournament_id", "abc"))),
  retries("retry-10", TWO_TO_RETRY, [{ id: 1, ...RETRIED }, { id: 2, ...RETRIED }, { id: 3 }], { request: retryOutbox(1, "chief") }),
  refuses("retry-11", retryOutbox(), 409, NO_KEY, { settings: { MAIL_FROM: null } }),
  retries("retry-12", outbox([email(1, "FAILED", { tournament_id: 2, attempts: 5 })]), [{ id: 1, ...RETRIED }], { request: retryOutbox(2), nextWake: NOW }),
  retries("retry-13", outbox([email(1, "SENT", { sent_at: NOW_STORED })]), [{ id: 1, status: "sent" }], { nextWake: null }),
  retries("retry-14", outbox([...sentTimes(300), email(301, "HELD", { account_id: null })]), numbered(301, (id) => (id > 300 ? { id, ...RETRIED } : { id })), { nextWake: MIDNIGHT }),
  seen("retry-15", outbox([email(1, "HELD")]), [{ at: NOW, sends: toAccounts(1), nextWake: null }], [queued(1, "sent", { attempts: 0, sent_at: NOW_SHOWN })], { before: [retryOutbox()], settings: {} }),
];

const draft = (values: Row = {}, more: Scene = {}) => onlyOne({ tournaments: [cup(1, "DRAFT", { registration_deadline: LATER, ...values })], ...more });
const schedules = (id: string, from: Scene, request: Request, nextWake: string, before: Request[] = []): Case => ({ id, scene: from, needs: ["retry_outbox"], before, request, settings: {}, status: 200, nextWake });

const scheduling: Case[] = [
  schedules("closing-01", draft(), openRegistration(), AT_THE_DEADLINE),
  schedules("closing-02", draft(), closeRegistration(), NOW, [openRegistration()]),
  schedules("closing-03", draft(), editTournament({ registration_deadline: "2026-11-18T10:00:00.5-04:00" }), "2026-11-18T14:00:00.500Z", [openRegistration()]),
  schedules("closing-04", draft({}, { tournaments: [cup(1, "DRAFT", { registration_deadline: LATER }), cup(2, "DRAFT", { registration_deadline: "2026-11-18 16:00:00.000000" })] }), editTournament({ registration_deadline: "2026-11-17T10:00:00-04:00" }), "2026-11-18T16:00:00.000Z", [openRegistration(2)]),
  schedules("closing-05", draft({}, { tournaments: [cup(1, "DRAFT", { registration_deadline: "2026-11-16 15:00:00.000000" }), cup(2, "REGISTRATION_OPEN", { registration_deadline: LATER }), cup(3, "FINISHED", { closing_emails_queued_at: NOW_STORED })] }), openRegistration(), AT_THE_DEADLINE),
  schedules("closing-06", draft({}, { tournaments: [cup(1, "DRAFT", { registration_deadline: LATER }), cup(2, "REGISTRATION_OPEN", { registration_deadline: "2026-11-15 15:30:00.000000" })] }), openRegistration(), AT_THE_DEADLINE),
  schedules("closing-54", draft({ registration_deadline: "2026-11-15 15:00:00.000500" }), openRegistration(), "2026-11-15T15:00:00.001Z"),
  {
    ...schedules("closing-55", outbox([email(1, "PENDING")], { tournaments: [cup(1, "FINISHED", { closing_emails_queued_at: NOW_STORED }), cup(2, "DRAFT")] }), editTournament({ registration_deadline: "2026-11-18T10:00:00-04:00" }, "admin", 2), A_MINUTE_LATER),
    before: undefined, wakes: [{ at: NOW, sends: toAccounts(1), answers: { [addressOf(1)]: { status: 400 } }, nextWake: A_MINUTE_LATER }], after: { outbox_emails: { 1: { status: "PENDING", attempts: 1 } } },
  },
];

const opened = { before: [openRegistration()] };
const atTheDeadline = (sends: object[], more: Partial<Wake> = {}): Wake => ({ at: AT_THE_DEADLINE, settings: NO_COPY, sends, nextWake: null, ...more });
const now = (sends: object[], more: Partial<Wake> = {}): Wake => ({ at: NOW, settings: NO_COPY, sends, nextWake: null, ...more });

const writing: Case[] = [
  seen("closing-07", draft(), [{ at: "2026-11-15T14:59:59.999Z", sends: [], nextWake: AT_THE_DEADLINE }], [], { ...opened, after: markedAt(null) }),
  seen(
    "closing-08", draft(), [atTheDeadline([{ sender: SENDER, to: [{ email: addressOf(1) }], subject: "Inscritos en Copa 1", textContent: FIRST_FAMILY, htmlContent: `<p>${FIRST_FAMILY.replaceAll("\n", "<br>\n")}</p>` }])],
    [{ id: 1, tournament_id: 1, account_id: 1, to_email: addressOf(1), subject: "Inscritos en Copa 1", body: FIRST_FAMILY, status: "sent", attempts: 0, last_error: null, created_at: "2026-11-15T15:00:00Z", sent_at: "2026-11-15T15:00:00Z" }],
    { ...opened, after: markedAt(LATER) },
  ),
  seen("closing-09", draft(), [now([to(addressOf(1), FIRST_FAMILY)])], [queued(1, "sent", { created_at: NOW_SHOWN })], { before: [openRegistration(), closeRegistration()], after: markedAt(NOW_STORED) }),
  seen(
    "closing-10",
    enrolled({
      accounts: [account(2), account(1)], categories: [category(1), category(2, { discipline: "POOMSAE" }), category(3, { age_division_id: 1, grade_group_id: null, age_label: "Festival", weight_label: "Todos los pesos" })],
      athletes: [child(1, 2, { name: "zoe" }), child(2, 1, { name: "Zoe" }), child(3, 1, { name: "Ana" }), child(4, 1, { name: "Álvaro" })],
      registrations: [registration(1), registration(2), registration(3, { category_id: 2 }), registration(4, { athlete_id: 3 }), registration(5, { athlete_id: 4, category_id: 3 })],
    }),
    [now([
      to(addressOf(1), familyText("Hola Familia 1,", [line("Ana", POOMSAE_NAME, "Poomsae"), line("Ana"), line("Zoe"), line("Álvaro", "Festival · Masculino · Todos los pesos")].join("\n"))),
      to(addressOf(2), familyText("Hola Familia 2,", line("zoe"))),
      { sender: SENDER, subject: "Copia de los inscritos: Copa 1", ...to(ORGANIZER, copyText(`Familia 1 <${addressOf(1)}>\n${[line("Ana", POOMSAE_NAME, "Poomsae"), line("Ana"), line("Zoe"), line("Álvaro", "Festival · Masculino · Todos los pesos")].join("\n")}`, `Familia 2 <${addressOf(2)}>\n${line("zoe")}`)) },
    ], { settings: {} })],
    [queued(1, "sent"), queued(2, "sent"), { ...COPY, status: "sent", subject: "Copia de los inscritos: Copa 1" }],
  ),
  seen("closing-11", onlyOne({ accounts: [account(1, { name: null })] }), [now([to(addressOf(1), familyText("Hola,", line("Atleta 1"))), to(ORGANIZER, copyText(`Sin nombre <${addressOf(1)}>\n${line("Atleta 1")}`))], { settings: {} })], [queued(1, "sent"), COPY]),
  seen("closing-12", enrolled({ accounts: [account(1, { is_active: 0 }), account(2)] }), [now([to(addressOf(2)), to(ORGANIZER, copyText(`Familia 1 <${addressOf(1)}>\n${line("Atleta 1")}`, `Familia 2 <${addressOf(2)}>\n${line("Atleta 2")}`))], { settings: {} })], [queued(2, "sent"), COPY]),
  seen("closing-13", onlyOne({ accounts: [account(1, { is_active: 0 })] }), [now([to(ORGANIZER)], { settings: {} })], [COPY]),
  seen("closing-14", onlyOne({ accounts: [], athletes: [child(1, null)] }), [now([], { settings: {} })], [], { after: markedAt(NOW_STORED) }),
  seen("closing-15", enrolled({ athletes: [child(1, 1), child(2, null), child(3, 2)], registrations: [registration(1, { registered_by_account_id: 2 }), registration(2)] }), [now([to(addressOf(1), FIRST_FAMILY), to(ORGANIZER, copyText(`Familia 1 <${addressOf(1)}>\n${line("Atleta 1")}`))], { settings: {} })], [queued(1, "sent"), COPY]),
  seen("closing-16", draft({ registration_deadline: "2026-11-14 00:00:00.000000" }), [now([])], [], { after: markedAt(null) }),
  seen("closing-17", onlyOne({}, { status: "IN_PROGRESS" }), [now(toAccounts(1))], [queued(1, "sent")], { after: markedAt(NOW_STORED) }),
  seen("closing-18", onlyOne({}, { closing_emails_queued_at: "2026-11-14 00:00:30.000000" }), [now([])], [], { after: markedAt("2026-11-14 00:00:30.000000") }),
  seen(
    "closing-19", enrolled({ tournaments: [cup(1, "REGISTRATION_OPEN"), cup(2, "REGISTRATION_OPEN", { registration_deadline: LATER }), cup(3, "FINISHED")], categories: [category(1), category(2, { tournament_id: 2 }), category(3, { tournament_id: 3 })], registrations: [registration(1), registration(2, { category_id: 3 }), registration(3, { athlete_id: 2, category_id: 2 })] }),
    [now([{ ...to(addressOf(1)), subject: "Inscritos en Copa 1" }, { ...to(addressOf(2)), subject: "Inscritos en Copa 3" }], { nextWake: AT_THE_DEADLINE })], [{ to_email: addressOf(1), tournament_id: 1 }], { after: { tournaments: { 1: { closing_emails_queued_at: NOW_STORED }, 2: { closing_emails_queued_at: null }, 3: { closing_emails_queued_at: NOW_STORED } } } },
  ),
  seen("closing-20", onlyOne(), [now([], { settings: NO_KEY_SET })], [queued(1, "held", { attempts: 0, last_error: null, sent_at: null }), { ...COPY, status: "held" }], { after: markedAt(NOW_STORED) }),
  seen("closing-21", onlyOne(), [now([], { settings: { MAIL_FROM: null } })], [queued(1, "held"), { ...COPY, status: "held" }]),
  seen("closing-22", onlyOne({ athletes: [{ ...SECRET_ATHLETE, name: "Atleta 1", account_id: 1 }] }), [now([to(addressOf(1), FIRST_FAMILY)])], [queued(1, "sent")], { absent: PRIVATE.slice(1), privateTexts: PRIVATE }),
  seen("closing-23", onlyOne(), [now(toAccounts(1)), { at: A_MINUTE_LATER, sends: [] }], [queued(1, "sent")]),
  seen("closing-24", onlyOne({ athletes: [child(1, 1, { name: `Ana <b>"D'Arc" & Cía` })] }), [now([{ htmlContent: `<p>${familyText("Hola Familia 1,", line("Ana &lt;b&gt;&quot;D&#x27;Arc&quot; &amp; Cía")).replaceAll("\n", "<br>\n")}</p>`, textContent: familyText("Hola Familia 1,", line(`Ana <b>"D'Arc" & Cía`)) }])], [queued(1, "sent")]),
  {
    id: "closing-25", scene: draft(), needs: ["retry_outbox", "list_outbox"], before: [openRegistration()], request: watchLive(), status: 200,
    watched: [{ receives: ["retry: 3000", { event: "snapshot", data: { status: "registration_open" } }] }, { wake: { at: AT_THE_DEADLINE, sends: toAccounts(1).concat(to(ORGANIZER)) }, receives: [{ event: "snapshot", data: { status: "weigh_in" } }] }],
  },
  seen(
    "closing-26", onlyOne({ tournaments: [cup(1, "REGISTRATION_OPEN"), cup(2, "REGISTRATION_OPEN")] }), [now([], { settings: { ORGANIZER_EMAIL: `${"o".repeat(250)}@torneo.example` }, alerts: [NOT_WRITTEN], nextWake: A_MINUTE_LATER }), { at: A_MINUTE_LATER, settings: NO_COPY, sends: toAccounts(1), nextWake: null }],
    [queued(1, "sent")], { after: { tournaments: { 1: { closing_emails_queued_at: "2026-11-15 14:01:00.000000" }, 2: { closing_emails_queued_at: NOW_STORED } } } },
  ),
  seen("closing-56", onlyOne({ accounts: [account(1, { name: "" })] }), [now([to(addressOf(1), familyText("Hola,", line("Atleta 1"))), to(ORGANIZER, copyText(`Sin nombre <${addressOf(1)}>\n${line("Atleta 1")}`))], { settings: {} })], [queued(1, "sent"), COPY]),
  seen(
    "closing-57", onlyOne({ tournaments: [cup(1, "REGISTRATION_OPEN"), cup(2, "REGISTRATION_OPEN")], categories: [category(1), category(2, { tournament_id: 2 })], registrations: [registration(1), registration(2, { athlete_id: 1, category_id: 2 })] }),
    [now([], { settings: { ORGANIZER_EMAIL: `${"o".repeat(250)}@torneo.example` }, alerts: [NOT_WRITTEN], nextWake: A_MINUTE_LATER })], [], { after: { tournaments: { 1: { closing_emails_queued_at: null }, 2: { closing_emails_queued_at: null } } } },
  ),
  seen("closing-27", onlyOne(), [now([], { settings: { ...NO_COPY, ...NO_KEY_SET } }), { at: A_MINUTE_LATER, settings: NO_COPY, sends: [] }], [queued(1, "held")]),
];

const pending = (count: number, values: Row = {}) => outbox(numbered(count, (id) => email(id, "PENDING", values)));
const failure = (status: number, message?: string) => ({ [addressOf(1)]: { status, ...(message === undefined ? {} : { message }) } });
const fails = (id: string, answers: Wake["answers"], last_error: string, more: object = {}, from = pending(1)) => seen(id, from, [now(toAccounts(1), { answers, nextWake: A_MINUTE_LATER })], [queued(1, "pending", { attempts: 1, last_error, sent_at: null, ...more })]);
const cuts = (id: string, answers: Wake["answers"], last_error: string) => seen(id, pending(2), [now(toAccounts(1), { answers, logged: [`No salió el correo de cierre 1: ${last_error.split(":")[0]}`], nextWake: A_MINUTE_LATER })], [queued(1, "pending", { attempts: 1, last_error }), queued(2, "pending", { attempts: 0 })]);
const holds = (id: string, status: number) => seen(id, pending(2, { attempts: 1 }), [now(toAccounts(1), { answers: failure(status, "Key not found"), logged: [`No salió el correo de cierre 1: Brevo respondió ${status}`], alerts: [KEY_REJECTED], nextWake: A_MINUTE_LATER })], [queued(1, "held", { attempts: 1, last_error: `Brevo respondió ${status}: Key not found` }), queued(2, "pending", { attempts: 1 })]);
const NOT_REACHED = "No se pudo contactar a Brevo";

const sending: Case[] = [
  seen("closing-28", pending(3), [now(toAccounts(1, 2, 3), { answers: { [addressOf(2)]: { status: 400, message: `${addressOf(2)} is not valid` } }, logged: ["No salió el correo de cierre 2: Brevo respondió 400"], nextWake: A_MINUTE_LATER })], [queued(1, "sent", { sent_at: NOW_SHOWN }), queued(2, "pending", { attempts: 1, last_error: `Brevo respondió 400: ${addressOf(2)} is not valid`, sent_at: null }), queued(3, "sent")]),
  seen("closing-29", pending(1, { attempts: 3 }), [now(toAccounts(1), { answers: failure(400, "no"), nextWake: A_MINUTE_LATER })], [queued(1, "pending", { attempts: 4 })]),
  seen("closing-30", pending(2, { attempts: 4 }), [now(toAccounts(1, 2), { answers: failure(400, "no"), alerts: [ATTEMPTS_EXHAUSTED] })], [queued(1, "failed", { attempts: 5, last_error: "Brevo respondió 400: no" }), queued(2, "sent", { attempts: 4 })]),
  seen("closing-31", pending(2, { attempts: 4 }), [now(toAccounts(1, 2), { answers: { [addressOf(1)]: { status: 400 }, [addressOf(2)]: { status: 400 } }, alerts: [ATTEMPTS_EXHAUSTED] })], [queued(1, "failed"), queued(2, "failed")]),
  seen("closing-32", pending(1, { attempts: 1, last_error: "Brevo respondió 400: no" }), [now(toAccounts(1))], [queued(1, "sent", { attempts: 1, last_error: "Brevo respondió 400: no" })]),
  holds("closing-33", 401),
  holds("closing-34", 403),
  cuts("closing-35", failure(503, "caído"), "Brevo respondió 503: caído"),
  cuts("closing-36", failure(429, "despacio"), "Brevo respondió 429: despacio"),
  cuts("closing-37", { [addressOf(1)]: "unreachable" }, NOT_REACHED),
  seen("closing-38", pending(2, { attempts: 4 }), [now(toAccounts(1), { answers: failure(500, "caído"), alerts: [ATTEMPTS_EXHAUSTED], nextWake: A_MINUTE_LATER })], [queued(1, "failed", { attempts: 5 }), queued(2, "pending", { attempts: 4 })]),
  fails("closing-39", failure(400), "Brevo respondió 400: sin detalle"),
  fails("closing-40", failure(400, `la clave clave-de-correos-del-juez no vale`), "Brevo respondió 400: la clave [clave oculta] no vale"),
  fails("closing-41", failure(400, "x".repeat(400)), `Brevo respondió 400: ${"x".repeat(300)}`),
  fails("closing-42", failure(302), "Brevo respondió 302: sin detalle"),
  seen("closing-43", outbox([email(1, "HELD"), email(2, "FAILED", { attempts: 5 }), email(3, "SENT", { sent_at: NOW_STORED })]), [now([])], [queued(1, "held"), queued(2, "failed"), queued(3, "sent")]),
  seen("closing-44", pending(41), [now(toAccounts(...numbered(40, (id) => id)), { nextWake: A_MINUTE_LATER })], numbered(41, (id) => queued(id, id <= 40 ? "sent" : "pending", { attempts: 0 }))),
  seen("closing-45", pending(41), [now(toAccounts(...numbered(40, (id) => id))), { at: A_MINUTE_LATER, settings: NO_COPY, sends: toAccounts(41), nextWake: null }].map((wake, index) => (index ? wake : { ...wake, nextWake: A_MINUTE_LATER })), numbered(41, (id) => queued(id, "sent"))),
  seen("closing-46", outbox([...sentTimes(299, "2026-11-15 00:00:00.000000"), email(300, "PENDING", { account_id: null }), email(301, "PENDING", { account_id: null })]), [now(toAccounts(300), { nextWake: MIDNIGHT })], numbered(301, (id) => queued(id, id === 301 ? "pending" : "sent"))),
  seen("closing-47", outbox([...sentTimes(300), email(301, "PENDING", { account_id: null })]), [now([], { nextWake: MIDNIGHT }), { at: MIDNIGHT, settings: NO_COPY, sends: toAccounts(301), nextWake: null }], numbered(301, (id) => queued(id, "sent"))),
  seen("closing-48", outbox([...sentTimes(300, "2026-11-14 23:59:59.999000"), email(301, "PENDING", { account_id: null })]), [now(toAccounts(301))], numbered(301, (id) => queued(id, "sent"))),
  seen("closing-49", outbox([...sentTimes(150), ...numbered(150, (id) => email(150 + id, "SENT", { tournament_id: 2, account_id: null, sent_at: NOW_STORED })), email(301, "PENDING", { account_id: null })]), [now([], { nextWake: MIDNIGHT })], [...numbered(150, () => ({ status: "sent" })), queued(301, "pending")]),
  seen("closing-50", pending(1), [now([{ sender: { email: "avisos@torneo.example" } }], { settings: { ...NO_COPY, MAIL_FROM: "avisos@torneo.example" } })], [queued(1, "sent")]),
  seen("closing-51", pending(1, { attempts: 4 }), [now(toAccounts(1), { settings: { ...NO_COPY, ALERTS_URL: null }, answers: failure(400, "no") })], [queued(1, "failed")]),
  seen("closing-52", pending(1), [now([], { settings: { ...NO_COPY, ...NO_KEY_SET } })], [queued(1, "pending", { attempts: 0 })]),
  seen("closing-53", outbox([email(2, "PENDING"), email(1, "PENDING", { tournament_id: 2 }), email(3, "PENDING", { account_id: 1, to_email: "correo-de-antes@familia.example" })]), [now([...toAccounts(1, 2), to("correo-de-antes@familia.example", "Texto 3")])], [{ id: 2 }, { id: 3, status: "sent" }]),
];

export const closingEmails = [...listing, ...retrying, ...scheduling, ...writing, ...sending];
