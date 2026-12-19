import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import { AiConversation } from "./ai-conversation.entity";
import { AiMessage } from "./ai-message.entity";
import { BaseEntity } from "./base.entity";
import { Client } from "./client.entity";
import { Contract } from "./contract.entity";
import { Email } from "./email.entity";

/** envoi = being sent right now. An email sent also has its row in `emails`, with the same id. */
export type OutgoingEmailStatus = "brouillon" | "programme" | "envoi" | "envoye" | "echec";

/**
 * Email the assistant drafted in a chat answer, as the user edited it: draft, scheduled or sent.
 * One row per draft shown, so the same one can never leave twice.
 */
@Entity("outgoing_emails")
@Index(["messageId", "position"], { unique: true })
@Index(["status", "sendAt"])
export class OutgoingEmail extends BaseEntity {
  @Index()
  @Column({ type: "uuid" })
  conversationId: string;

  @ManyToOne(() => AiConversation, { onDelete: "CASCADE" })
  @JoinColumn({ name: "conversation_id" })
  conversation?: Relation<AiConversation>;

  /** The answer the draft is in. */
  @Column({ type: "uuid" })
  messageId: string;

  @ManyToOne(() => AiMessage, { onDelete: "CASCADE" })
  @JoinColumn({ name: "message_id" })
  message?: Relation<AiMessage>;

  /** Which draft of that answer: where its block starts in the text. */
  @Column({ type: "integer" })
  position: number;

  @Column({ type: "varchar", length: 10, default: "brouillon" })
  status: OutgoingEmailStatus;

  @Column({ type: "text", array: true, default: () => "'{}'" })
  toAddresses: string[];

  @Column({ type: "text", array: true, default: () => "'{}'" })
  ccAddresses: string[];

  @Column({ type: "varchar", length: 300, default: "" })
  subject: string;

  @Column({ type: "text", default: "" })
  body: string;

  @Column({ type: "uuid", nullable: true })
  clientId: string | null;

  @ManyToOne(() => Client, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "client_id" })
  client?: Relation<Client> | null;

  @Column({ type: "uuid", nullable: true })
  contractId: string | null;

  @ManyToOne(() => Contract, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "contract_id" })
  contract?: Relation<Contract> | null;

  /** The email it answers. */
  @Column({ type: "uuid", nullable: true })
  replyToEmailId: string | null;

  @ManyToOne(() => Email, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "reply_to_email_id" })
  replyToEmail?: Relation<Email> | null;

  /** Scheduled: when it leaves. */
  @Column({ type: "timestamptz", nullable: true })
  sendAt: Date | null;

  @Column({ type: "timestamptz", nullable: true })
  sentAt: Date | null;

  /** Why the last attempt failed. */
  @Column({ type: "text", nullable: true })
  error: string | null;
}
