import { BeforeInsert, Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import { endOfTerm } from "../../common/dates";
import type { Branch } from "../enums";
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

  /** Same as the client's branch. */
  @Index()
  @Column({ type: "varchar", length: 10 })
  branch: Branch;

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

  /** End of the current yearly term. Defaults to one year after the start date. */
  @Index()
  @Column({ type: "date", nullable: true })
  endDate: string | null;

  @Index()
  @Column({ type: "varchar", length: 20, default: "actif" })
  status: ContractStatus;

  @Column({ type: "date", nullable: true })
  lastRenewalDate: string | null;

  @BeforeInsert()
  setDefaultEndDate() {
    if (!this.endDate && this.startDate) this.endDate = endOfTerm(this.startDate);
  }
}
