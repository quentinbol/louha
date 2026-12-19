import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import { numeric } from "../transformers";
import { BaseEntity } from "./base.entity";
import { Employee } from "./employee.entity";
import { Equipment } from "./equipment.entity";
import { Intervention } from "./intervention.entity";
import { Part } from "./part.entity";

export type WarrantyClaimStatus = "acceptee" | "en_attente" | "refusee" | "refusee_hors_delai";

/** Manufacturer warranty claim. */
@Entity("warranty_claims")
export class WarrantyClaim extends BaseEntity {
  /** Legacy ID: GAR-xxxxx */
  @Index({ unique: true })
  @Column({ type: "varchar", length: 20, nullable: true })
  reference: string | null;

  @Index()
  @Column({ type: "uuid", nullable: true })
  interventionId: string | null;

  @ManyToOne(() => Intervention, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "intervention_id" })
  intervention?: Relation<Intervention> | null;

  @Column({ type: "uuid", nullable: true })
  equipmentId: string | null;

  @ManyToOne(() => Equipment, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "equipment_id" })
  equipment?: Relation<Equipment> | null;

  @Column({ type: "uuid", nullable: true })
  partId: string | null;

  @ManyToOne(() => Part, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "part_id" })
  part?: Relation<Part> | null;

  @Column({ type: "varchar", nullable: true })
  manufacturer: string | null;

  @Column({ type: "date", nullable: true })
  claimedOn: string | null;

  @Column({ type: "numeric", precision: 10, scale: 2, nullable: true, transformer: numeric })
  claimedAmount: number | null;

  @Index()
  @Column({ type: "varchar", length: 20, default: "en_attente" })
  status: WarrantyClaimStatus;

  @Column({ type: "numeric", precision: 10, scale: 2, default: 0, transformer: numeric })
  creditAmount: number;

  @Column({ type: "uuid", nullable: true })
  filedById: string | null;

  @ManyToOne(() => Employee, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "filed_by_id" })
  filedBy?: Relation<Employee> | null;
}
