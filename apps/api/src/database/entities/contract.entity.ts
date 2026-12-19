import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import { numeric } from "../transformers";
import { BaseEntity } from "./base.entity";
import { Client } from "./client.entity";

export type ContractTier = "essentiel" | "confort" | "premium";
export type ContractRenewal = "expresse" | "tacite";
export type ContractStatus = "actif" | "echu_non_renouvele" | "resilie";

@Entity("contracts")
export class Contract extends BaseEntity {
  /** Legacy ID: CT-IDF-xxxx / CT-LY-xxxx */
  @Index({ unique: true })
  @Column({ type: "varchar", length: 20, nullable: true })
  reference: string | null;

  @Index()
  @Column({ type: "uuid" })
  clientId: string;

  @ManyToOne(() => Client, { onDelete: "CASCADE" })
  @JoinColumn({ name: "client_id" })
  client?: Relation<Client>;

  @Index()
  @Column({ type: "varchar", length: 20 })
  tier: ContractTier;

  @Column({ type: "date" })
  startDate: string;

  /** expresse: stops at end date unless the client signs the renewal. tacite: auto-renews. */
  @Column({ type: "varchar", length: 10 })
  renewal: ContractRenewal;

  @Column({ type: "numeric", precision: 10, scale: 2, transformer: numeric })
  annualPrice: number;

  @Column({ type: "smallint", default: 0 })
  equipmentCount: number;

  @Index()
  @Column({ type: "date", nullable: true })
  endDate: string | null;

  @Index()
  @Column({ type: "varchar", length: 20, default: "actif" })
  status: ContractStatus;

  @Column({ type: "date", nullable: true })
  lastRenewalDate: string | null;
}
