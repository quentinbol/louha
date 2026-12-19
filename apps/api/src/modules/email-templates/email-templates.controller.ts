import { Elysia, t } from "elysia";
import { EMAIL_TEMPLATE_TYPES } from "../../database/enums";
import { currentUser, requireAdmin } from "../auth/auth.service";
import {
  getTemplate,
  listTemplates,
  renderEmail,
  resetTemplate,
  saveTemplate,
} from "./email-templates.service";

const params = t.Object({ type: t.Union(EMAIL_TEMPLATE_TYPES.map((type) => t.Literal(type))) });
const subject = t.String({ minLength: 1, maxLength: 300, pattern: "^[^\\r\\n]*$" });
const body = t.String({ minLength: 1, maxLength: 50_000 });

/** Texts of the emails sent to clients. Everyone can read and preview, admins can edit. */
export const emailTemplatesController = new Elysia({
  prefix: "/email-templates",
  tags: ["email-templates"],
})
  .get("/", async () => ({ data: await listTemplates() }), {
    detail: { summary: "List the templates with the variables each one accepts" },
  })
  .get("/:type", async ({ params }) => ({ data: await getTemplate(params.type) }), {
    params,
    detail: { summary: "Get one template" },
  })
  .put("/:type", async ({ params, body }) => ({ data: await saveTemplate(params.type, body) }), {
    beforeHandle: requireAdmin,
    params,
    body: t.Object({ subject, body }),
    detail: {
      summary: "Save the subject and body (admin)",
      description: "Variables are written {{ client_name }}. Unknown ones are refused.",
    },
  })
  .delete("/:type", async ({ params }) => ({ data: await resetTemplate(params.type) }), {
    beforeHandle: requireAdmin,
    params,
    detail: { summary: "Go back to the default text (admin)" },
  })
  .post(
    "/:type/preview",
    async ({ params, body, request }) => {
      const { contract, ...draft } = body;
      const context = { contract, senderName: currentUser(request).name };
      return { data: await renderEmail(params.type, context, draft) };
    },
    {
      params,
      body: t.Object({
        contract: t.String({ description: "UUID or reference (CT-IDF-0751)" }),
        subject: t.Optional(subject),
        body: t.Optional(body),
      }),
      detail: {
        summary: "Fill a template with a real contract, without sending anything",
        description: "Give subject and/or body to preview a text before saving it.",
      },
    },
  );
