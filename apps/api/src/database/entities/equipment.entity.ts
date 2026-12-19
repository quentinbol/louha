import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import { numeric } from "../transformers";
import { BaseEntity } from "./base.entity";
import { Client } from "./client.entity";
import { Contract } from "./contract.entity";

@Entity("equipment")
export class Equipment extends BaseEntity {
  /** Legacy ID: EQ-xxxxxx */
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
  @Column({ type: "varchar" })
  type: string;

  @Column({ type: "varchar", nullable: true })
  brand: string | null;

  @Column({ type: "varchar", nullable: true })
  model: string | null;

  @Column({ type: "varchar", nullable: true })
  serialNumber: string | null;

  @Column({ type: "date", nullable: true })
  commissionedOn: string | null;

  @Column({ type: "boolean", nullable: true })
  soldByBrevane: boolean | null;

  @Column({ type: "varchar", nullable: true })
  refrigerant: string | null;

  /** Null = unknown. */
  @Column({ type: "numeric", precision: 8, scale: 2, nullable: true, transformer: numeric })
  refrigerantChargeKg: number | null;

  @Index()
  @Column({ type: "uuid", nullable: true })
  contractId: string | null;

  @ManyToOne(() => Contract, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "contract_id" })
  contract?: Relation<Contract> | null;

  /** Last regulatory F-gas leak check. */
  @Column({ type: "date", nullable: true })
  lastLeakCheckOn: string | null;

  /** Where it sits at the client (cuisine, cave…). */
  @Column({ type: "varchar", nullable: true })
  location: string | null;
}
