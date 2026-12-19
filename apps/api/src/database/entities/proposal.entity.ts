import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import { numeric } from "../transformers";
import { BaseEntity } from "./base.entity";
import { Client } from "./client.entity";
import { Contract, type ContractTier } from "./contract.entity";

export type ProposalStatus = "brouillon" | "validee" | "envoyee" | "signee" | "refusee";

/** Renewal / win-back proposal prepared in the app. */
@Entity("proposals")
export class Proposal extends BaseEntity {
  @Index()
  @Column({ type: "uuid" })
  contractId: string;

  @ManyToOne(() => Contract, { onDelete: "CASCADE" })
  @JoinColumn({ name: "contract_id" })
  contract?: Relation<Contract>;

  @Index()
  @Column({ type: "uuid" })
  clientId: string;

  @ManyToOne(() => Client, { onDelete: "CASCADE" })
  @JoinColumn({ name: "client_id" })
  client?: Relation<Client>;

  @Index()
  @Column({ type: "varchar", length: 20, default: "brouillon" })
  status: ProposalStatus;

  /** Proposed plan. */
  @Column({ type: "varchar", length: 20 })
  tier: ContractTier;

  @Column({ type: "numeric", precision: 10, scale: 2, nullable: true, transformer: numeric })
  annualPrice: number | null;

  @Column({ type: "varchar", nullable: true })
  subject: string | null;

  @Column({ type: "text", nullable: true })
  body: string | null;

  /** Figures used in the text, with their source (checked against the contract card). */
  @Column({ type: "jsonb", default: () => "'{}'" })
  facts: Record<string, unknown>;

  @Column({ type: "timestamptz", nullable: true })
  validatedAt: Date | null;

  @Column({ type: "timestamptz", nullable: true })
  sentAt: Date | null;

  @Column({ type: "timestamptz", nullable: true })
  signedAt: Date | null;
}
