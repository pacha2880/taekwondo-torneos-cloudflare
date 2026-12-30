import { randomBytes, scryptSync } from "node:crypto";

const MARK = "clave:";
const STORED_AS_THE_RULES_SAY = /^scrypt\$32768\$8\$3\$([A-Za-z0-9+/]{22}==)\$([A-Za-z0-9+/]{43}=)$/;
const ENOUGH_MEMORY = 64 * 1024 * 1024;

const cheapHashes = new Map<string, string>();
const alreadyVerified = new Set<string>();
const storedWithSalt = new Map<string, string>();

const isMarked = (value: unknown): value is string => typeof value === "string" && value.startsWith(MARK);

function cheapHashOf(marked: string) {
  const salt = randomBytes(16);
  const hash = cheapHashes.get(marked) ?? `scrypt$1024$8$1$${salt.toString("base64")}$${scryptSync(marked.slice(MARK.length), salt, 32, { N: 1024, r: 8, p: 1 }).toString("base64")}`;
  cheapHashes.set(marked, hash);
  return hash;
}

function isHashOf(marked: string, stored: string) {
  if (cheapHashes.get(marked) === stored || alreadyVerified.has(`${stored} ${marked}`)) return true;
  const [, salt, hash] = STORED_AS_THE_RULES_SAY.exec(stored) ?? [];
  if (!salt || !hash || (storedWithSalt.get(salt) ?? stored) !== stored) return false;
  storedWithSalt.set(salt, stored);
  const isRight = scryptSync(marked.slice(MARK.length), Buffer.from(salt, "base64"), 32, { N: 32768, r: 8, p: 3, maxmem: ENOUGH_MEMORY }).toString("base64") === hash;
  if (isRight) alreadyVerified.add(`${stored} ${marked}`);
  return isRight;
}

export const storedValue = (value: SqlStorageValue) => (isMarked(value) ? cheapHashOf(value) : value);

export const isExpectedValue = (expected: SqlStorageValue, received: SqlStorageValue) => expected === received || (isMarked(expected) && typeof received === "string" && isHashOf(expected, received));
