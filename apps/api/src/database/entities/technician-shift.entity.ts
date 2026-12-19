import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import { BaseEntity } from "./base.entity";
import { Employee } from "./employee.entity";

export type ShiftStatus = "travail" | "conge" | "maladie" | "formation";

/** One day of a technician's roster. */
@Entity("technician_shifts")
@Index(["technicianId", "date"], { unique: true })
export class TechnicianShift extends BaseEntity {
  @Column({ type: "uuid" })
  technicianId: string;

  @ManyToOne(() => Employee, { onDelete: "CASCADE" })
  @JoinColumn({ name: "technician_id" })
  technician?: Relation<Employee>;

  @Index()
  @Column({ type: "date" })
  date: string;

  @Column({ type: "varchar", length: 20 })
  status: ShiftStatus;

  @Column({ type: "boolean", default: false })
  onCall: boolean;
}
