import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import { BaseEntity } from "./base.entity";
import { User } from "./user.entity";

/** Saved chat with the assistant. Private to its user, deleted with the account. */
@Entity("ai_conversations")
@Index(["userId", "lastMessageAt"])
export class AiConversation extends BaseEntity {
  @Column({ type: "uuid" })
  userId: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user?: Relation<User>;

  /** Start of the first message, until the user renames it. */
  @Column({ type: "varchar", length: 120 })
  title: string;

  @Column({ type: "timestamptz" })
  lastMessageAt: Date;
}
