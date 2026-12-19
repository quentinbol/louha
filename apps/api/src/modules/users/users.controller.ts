import { Elysia, t } from "elysia";
import { HttpError } from "../../common/http-error";
import { currentUser } from "../auth/auth.service";
import { createUser, deleteUser, getUser, listUsers, updateUser, userEmail } from "./users.service";

const name = t.String({ minLength: 1, maxLength: 100 });
const role = t.Union([t.Literal("admin"), t.Literal("member")], {
  description: "admin = can manage the accounts (default: member)",
});
const params = t.Object({ id: t.String({ format: "uuid" }) });

/** Accounts of the team, managed by the admins (the CEO). */
export const usersController = new Elysia({ prefix: "/users", tags: ["users"] })
  .onBeforeHandle(({ request }) => {
    if (currentUser(request).role !== "admin") throw new HttpError(403, "Admins only");
  })
  .get("/", async () => ({ data: await listUsers() }), {
    detail: { summary: "List the accounts" },
  })
  .get("/:id", async ({ params }) => ({ data: await getUser(params.id) }), {
    params,
    detail: { summary: "Get one account" },
  })
  .post(
    "/",
    async ({ body, status }) => {
      const { user, temporaryPassword } = await createUser(body);
      return status(201, { data: user, temporaryPassword });
    },
    {
      body: t.Object({ email: userEmail, name, role: t.Optional(role) }),
      detail: {
        summary: "Create an account",
        description:
          "Returns a temporary password, shown only once. It must be changed at first login.",
      },
    },
  )
  .patch(
    "/:id",
    async ({ params, body, request }) => ({
      data: await updateUser(currentUser(request).id, params.id, body),
    }),
    {
      params,
      body: t.Object({
        email: t.Optional(userEmail),
        name: t.Optional(name),
        role: t.Optional(role),
      }),
      detail: { summary: "Update an account" },
    },
  )
  .delete(
    "/:id",
    async ({ params, request, status }) => {
      await deleteUser(currentUser(request).id, params.id);
      return status(204, null);
    },
    { params, detail: { summary: "Delete an account: its sessions stop working at once" } },
  );
