import { IsNull } from "typeorm";
import { HttpError, notFound } from "../../common/http-error";
import { AppDataSource } from "../../database/data-source";
import { AiConversation, AiMessage } from "../../database/entities";
import { chat } from "./ai.service";

/** Older messages stay in the history but are no longer sent to Claude. Even: question + answer. */
const MAX_CONTEXT_MESSAGES = 40;
const TITLE_LENGTH = 80;

/** Whose history it is: an account and, for the app (no login, one account), a browser. */
export interface Owner {
  userId: string;
  visitorId: string | null;
}

const ownedBy = ({ userId, visitorId }: Owner) => ({ userId, visitorId: visitorId ?? IsNull() });

const conversations = () => AppDataSource.getRepository(AiConversation);
const messages = () => AppDataSource.getRepository(AiMessage);

const toPublicConversation = ({ id, title, createdAt, lastMessageAt }: AiConversation) => ({
  id,
  title,
  createdAt,
  lastMessageAt,
});

const toPublicMessage = ({ id, role, content, toolCalls, createdAt }: AiMessage) => ({
  id,
  role,
  content,
  toolCalls: toolCalls ?? [],
  createdAt,
});

/** Someone else's conversation answers 404, like one that does not exist. */
const findOwn = async (owner: Owner, id: string) => {
  const conversation = await conversations().findOneBy({ id, ...ownedBy(owner) });
  if (!conversation) throw notFound("Conversation not found");
  return conversation;
};

const titleFrom = (message: string) => {
  const line = message.replace(/\s+/g, " ").trim();
  return line.length > TITLE_LENGTH ? `${line.slice(0, TITLE_LENGTH - 1).trimEnd()}…` : line;
};

export const listConversations = async (owner: Owner, page: number, limit: number) => {
  const [data, total] = await conversations().findAndCount({
    where: ownedBy(owner),
    order: { lastMessageAt: "DESC", id: "ASC" },
    skip: (page - 1) * limit,
    take: limit,
  });
  return {
    data: data.map(toPublicConversation),
    meta: { total, page, limit, pages: Math.ceil(total / limit) },
  };
};

export const getConversation = async (owner: Owner, id: string) => {
  const conversation = await findOwn(owner, id);
  const history = await messages().find({
    where: { conversationId: id },
    order: { position: "ASC" },
  });
  return { ...toPublicConversation(conversation), messages: history.map(toPublicMessage) };
};

/**
 * Asks Claude, in a saved conversation or in a new one when `id` is missing. The question and the
 * answer are saved together once Claude has answered: after an error, the same question can simply
 * be sent again.
 */
export const sendMessage = async (owner: Owner, content: string, id?: string) => {
  const existing = id ? await findOwn(owner, id) : null;
  const recent = existing
    ? await messages().find({
        where: { conversationId: existing.id },
        order: { position: "DESC" },
        take: MAX_CONTEXT_MESSAGES,
      })
    : [];
  const position = (recent[0]?.position ?? -1) + 1;
  const context = recent.reverse().map((message) => ({
    role: message.role,
    content: message.content,
  }));

  const sentAt = new Date();
  const { text, toolCalls, truncated } = await chat([...context, { role: "user", content }]);
  // Happens when the tool rounds run out. Claude also refuses empty messages in a history.
  if (!text.trim()) throw new HttpError(502, "AI did not finish its answer, try again");

  return AppDataSource.transaction(async (manager) => {
    const answeredAt = new Date();
    if (existing) {
      // Also locks the conversation until the end of the transaction.
      const { affected } = await manager.update(AiConversation, existing.id, {
        lastMessageAt: answeredAt,
      });
      if (!affected) throw notFound("Conversation not found"); // deleted while Claude was answering
      if (await manager.existsBy(AiMessage, { conversationId: existing.id, position })) {
        throw new HttpError(409, "Another message was sent in this conversation, try again");
      }
    }
    const conversation = existing
      ? { ...existing, lastMessageAt: answeredAt }
      : await manager.save(
          manager.create(AiConversation, {
            userId: owner.userId,
            visitorId: owner.visitorId,
            title: titleFrom(content),
            lastMessageAt: answeredAt,
          }),
        );

    const conversationId = conversation.id;
    const saved = await manager.save([
      manager.create(AiMessage, {
        conversationId,
        position,
        role: "user",
        content,
        createdAt: sentAt,
      }),
      manager.create(AiMessage, {
        conversationId,
        position: position + 1,
        role: "assistant",
        content: text,
        toolCalls,
        createdAt: answeredAt,
      }),
    ]);
    return {
      conversation: toPublicConversation(conversation),
      messages: saved.map(toPublicMessage),
      truncated,
    };
  });
};

export const renameConversation = async (owner: Owner, id: string, title: string) => {
  const conversation = await findOwn(owner, id);
  conversation.title = title.trim();
  return toPublicConversation(await conversations().save(conversation));
};

export const deleteConversation = async (owner: Owner, id: string) => {
  const { affected } = await conversations().delete({ id, ...ownedBy(owner) });
  if (!affected) throw notFound("Conversation not found");
};
