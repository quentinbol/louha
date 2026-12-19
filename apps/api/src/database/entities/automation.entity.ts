import { Column, Entity } from "typeorm";
import { BaseEntity } from "./base.entity";

/** An automation written in the app: Claude follows the instructions at the chosen time. */
@Entity("automations")
export class Automation extends BaseEntity {
  @Column({ type: "varchar", length: 60 })
  title: string;

  /** What Claude must prepare, in the words of the person who wrote it. */
  @Column({ type: "text" })
  instructions: string;

  /** "07:00", Paris time. */
  @Column({ type: "varchar", length: 5 })
  dailyAt: string;

  /** Days it runs: 1 (Monday) to 7 (Sunday). */
  @Column({ type: "smallint", array: true })
  days: number[];

  /** Who wrote it: each run starts a conversation in their history (null: only the text is kept). */
  @Column({ type: "uuid", nullable: true })
  userId: string | null;

  /** Their browser, as in AiConversation. */
  @Column({ type: "uuid", nullable: true })
  visitorId: string | null;
}
