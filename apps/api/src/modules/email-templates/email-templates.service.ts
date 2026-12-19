import { badRequest } from "../../common/http-error";
import { AppDataSource } from "../../database/data-source";
import { EmailTemplate } from "../../database/entities";
import { EMAIL_TEMPLATE_TYPES, type EmailTemplateType } from "../../database/enums";
import { type RenewalContext, renewalTemplate } from "./renewal.template";
import { checkTemplate, renderTemplate } from "./template.engine";

/** Built-in templates: label, variables and default text. Add new email types here. */
const DEFINITIONS = { renewal: renewalTemplate } satisfies Record<EmailTemplateType, unknown>;

const templates = () => AppDataSource.getRepository(EmailTemplate);

interface TemplateText {
  subject: string;
  body: string;
}

export const getTemplate = async (type: EmailTemplateType) => {
  const { label, variables, subject, body } = DEFINITIONS[type];
  const custom = await templates().findOneBy({ type });
  return {
    type,
    label,
    subject: custom?.subject ?? subject,
    body: custom?.body ?? body,
    isDefault: !custom,
    updatedAt: custom?.updatedAt ?? null,
    variables: Object.entries(variables).map(([name, info]) => ({ name, ...info })),
  };
};

export const listTemplates = () => Promise.all(EMAIL_TEMPLATE_TYPES.map(getTemplate));

const check = (type: EmailTemplateType, { subject, body }: TemplateText) => {
  if (!subject.trim() || !body.trim()) throw badRequest("Subject and body cannot be empty");
  const allowed = Object.keys(DEFINITIONS[type].variables);
  checkTemplate(subject, allowed);
  checkTemplate(body, allowed);
};

export const saveTemplate = async (type: EmailTemplateType, text: TemplateText) => {
  check(type, text);
  await templates().save({ type, subject: text.subject.trim(), body: text.body });
  return getTemplate(type);
};

/** Back to the built-in text. */
export const resetTemplate = async (type: EmailTemplateType) => {
  await templates().delete({ type });
  return getTemplate(type);
};

/** Subject and body ready to send. `draft` previews a text that is not saved yet. */
export const renderEmail = async (
  type: EmailTemplateType,
  context: RenewalContext,
  draft: Partial<TemplateText> = {},
) => {
  const saved = await getTemplate(type);
  const text = { subject: draft.subject ?? saved.subject, body: draft.body ?? saved.body };
  check(type, text);
  const values = await DEFINITIONS[type].resolve(context);
  const subject = renderTemplate(text.subject, values);
  const body = renderTemplate(text.body, values);
  return {
    subject: subject.text.replace(/\s+/g, " ").trim(),
    body: body.text,
    /** Variables without a value for this contract: the email cannot be sent as is. */
    missing: [...new Set([...subject.missing, ...body.missing])],
  };
};
