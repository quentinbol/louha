import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import type { Branch } from "../enums";
import { numeric } from "../transformers";
import { BaseEntity } from "./base.entity";
import { Client } from "./client.entity";
import { Contract } from "./contract.entity";
import { Intervention } from "./intervention.entity";

export type InvoiceCategory =
  "intervention" | "contrat" | "acompte" | "installation" | "vente_materiel" | "reparation";

@Entity("invoices")
export class Invoice extends BaseEntity {
  /** Invoice number: FA… (Paris) / LY-F… (Lyon) */
  @Index({ unique: true })
  @Column({ type: "varchar", length: 30, nullable: true })
  reference: string | null;

  @Index()
  @Column({ type: "varchar", length: 10 })
  branch: Branch;

  @Index()
  @Column({ type: "uuid", nullable: true })
  clientId: string | null;

  @ManyToOne(() => Client, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "client_id" })
  client?: Relation<Client> | null;

  /** Customer name when the invoice is not linked to a client record. */
  @Column({ type: "varchar", nullable: true })
  clientLabel: string | null;

  @Index()
  @Column({ type: "varchar", length: 20 })
  category: InvoiceCategory;

  @Index()
  @Column({ type: "uuid", nullable: true })
  interventionId: string | null;

  @ManyToOne(() => Intervention, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "intervention_id" })
  intervention?: Relation<Intervention> | null;

  @Index()
  @Column({ type: "uuid", nullable: true })
  contractId: string | null;

  @ManyToOne(() => Contract, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "contract_id" })
  contract?: Relation<Contract> | null;

  @Index()
  @Column({ type: "date" })
  issuedOn: string;

  @Column({ type: "numeric", precision: 12, scale: 2, transformer: numeric })
  amountExclVat: number;

  @Column({ type: "numeric", precision: 12, scale: 2, transformer: numeric })
  vatAmount: number;

  @Column({ type: "numeric", precision: 12, scale: 2, transformer: numeric })
  amountInclVat: number;

  @Column({ type: "date", nullable: true })
  dueOn: string | null;

  /** Null = unpaid. */
  @Index()
  @Column({ type: "date", nullable: true })
  paidOn: string | null;

  @Column({ type: "smallint", default: 0 })
  reminderCount: number;
}
