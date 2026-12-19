import { createHash, timingSafeEqual } from "node:crypto";
import { errors, jwtVerify, SignJWT } from "jose";
import { HttpError, unauthorized } from "../../common/http-error";
import { env, isProduction } from "../../config/env";
import { AppDataSource } from "../../database/data-source";
import { User } from "../../database/entities";

const ALGORITHM = "HS256";
const ISSUER = "louha-api";
const secret = new TextEncoder().encode(env.JWT_SECRET);

const users = () => AppDataSource.getRepository(User);
const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** Verified when the email is unknown, so both login failures take the same time. */
const dummyHash = Bun.password.hash(crypto.randomUUID());

const toPublicUser = ({ id, email, name, createdAt }: User) => ({ id, email, name, createdAt });

const createSession = async (user: User) => {
  const expiresAt = new Date((Math.floor(Date.now() / 1000) + env.JWT_TTL_SECONDS) * 1000);
  const token = await new SignJWT()
    .setProtectedHeader({ alg: ALGORITHM })
    .setIssuer(ISSUER)
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(secret);
  return { token, expiresAt, user: toPublicUser(user) };
};

const sha256 = (value: string) => createHash("sha256").update(value).digest();

/** Open in development; in production an invite code is mandatory. */
const checkSignupCode = (code: string | undefined) => {
  if (!env.SIGNUP_CODE) {
    if (isProduction) throw new HttpError(403, "Signup is disabled");
    return;
  }
  if (!timingSafeEqual(sha256(code ?? ""), sha256(env.SIGNUP_CODE))) {
    throw new HttpError(403, "Invalid signup code");
  }
};

export const signup = async (input: {
  email: string;
  password: string;
  name: string;
  code?: string;
}) => {
  checkSignupCode(input.code);
  const email = normalizeEmail(input.email);
  if (await users().existsBy({ email })) throw new HttpError(409, "Email already registered");

  const passwordHash = await Bun.password.hash(input.password);
  const user = await users().save(users().create({ email, passwordHash, name: input.name }));
  return createSession(user);
};

export const login = async (input: { email: string; password: string }) => {
  const user = await users().findOne({
    where: { email: normalizeEmail(input.email) },
    select: { id: true, email: true, name: true, createdAt: true, passwordHash: true },
  });
  const valid = await Bun.password.verify(input.password, user?.passwordHash ?? (await dummyHash));
  if (!user || !valid) throw unauthorized("Invalid email or password");
  return createSession(user);
};

/** Returns the user id carried by the `Authorization: Bearer <jwt>` header, or throws a 401. */
export const authenticate = async (request: Request): Promise<string> => {
  const token = request.headers.get("authorization")?.match(/^Bearer +(\S+)$/i)?.[1];
  if (!token) throw unauthorized("Missing bearer token");
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: [ALGORITHM],
      issuer: ISSUER,
      requiredClaims: ["sub", "exp"],
    });
    return payload.sub as string;
  } catch (error) {
    throw unauthorized(error instanceof errors.JWTExpired ? "Token expired" : "Invalid token");
  }
};

export const getCurrentUser = async (request: Request) => {
  const user = await users().findOneBy({ id: await authenticate(request) });
  if (!user) throw unauthorized("Invalid token");
  return toPublicUser(user);
};
