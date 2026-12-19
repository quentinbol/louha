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

  @Index()
  @Column({ type: "varchar", length: 40 })
  channel: string;

  @Index()
  @Column({ type: "timestamp" })
  sentAt: Date;

  @Column({ type: "uuid", nullable: true })
  authorId: string | null;

  @ManyToOne(() => Employee, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "author_id" })
  author?: Relation<Employee> | null;

  @Column({ type: "text" })
  text: string;

  @Index()
  @Column({ type: "uuid", nullable: true })
  replyToId: string | null;

  @ManyToOne(() => TeamsMessage, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "reply_to_id" })
  replyTo?: Relation<TeamsMessage> | null;
}
