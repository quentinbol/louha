import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import { BaseEntity } from "./base.entity";
import { Client } from "./client.entity";
import { Contract } from "./contract.entity";

export type EmailDirection = "inbound" | "outbound";
export type EmailCategory =
  | "plus_sous_contrat"
  | "proposition_renouvellement"
  | "demande_contrat"
  | "contestation_facture"
  | "relance"
  | "panne"
  | "devis"
  | "autre";

/** Message in one of the shared inboxes (sav@, contrats@, …). */
@Entity("emails")
export class Email extends BaseEntity {
  /** Legacy ID: Mxxxxxx */
  @Index({ unique: true })
  @Column({ type: "varchar", length: 20, nullable: true })
  reference: string | null;

  /** Id at the email provider (Resend) for live emails: makes ingestion idempotent. */
  @Index({ unique: true })
  @Column({ type: "varchar", length: 64, nullable: true })
  externalId: string | null;

  /** RFC 5322 Message-ID header (live emails): used to thread replies. */
  @Column({ type: "varchar", length: 255, nullable: true })
  messageId: string | null;

  /** Groups the messages of a conversation (legacy thread id or root Message-ID). */
  @Index()
  @Column({ type: "varchar", length: 255 })
  threadKey: string;

  @Index()
  @Column({ type: "varchar" })
  mailbox: string;

  /** inbound = sent by a customer/supplier, outbound = sent by Brévane. */
  @Index()
  @Column({ type: "varchar", length: 10 })
  direction: EmailDirection;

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

  @Index()
  @Column({ type: "uuid", nullable: true })
  clientId: string | null;

  @ManyToOne(() => Client, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "client_id" })
  client?: Relation<Client> | null;

  /** Contract quoted in the message (CT-…). */
  @Index()
  @Column({ type: "uuid", nullable: true })
  contractId: string | null;

  @ManyToOne(() => Contract, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "contract_id" })
  contract?: Relation<Contract> | null;

  /** Rule-based triage of the message. */
  @Index()
  @Column({ type: "varchar", length: 30, nullable: true })
  category: EmailCategory | null;

  /** Inbound only: did Brévane reply later in the thread? */
  @Index()
  @Column({ type: "boolean", nullable: true })
  answered: boolean | null;
}
