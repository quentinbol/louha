import { errors, jwtVerify, SignJWT } from "jose";
import { badRequest, HttpError, unauthorized } from "../../common/http-error";
import { env } from "../../config/env";
import { AppDataSource } from "../../database/data-source";
import { User } from "../../database/entities";
import { normalizeEmail, toPublicUser } from "../users/users.service";
import { hashPassword } from "./passwords";

const ALGORITHM = "HS256";
const ISSUER = "louha-api";
const secret = new TextEncoder().encode(env.JWT_SECRET);

const users = () => AppDataSource.getRepository(User);

/** Verified when the email is unknown, so both login failures take the same time. */
const dummyHash = hashPassword(crypto.randomUUID());

const createSession = async (user: User) => {
  const expiresAt = new Date((Math.floor(Date.now() / 1000) + env.JWT_TTL_SECONDS) * 1000);
  const token = await new SignJWT({ version: user.tokenVersion })
    .setProtectedHeader({ alg: ALGORITHM })
    .setIssuer(ISSUER)
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(secret);
  return { token, expiresAt, user: toPublicUser(user) };
};

const findWithPassword = (where: { email: string } | { id: string }) =>
  users().createQueryBuilder("user").addSelect("user.passwordHash").where(where).getOne();

export const login = async (input: { email: string; password: string }) => {
  const user = await findWithPassword({ email: normalizeEmail(input.email) });
  const valid = await Bun.password.verify(input.password, user?.passwordHash ?? (await dummyHash));
  if (!user || !valid) throw unauthorized("Invalid email or password");
  return createSession(user);
};

/** Also logs out every other session, and returns a token for the current one. */
export const changePassword = async (
  userId: string,
  input: { currentPassword: string; newPassword: string },
) => {
  const user = await findWithPassword({ id: userId });
  if (!user || !(await Bun.password.verify(input.currentPassword, user.passwordHash))) {
    throw new HttpError(403, "Current password is incorrect");
  }
  if (input.newPassword === input.currentPassword) {
    throw badRequest("The new password must be different");
  }
  user.passwordHash = await hashPassword(input.newPassword);
  user.mustChangePassword = false;
  user.tokenVersion += 1;
  return createSession(await users().save(user));
};

/** Account of each authenticated request, set by the auth guard. */
const requestUsers = new WeakMap<Request, User>();

/**
 * Checks the `Authorization: Bearer <jwt>` header and loads the account, or throws a 401. The
 * account is read on every request: deleting it or changing its password takes effect at once.
 */
export const authenticate = async (request: Request): Promise<User> => {
  const token = request.headers.get("authorization")?.match(/^Bearer +(\S+)$/i)?.[1];
  if (!token) throw unauthorized("Missing bearer token");

  const { payload } = await jwtVerify(token, secret, {
    algorithms: [ALGORITHM],
    issuer: ISSUER,
    requiredClaims: ["sub", "exp", "version"],
  }).catch((error) => {
    throw unauthorized(error instanceof errors.JWTExpired ? "Token expired" : "Invalid token");
  });

  const user = await users().findOneBy({ id: payload.sub as string });
  if (!user || user.tokenVersion !== payload.version) throw unauthorized("Invalid token");
  requestUsers.set(request, user);
  return user;
};

/** `beforeHandle` hook of the routes reserved to admins. */
export const requireAdmin = ({ request }: { request: Request }) => {
  if (currentUser(request).role !== "admin") throw new HttpError(403, "Admins only");
};

/** Account behind a request that went through the auth guard. */
export const currentUser = (request: Request): User => {
  const user = requestUsers.get(request);
  if (!user) throw unauthorized();
  return user;
};
