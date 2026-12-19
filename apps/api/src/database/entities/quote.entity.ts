import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import type { Branch } from "../enums";
import { numeric } from "../transformers";
import { BaseEntity } from "./base.entity";
import { Client } from "./client.entity";
import { Employee } from "./employee.entity";
import { Intervention } from "./intervention.entity";

export type QuoteStatus = "a_envoyer" | "en_attente" | "accepte" | "refuse" | "sans_reponse";

@Entity("quotes")
export class Quote extends BaseEntity {
  /** Legacy ID: DVyy-… (Paris) / DLY-… (Lyon) */
  @Index({ unique: true })
  @Column({ type: "varchar", length: 20, nullable: true })
  reference: string | null;

  @Index()
  @Column({ type: "varchar", length: 10 })
  branch: Branch;

  @Index()
  @Column({ type: "uuid" })
  clientId: string;

  @ManyToOne(() => Client, { onDelete: "CASCADE" })
  @JoinColumn({ name: "client_id" })
  client?: Relation<Client>;

  /** Work type, e.g. "Réparation lourde" */
  @Column({ type: "varchar" })
  subject: string;

  /** Lead source: entrant / technicien / commercial… */
  @Column({ type: "varchar", nullable: true })
  origin: string | null;

  @Column({ type: "numeric", precision: 12, scale: 2, transformer: numeric })
  amountExclVat: number;

  @Index()
  @Column({ type: "varchar", length: 20, default: "a_envoyer" })
  status: QuoteStatus;

  @Column({ type: "date", nullable: true })
  requestedOn: string | null;

  @Column({ type: "date", nullable: true })
  sentOn: string | null;

  @Column({ type: "date", nullable: true })
  respondedOn: string | null;

  @Column({ type: "uuid", nullable: true })
  draftedById: string | null;

  @ManyToOne(() => Employee, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "drafted_by_id" })
  draftedBy?: Relation<Employee> | null;

  @Column({ type: "uuid", nullable: true })
  interventionId: string | null;

  @ManyToOne(() => Intervention, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "intervention_id" })
  intervention?: Relation<Intervention> | null;
}
