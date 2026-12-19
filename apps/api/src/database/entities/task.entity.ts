import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import { BaseEntity } from "./base.entity";
import { Client } from "./client.entity";
import { Contract } from "./contract.entity";
import { Email } from "./email.entity";
import { Proposal } from "./proposal.entity";
import { TeamsMessage } from "./teams-message.entity";

export type TaskKind = "renouvellement" | "echeance" | "relance" | "autre";
export type TaskStatus = "a_faire" | "fait" | "annule";
export type TaskPriority = "haute" | "normale" | "basse";

/** Something to do by a date: the app's calendar. Created by people or by the scheduled jobs. */
@Entity("tasks")
export class Task extends BaseEntity {
  @Column({ type: "varchar", length: 200 })
  title: string;

  @Column({ type: "text", nullable: true })
  description: string | null;

  @Index()
  @Column({ type: "varchar", length: 20, default: "autre" })
  kind: TaskKind;

  @Index()
  @Column({ type: "varchar", length: 10, default: "a_faire" })
  status: TaskStatus;

  @Column({ type: "varchar", length: 10, default: "normale" })
  priority: TaskPriority;

  /** French local time, like the other dates of the app. */
  @Index()
  @Column({ type: "timestamp" })
  dueAt: Date;

  /** true = a day, not a precise time. */
  @Column({ type: "boolean", default: true })
  allDay: boolean;

  /** Who created it: "manuel", or the job name. */
  @Column({ type: "varchar", length: 40, default: "manuel" })
  source: string;

  /** Set by jobs so the same task is never created twice (e.g. "renewal:<contract id>"). */
  @Index({ unique: true })
  @Column({ type: "varchar", length: 120, nullable: true })
  sourceKey: string | null;

  @Index()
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

  @Column({ type: "uuid", nullable: true })
  proposalId: string | null;

  @ManyToOne(() => Proposal, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "proposal_id" })
  proposal?: Relation<Proposal> | null;

  @Column({ type: "uuid", nullable: true })
  emailId: string | null;

  @ManyToOne(() => Email, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "email_id" })
  email?: Relation<Email> | null;

  @Column({ type: "uuid", nullable: true })
  teamsMessageId: string | null;

  @ManyToOne(() => TeamsMessage, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "teams_message_id" })
  teamsMessage?: Relation<TeamsMessage> | null;

  @Column({ type: "timestamp", nullable: true })
  completedAt: Date | null;

  /** Extra details (the quote that sets the deadline, the job's reasoning…). */
  @Column({ type: "jsonb", default: () => "'{}'" })
  data: Record<string, unknown>;
}
