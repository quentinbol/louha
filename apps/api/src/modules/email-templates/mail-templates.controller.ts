import { Elysia, t } from "elysia";
import { currentUser } from "../auth/auth.service";
import {
  createMailTemplate,
  deleteMailTemplate,
  getMailTemplate,
  listMailTemplates,
  mailValues,
  mailVariables,
  updateMailTemplate,
} from "./mail-templates.service";

const params = t.Object({ id: t.String({ format: "uuid" }) });
const name = t.String({ minLength: 1, maxLength: 80 });
const subject = t.String({ minLength: 1, maxLength: 300, pattern: "^[^\\r\\n]*$" });
const body = t.String({ minLength: 1, maxLength: 50_000 });

/** Email templates the team writes for any case. Everyone signed in can read and edit them. */
export const mailTemplatesController = new Elysia({
  prefix: "/mail-templates",
  tags: ["mail-templates"],
})
  .get("/", async () => ({ data: await listMailTemplates() }), {
    detail: { summary: "List the templates, oldest first" },
  })
  .get("/variables", () => ({ data: mailVariables() }), {
    detail: { summary: "Variables a template may use, written {{ client_name }}" },
  })
  .get(
    "/values",
    async ({ query, request }) => ({
      data: await mailValues(query.contract, currentUser(request).name, query.proposal),
    }),
    {
      query: t.Object({
        contract: t.String({ minLength: 1, description: "UUID or reference (CT-IDF-0751)" }),
        proposal: t.Optional(
          t.String({
            format: "uuid",
            description: "Proposal whose plan and price fill new_plan and new_price",
          }),
        ),
      }),
      detail: {
        summary: "Value of every variable for one contract",
        description: "null when the contract has no value for it.",
      },
    },
  )
  .get("/:id", async ({ params }) => ({ data: await getMailTemplate(params.id) }), {
    params,
    detail: { summary: "Get one template" },
  })
  .post("/", async ({ body, status }) => status(201, { data: await createMailTemplate(body) }), {
    body: t.Object({ name, subject, body }),
    detail: {
      summary: "Create a template",
      description: "Unknown variables are refused: see GET /mail-templates/variables.",
    },
  })
  .patch(
    "/:id",
    async ({ params, body }) => ({ data: await updateMailTemplate(params.id, body) }),
    {
      params,
      body: t.Object({
        name: t.Optional(name),
        subject: t.Optional(subject),
        body: t.Optional(body),
      }),
      detail: { summary: "Update a template" },
    },
  )
  .delete(
    "/:id",
    async ({ params, status }) => {
      await deleteMailTemplate(params.id);
      return status(204, null);
    },
    { params, detail: { summary: "Delete a template" } },
  );
