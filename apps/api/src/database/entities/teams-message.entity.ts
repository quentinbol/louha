import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import { BaseEntity } from "./base.entity";
import { Employee } from "./employee.entity";

/** Internal chat message. */
@Entity("teams_messages")
export class TeamsMessage extends BaseEntity {
  /** Legacy ID: Txxxxxx */
  @Index({ unique: true })
  @Column({ type: "varchar", length: 20, nullable: true })
  reference: string | null;

  /** Id of the message in Microsoft Teams (Graph) for live messages: makes the sync idempotent. */
  @Index({ unique: true })
  @Column({ type: "varchar", length: 64, nullable: true })
  externalId: string | null;

  /** "#channel-name", like the legacy export. */
  @Index()
  @Column({ type: "varchar", length: 120 })
  channel: string;

  @Index()
  @Column({ type: "timestamp" })
  sentAt: Date;

  @Column({ type: "uuid", nullable: true })
  authorId: string | null;

  @ManyToOne(() => Employee, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "author_id" })
  author?: Relation<Employee> | null;

  /** Display name from Teams when the author is not a known employee. */
  @Column({ type: "varchar", length: 120, nullable: true })
  authorName: string | null;

  @Column({ type: "text" })
  text: string;

  /** Last edit in Teams (live messages). */
  @Column({ type: "timestamp", nullable: true })
  editedAt: Date | null;

  @Index()
  @Column({ type: "uuid", nullable: true })
  replyToId: string | null;

  @ManyToOne(() => TeamsMessage, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "reply_to_id" })
  replyTo?: Relation<TeamsMessage> | null;
}
