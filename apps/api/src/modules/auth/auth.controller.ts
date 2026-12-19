import { Elysia, t } from "elysia";
import { toPublicUser, userEmail } from "../users/users.service";
import { changePassword, currentUser, login } from "./auth.service";
import {
  CODE_LENGTH,
  requestPasswordReset,
  resetPassword,
  verifyResetCode,
} from "./password-reset.service";
import { newPassword } from "./passwords";

const code = t.String({ pattern: `^[0-9]{${CODE_LENGTH}}$`, description: "Code sent by email" });
const password = t.String({ maxLength: 128 });

export const authController = new Elysia({ prefix: "/auth", tags: ["auth"] })
  .post("/login", ({ body }) => login(body), {
    body: t.Object({ email: userEmail, password }),
    detail: {
      summary: "Exchange an email and password for a JWT",
      description: "When user.mustChangePassword is true, call /auth/change-password first.",
      security: [],
    },
  })
  .get("/me", ({ request }) => toPublicUser(currentUser(request)), {
    detail: { summary: "Account of the current token" },
  })
  .post("/change-password", ({ body, request }) => changePassword(currentUser(request).id, body), {
    body: t.Object({ currentPassword: password, newPassword }),
    detail: { summary: "Change my password: logs out other sessions, returns a new JWT" },
  })
  .post("/forgot-password", ({ body, status }) => status(202, requestPasswordReset(body.email)), {
    body: t.Object({ email: userEmail }),
    detail: { summary: "1. Send a reset code by email (at most one per minute)", security: [] },
  })
  .post("/forgot-password/verify", ({ body }) => verifyResetCode(body), {
    body: t.Object({ email: userEmail, code }),
    detail: { summary: "2. Check the code (5 tries, valid 15 minutes)", security: [] },
  })
  .post("/reset-password", ({ body }) => resetPassword(body), {
    body: t.Object({ email: userEmail, code, newPassword }),
    detail: { summary: "3. Set a new password with the code", security: [] },
  });
