/**
 * Creates the first account of a company (the CEO), who then creates the others from the app.
 *
 * Usage: bun run user:create-admin <email> <name>
 * Prints a temporary password, to be changed at first login. An existing account is made admin
 * and keeps its password.
 */
import { AppDataSource } from "../src/database/data-source";
import { User } from "../src/database/entities";
import { createUser, normalizeEmail } from "../src/modules/users/users.service";

const [email, ...nameParts] = process.argv.slice(2);
const name = nameParts.join(" ").trim();
if (!email?.includes("@") || !name) {
  console.error("Usage: bun run user:create-admin <email> <name>");
  process.exit(1);
}

AppDataSource.setOptions({ logging: ["error"] });
await AppDataSource.initialize();
try {
  const { affected } = await AppDataSource.getRepository(User).update(
    { email: normalizeEmail(email) },
    { role: "admin" },
  );
  if (affected) {
    console.log(`${normalizeEmail(email)} already had an account: it is now admin.`);
  } else {
    const { user, temporaryPassword } = await createUser({ email, name, role: "admin" });
    console.log(`Admin created: ${user.email}\nTemporary password: ${temporaryPassword}`);
  }
} finally {
  await AppDataSource.destroy();
}
