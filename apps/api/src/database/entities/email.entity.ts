import { Column, Entity, Index } from "typeorm";
import { BaseEntity } from "./base.entity";

/** Message in one of the shared inboxes (sav@, contrats@, …). */
@Entity("emails")
export class Email extends BaseEntity {
  /** Legacy ID: Mxxxxxx */
  @Index({ unique: true })
  @Column({ type: "varchar", length: 20, nullable: true })
  reference: string | null;

  /** Groups the messages of a conversation. */
  @Index()
  @Column({ type: "varchar", length: 40 })
  threadKey: string;

  @Index()
  @Column({ type: "varchar" })
  mailbox: string;

  @Index()
  @Column({ type: "timestamp" })
  sentAt: Date;

  @Index()
  @Column({ type: "varchar" })
  fromAddress: string;

  @Index()
  @Column({ type: "varchar" })
  toAddress: string;

  @Column({ type: "varchar", nullable: true })
  subject: string | null;

  @Column({ type: "text", nullable: true })
  body: string | null;

  /** Attachment file names (no files stored). */
  @Column({ type: "text", array: true, default: () => "'{}'" })
  attachments: string[];
}
