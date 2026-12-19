import type { MailValues } from "@/lib/domain/mail-template";
import { baseApi } from "./base-api";
import type { One } from "./types";

export interface MailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export type MailTemplateText = Pick<MailTemplate, "name" | "subject" | "body">;

export interface MailVariable {
  name: string;
  label: string;
  example: string;
}

const data = <T>(response: One<T>) => response.data;

/** Email templates the team writes for any case (/mail-templates). */
export const mailTemplatesApi = baseApi
  .enhanceEndpoints({ addTagTypes: ["MailTemplate"] })
  .injectEndpoints({
    endpoints: (build) => ({
      listMailTemplates: build.query<MailTemplate[], void>({
        query: () => "/mail-templates",
        transformResponse: data<MailTemplate[]>,
        providesTags: ["MailTemplate"],
      }),
      getMailVariables: build.query<MailVariable[], void>({
        query: () => "/mail-templates/variables",
        transformResponse: data<MailVariable[]>,
      }),
      /** Every variable's value for one contract, by reference. */
      /** With a proposal, new_plan and new_price are the proposal's plan and price. */
      getMailValues: build.query<MailValues, { contract: string; proposal?: string }>({
        query: ({ contract, proposal }) => ({
          url: "/mail-templates/values",
          params: proposal ? { contract, proposal } : { contract },
        }),
        transformResponse: data<MailValues>,
      }),
      /** Creates the template when there is no id, updates it otherwise. */
      saveMailTemplate: build.mutation<MailTemplate, { id?: string; text: MailTemplateText }>({
        query: ({ id, text }) =>
          id
            ? { url: `/mail-templates/${encodeURIComponent(id)}`, method: "PATCH", body: text }
            : { url: "/mail-templates", method: "POST", body: text },
        transformResponse: data<MailTemplate>,
        invalidatesTags: ["MailTemplate"],
      }),
      deleteMailTemplate: build.mutation<void, string>({
        query: (id) => ({ url: `/mail-templates/${encodeURIComponent(id)}`, method: "DELETE" }),
        invalidatesTags: ["MailTemplate"],
      }),
    }),
  });

export const {
  useListMailTemplatesQuery,
  useGetMailVariablesQuery,
  useGetMailValuesQuery,
  useSaveMailTemplateMutation,
  useDeleteMailTemplateMutation,
} = mailTemplatesApi;

/** Why the API refused a template, in French. */
export const mailTemplateError = (error: unknown) => {
  const message = String((error as { data?: { error?: unknown } } | undefined)?.data?.error);
  const unknown = message.match(/^Unknown variable "(.+)"$/);
  if (unknown) return `Variable inconnue : ${unknown[1]}. Choisissez une variable de la liste.`;
  if (message.startsWith("Invalid variable"))
    return "Variable mal écrite : écrivez-la comme {{ client_name }}.";
  return "L'enregistrement a échoué. Réessayez.";
};
