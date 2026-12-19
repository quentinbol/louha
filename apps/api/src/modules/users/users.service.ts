import { t } from "elysia";
import { badRequest, HttpError, notFound } from "../../common/http-error";
import { AppDataSource } from "../../database/data-source";
import { User } from "../../database/entities";
import type { UserRole } from "../../database/enums";
import { generateTemporaryPassword, hashPassword } from "../auth/passwords";

export const userEmail = t.String({ format: "email", maxLength: 254 });

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export const toPublicUser = (user: User) => ({
  id: user.id,
  email: user.email,
  name: user.name,
  role: user.role,
  mustChangePassword: user.mustChangePassword,
  createdAt: user.createdAt,
});

const users = () => AppDataSource.getRepository(User);

const findUser = async (id: string) => {
  const user = await users().findOneBy({ id });
  if (!user) throw notFound();
  return user;
};

export const listUsers = async () =>
  (await users().find({ order: { name: "ASC", id: "ASC" } })).map(toPublicUser);

export const getUser = async (id: string) => toPublicUser(await findUser(id));

/** The temporary password is only available here: the database keeps its hash. */
export const createUser = async (input: { email: string; name: string; role?: UserRole }) => {
  const email = normalizeEmail(input.email);
  // The unique index would refuse it too, but the failed query is logged with the password hash.
  if (await users().existsBy({ email })) throw new HttpError(409, "Email already registered");

  const temporaryPassword = generateTemporaryPassword();
  const user = await users().save(
    users().create({
      email,
      name: input.name,
      role: input.role ?? "member",
      passwordHash: await hashPassword(temporaryPassword),
      mustChangePassword: true,
    }),
  );
  return { user: toPublicUser(user), temporaryPassword };
};

/** Admins cannot demote or delete themselves, so there is always one left. */
export const updateUser = async (
  adminId: string,
  id: string,
  input: { email?: string; name?: string; role?: UserRole },
) => {
  const user = await findUser(id);
  if (id === adminId && input.role && input.role !== user.role) {
    throw badRequest("You cannot change your own role");
  }
  if (input.email !== undefined) user.email = normalizeEmail(input.email);
  if (input.name !== undefined) user.name = input.name;
  if (input.role !== undefined) user.role = input.role;
  return toPublicUser(await users().save(user));
};

export const deleteUser = async (adminId: string, id: string) => {
  if (id === adminId) throw badRequest("You cannot delete your own account");
  const { affected } = await users().delete(id);
  if (!affected) throw notFound();
};
