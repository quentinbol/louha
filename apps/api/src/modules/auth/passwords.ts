import { randomInt } from "node:crypto";
import { t } from "elysia";

export const newPassword = t.String({ minLength: 8, maxLength: 128 });

export const hashPassword = (password: string) => Bun.password.hash(password);

/** No look-alike characters (0/O, 1/l/I): it may be read aloud or copied by hand. */
const ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** e.g. "x7Kp-Rm4w-Tq9d-Hn3v" */
export const generateTemporaryPassword = () =>
  Array.from({ length: 4 }, () =>
    Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join(""),
  ).join("-");
