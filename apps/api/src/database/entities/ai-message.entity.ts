import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import { AiConversation } from "./ai-conversation.entity";
import { BaseEntity } from "./base.entity";

@Entity("ai_messages")
@Index(["conversationId", "position"], { unique: true })
export class AiMessage extends BaseEntity {
  @Column({ type: "uuid" })
  conversationId: string;

  @ManyToOne(() => AiConversation, { onDelete: "CASCADE" })
  @JoinColumn({ name: "conversation_id" })
  conversation?: Relation<AiConversation>;

  /** 0, 1, 2… Unique, so two questions sent at once cannot get mixed up. */
  @Column({ type: "integer" })
  position: number;

  @Column({ type: "varchar", length: 10 })
  role: "user" | "assistant";

  @Column({ type: "text" })
  content: string;

  /** Answers only: the data tools used, with their arguments. */
  @Column({ type: "jsonb", nullable: true })
  toolCalls: { name: string; input: unknown }[] | null;
}
