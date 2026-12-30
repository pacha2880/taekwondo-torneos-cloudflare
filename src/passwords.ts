import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const COST = 32768;
const BLOCK_SIZE = 8;
const PARALLELIZATION = 3;
const SALT_BYTES = 16;
const KEY_BYTES = 32;
const STORED_PASSWORD = /^scrypt\$(\d+)\$(\d+)\$(\d+)\$([A-Za-z0-9+/]{22}==)\$([A-Za-z0-9+/]{43}=)$/;

const deriveKey = (password: string, salt: Buffer, N: number, r: number, p: number) => scryptSync(password, salt, KEY_BYTES, { N, r, p, maxmem: 256 * N * r });

const storedForm = (salt: Buffer, key: Buffer) => `scrypt$${COST}$${BLOCK_SIZE}$${PARALLELIZATION}$${salt.toString("base64")}$${key.toString("base64")}`;

export const PASSWORD_OF_NOBODY = storedForm(Buffer.alloc(SALT_BYTES), Buffer.alloc(KEY_BYTES));

export function storedPassword(password: string) {
  const salt = randomBytes(SALT_BYTES);
  return storedForm(salt, deriveKey(password, salt, COST, BLOCK_SIZE, PARALLELIZATION));
}

export function isSamePassword(password: string, stored: string) {
  const [, cost, blockSize, parallelization, salt, key] = STORED_PASSWORD.exec(stored) ?? [];
  if (!salt || !key) return false;
  return timingSafeEqual(deriveKey(password, Buffer.from(salt, "base64"), Number(cost), Number(blockSize), Number(parallelization)), Buffer.from(key, "base64"));
}
