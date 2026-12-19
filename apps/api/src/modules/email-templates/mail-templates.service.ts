import { notFound } from "../../common/http-error";
import { AppDataSource } from "../../database/data-source";
import { MailTemplate, Proposal } from "../../database/entities";
import { renewalTemplate } from "./renewal.template";
import { checkTemplate } from "./template.engine";

// Free templates share the renewal email's variables: all of them describe one contract.
const ALLOWED = Object.keys(renewalTemplate.variables);

const templates = () => AppDataSource.getRepository(MailTemplate);

interface TemplateText {
  name: string;
  subject: string;
  body: string;
}

const check = ({ subject, body }: Partial<TemplateText>) => {
  for (const text of [subject, body]) if (text !== undefined) checkTemplate(text, ALLOWED);
};

const orNotFound = async (id: string) => {
  const template = await templates().findOneBy({ id });
  if (!template) throw notFound("Template not found");
  return template;
};

export const mailVariables = () =>
  Object.entries(renewalTemplate.variables).map(([name, info]) => ({ name, ...info }));

/**
 * Every variable's value for one contract (null: no value), to fill templates in the app.
 * With a proposal, new_plan and new_price are its plan and price, as in the email sent from it.
 */
export const mailValues = async (contract: string, senderName: string, proposalId?: string) => {
  const proposal = proposalId
    ? await AppDataSource.getRepository(Proposal).findOneBy({ id: proposalId })
    : undefined;
  if (proposal === null) throw notFound("Proposal not found");
  return renewalTemplate.resolve({ contract, senderName, proposal });
};

export const listMailTemplates = () => templates().find({ order: { createdAt: "ASC" } });

export const getMailTemplate = orNotFound;

export const createMailTemplate = (text: TemplateText) => {
  check(text);
  return templates().save(templates().create(text));
};

export const updateMailTemplate = async (id: string, changes: Partial<TemplateText>) => {
  check(changes);
  const template = await orNotFound(id);
  return templates().save(Object.assign(template, changes));
};

export const deleteMailTemplate = async (id: string) => {
  await templates().remove(await orNotFound(id));
};
