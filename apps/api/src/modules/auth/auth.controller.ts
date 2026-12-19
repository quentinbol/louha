import { Elysia, t } from "elysia";
import { getCurrentUser, login, signup } from "./auth.service";

const email = t.String({ format: "email", maxLength: 254 });

export const authController = new Elysia({ prefix: "/auth", tags: ["auth"] })
  .post("/signup", async ({ body, status }) => status(201, await signup(body)), {
    body: t.Object({
      email,
      password: t.String({ minLength: 8, maxLength: 128 }),
      name: t.String({ minLength: 1, maxLength: 100 }),
      code: t.Optional(t.String({ description: "Invite code (SIGNUP_CODE), if required" })),
    }),
    detail: { summary: "Create an account and return a JWT", security: [] },
  })
  .post("/login", ({ body }) => login(body), {
    body: t.Object({ email, password: t.String({ maxLength: 128 }) }),
    detail: { summary: "Exchange an email and password for a JWT", security: [] },
  })
  .get("/me", ({ request }) => getCurrentUser(request), {
    detail: { summary: "Account of the current token" },
  });
