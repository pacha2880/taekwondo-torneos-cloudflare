import { readIdentity, requireSentToken } from "./access";
import type { Call } from "./api";
import { ATHLETE_COLUMNS, athleteNotFound, findAthlete, showAthletes, type StoredAthlete } from "./athletes";
import { findGoogleKeyName, readFamilyToken } from "./family_token";
import { Problem } from "./problems";
import { storedNow } from "./stored_values";
import { invalidToken } from "./tokens";

export type StoredAccount = { id: number; email: string; name: string | null; is_active: number };
type Family = { sub: string; email: string; name: string | null };

export const ACCOUNT_COLUMNS = "id, email, name, is_active";
const LONGEST_EMAIL = 254;
const LONGEST_NAME = 120;

export const CI_TAKEN_FOR_FAMILIES = "Ya existe un atleta con ese CI. Pídele al organizador que lo vincule a tu cuenta";

export const showAccount = ({ is_active, ...account }: StoredAccount) => ({ ...account, is_active: is_active === 1 });

const accountNotFound = () => new Problem(404, "Cuenta no encontrada");

const readName = (name: unknown) => (typeof name === "string" && name !== "" ? [...name].slice(0, LONGEST_NAME).join("") : null);

function requireVerifiedEmail(email: unknown, isVerified: unknown) {
  if (isVerified !== true || typeof email !== "string" || email === "" || [...email].length > LONGEST_EMAIL) throw new Problem(403, "Verifica tu correo para continuar");
  return email;
}

async function requireFamily(call: Call): Promise<Family> {
  const token = requireSentToken(call);
  const keyName = findGoogleKeyName(token);
  if (keyName === null) {
    await readIdentity(token, call.env.SECRET_KEY);
    throw new Problem(403, "Esta acción es solo para cuentas");
  }
  const { sub, email, email_verified, name } = await readFamilyToken(token, keyName, call);
  return { sub, email: requireVerifiedEmail(email, email_verified), name: readName(name) };
}

function saveFamily(sql: SqlStorage, { sub, email, name }: Family) {
  const saved = sql.exec<StoredAccount>(`SELECT ${ACCOUNT_COLUMNS} FROM accounts WHERE firebase_uid = ?`, sub).toArray()[0];
  if (!saved)
    return sql.exec<StoredAccount>(`INSERT INTO accounts (firebase_uid, email, name, is_active, created_at) VALUES (?, ?, ?, 1, ?) RETURNING ${ACCOUNT_COLUMNS}`, sub, email, name, storedNow()).one();
  if (saved.email !== email || saved.name !== name) sql.exec("UPDATE accounts SET email = ?, name = ? WHERE id = ?", email, name, saved.id);
  return { ...saved, email, name };
}

export async function requireAccount(call: Call) {
  const family = await requireFamily(call);
  const account = call.liveBoards.saveWhatIsNotShown(() => saveFamily(call.storage.sql, family));
  if (account.is_active !== 1) throw invalidToken();
  return account;
}

export function findAthleteOfAccount(sql: SqlStorage, athleteId: number, accountId: number) {
  const athlete = findAthlete(sql, athleteId);
  if (athlete.account_id !== accountId) throw athleteNotFound();
  return athlete;
}

export function saveWhetherActive(sql: SqlStorage, accountId: number, isActive: boolean) {
  const account = sql.exec<StoredAccount>(`UPDATE accounts SET is_active = ? WHERE id = ? RETURNING ${ACCOUNT_COLUMNS}`, Number(isActive), accountId).toArray()[0];
  if (!account) throw accountNotFound();
  return showAccount(account);
}

export function requireExistingAccount(sql: SqlStorage, accountId: number) {
  if (!sql.exec("SELECT id FROM accounts WHERE id = ?", accountId).toArray().length) throw accountNotFound();
}

export function saveAccountOfAthlete(sql: SqlStorage, athleteId: number, accountId: number | null) {
  const athletes = sql.exec<StoredAthlete>(`UPDATE athletes SET account_id = ? WHERE id = ? RETURNING ${ATHLETE_COLUMNS.join(", ")}`, accountId, athleteId).toArray();
  return showAthletes(sql, athletes)[0];
}
