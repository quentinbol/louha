import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import type { Branch } from "../enums";
import { numeric } from "../transformers";
import { BaseEntity } from "./base.entity";
import { Employee } from "./employee.entity";

@Entity("clients")
export class Client extends BaseEntity {
  /** Legacy ID — Paris: CLI-xxxxx (Sellsy), Lyon: 411LYxxxx (EBP) */
  @Index({ unique: true })
  @Column({ type: "varchar", length: 20, nullable: true })
  reference: string | null;

  @Index()
  @Column({ type: "varchar", length: 10 })
  branch: Branch;

  @Column({ type: "varchar" })
  name: string;

  /** Chain / brand */
  @Column({ type: "varchar", nullable: true })
  brand: string | null;

  @Index()
  @Column({ type: "varchar", nullable: true })
  segment: string | null;

  @Column({ type: "varchar", nullable: true })
  address: string | null;

  @Column({ type: "varchar", length: 10, nullable: true })
  postalCode: string | null;

  @Column({ type: "varchar", nullable: true })
  city: string | null;

  /** 14 digits, no spaces. The same company can be a client of both branches. */
  @Index()
  @Column({ type: "varchar", length: 14, nullable: true })
  siret: string | null;

  @Column({ type: "varchar", nullable: true })
  contactName: string | null;

  @Column({ type: "varchar", nullable: true })
  phone: string | null;

  @Index()
  @Column({ type: "varchar", nullable: true })
  email: string | null;

  @Column({ type: "uuid", nullable: true })
  salesRepId: string | null;

  @ManyToOne(() => Employee, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "sales_rep_id" })
  salesRep?: Relation<Employee> | null;

  @Column({ type: "numeric", precision: 12, scale: 2, nullable: true, transformer: numeric })
  creditLimit: number | null;

  @Column({ type: "boolean", default: true })
  isActive: boolean;

  @Column({ type: "date", nullable: true })
  customerSince: string | null;
}
