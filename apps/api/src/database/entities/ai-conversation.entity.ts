import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import { BaseEntity } from "./base.entity";
import { User } from "./user.entity";

/** Saved chat with the assistant. Private to its user and visitor, deleted with the account. */
@Entity("ai_conversations")
@Index(["userId", "visitorId", "lastMessageAt"])
export class AiConversation extends BaseEntity {
  @Column({ type: "uuid" })
  userId: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user?: Relation<User>;

  /** Browser that started it: visitors of the app have no login and share one account. */
  @Column({ type: "uuid", nullable: true })
  visitorId: string | null;

  /** Start of the first message, until the user renames it. */
  @Column({ type: "varchar", length: 120 })
  title: string;

  @Column({ type: "timestamptz" })
  lastMessageAt: Date;

  /** The automation that started it, null for a chat the user started. Kept once it is deleted. */
  @Column({ type: "uuid", nullable: true })
  automationId: string | null;

  /** Started by an automation and not opened yet: the app counts these as notifications. */
  @Column({ type: "boolean", default: false })
  unread: boolean;
}
