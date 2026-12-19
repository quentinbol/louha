import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { badRequest, HttpError } from "../../common/http-error";
import { env } from "../../config/env";
import { AppDataSource } from "../../database/data-source";
import { PasswordReset, User } from "../../database/entities";
import { resend } from "../inbound/inbound.service";
import { normalizeEmail } from "../users/users.service";
import { hashPassword } from "./passwords";

/**
 * Forgot password: a code is sent by email, then exchanged for a new password.
 * The code goes straight through Resend: `sendEmail` would store it in the shared inbox.
 */

export const CODE_LENGTH = 8;
const CODE_TTL_MINUTES = 15;
const RESEND_DELAY_SECONDS = 60;
const MAX_ATTEMPTS = 5;

const hashCode = (userId: string, code: string) =>
  createHmac("sha256", env.JWT_SECRET).update(`password-reset:${userId}:${code}`).digest("hex");

const invalidCode = () => badRequest("Invalid or expired code");

const sendCode = async (rawEmail: string) => {
  const user = await AppDataSource.getRepository(User).findOneBy({
    email: normalizeEmail(rawEmail),
  });
  if (!user) return;

  const code = String(randomInt(10 ** CODE_LENGTH)).padStart(CODE_LENGTH, "0");
  // Replaces the previous code, unless it was sent less than a minute ago.
  const saved = await AppDataSource.query(
    `INSERT INTO password_resets (user_id, code_hash, attempts, sent_at, expires_at)
     VALUES ($1, $2, 0, now(), now() + make_interval(mins => $3))
     ON CONFLICT (user_id) DO UPDATE
       SET code_hash = EXCLUDED.code_hash, attempts = 0,
           sent_at = EXCLUDED.sent_at, expires_at = EXCLUDED.expires_at
       WHERE password_resets.sent_at <= now() - make_interval(secs => $4)
     RETURNING user_id`,
    [user.id, hashCode(user.id, code), CODE_TTL_MINUTES, RESEND_DELAY_SECONDS],
  );
  if (saved.length === 0) return;

  const { error } = (await resend?.emails.send({
    from: env.EMAIL_FROM,
    to: [user.email],
    subject: "Réinitialisation de votre mot de passe Louha",
    text: `Bonjour ${user.name},\n\nVotre code pour choisir un nouveau mot de passe est : ${code}\n\nIl est valable ${CODE_TTL_MINUTES} minutes. Si vous n'avez rien demandé, ignorez cet email : votre mot de passe ne change pas.\n\nLouha`,
  })) ?? { error: null };
  if (error) throw new Error(error.message);
};

/** Answers the same thing, at the same speed, whether the account exists or not. */
export const requestPasswordReset = (email: string) => {
  if (!resend) throw new HttpError(503, "Email sending is not configured (RESEND_API_KEY)");
  sendCode(email).catch((error) => console.error("Password reset email failed:", error));
  return { message: "If this account exists, a code has been sent by email" };
};

/** Every try counts, and is counted before the comparison so parallel guesses cannot cheat. */
const checkCode = async (email: string, code: string) => {
  const user = await AppDataSource.getRepository(User).findOneBy({ email: normalizeEmail(email) });
  if (!user) throw invalidCode();
  const { raw } = await AppDataSource.createQueryBuilder()
    .update(PasswordReset)
    .set({ attempts: () => "attempts + 1" })
    .where("user_id = :id AND attempts < :max AND expires_at > now()", {
      id: user.id,
      max: MAX_ATTEMPTS,
    })
    .returning("code_hash")
    .execute();
  const codeHash = hashCode(user.id, code);
  const expected: string | undefined = raw[0]?.code_hash;
  if (!expected || !timingSafeEqual(Buffer.from(expected), Buffer.from(codeHash))) {
    throw invalidCode();
  }
  return { user, codeHash };
};

/** Lets the app check the code before asking for the new password. Does not use it up. */
export const verifyResetCode = async (input: { email: string; code: string }) => {
  await checkCode(input.email, input.code);
  return { valid: true };
};

/** Uses the code, sets the password and logs out every session. */
export const resetPassword = async (input: {
  email: string;
  code: string;
  newPassword: string;
}) => {
  const { user, codeHash } = await checkCode(input.email, input.code);
  const passwordHash = await hashPassword(input.newPassword);
  await AppDataSource.transaction(async (manager) => {
    const used = await manager.delete(PasswordReset, { userId: user.id, codeHash });
    if (!used.affected) throw invalidCode();
    await manager.update(User, user.id, {
      passwordHash,
      mustChangePassword: false,
      tokenVersion: () => "token_version + 1",
    });
  });
  return { message: "Password changed" };
};
