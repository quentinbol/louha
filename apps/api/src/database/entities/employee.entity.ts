import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import type { Branch } from "../enums";
import { BaseEntity } from "./base.entity";

@Entity("employees")
export class Employee extends BaseEntity {
  /** Matricule, e.g. E001 */
  @Index({ unique: true })
  @Column({ type: "varchar", length: 20, nullable: true })
  reference: string | null;

  @Column({ type: "varchar" })
  firstName: string;

  @Column({ type: "varchar" })
  lastName: string;

  @Index()
  @Column({ type: "varchar", length: 3, nullable: true })
  initials: string | null;

  @Column({ type: "varchar", nullable: true })
  jobTitle: string | null;

  @Index()
  @Column({ type: "varchar", nullable: true })
  department: string | null;

  @Index()
  @Column({ type: "varchar", length: 10 })
  branch: Branch;

  @Column({ type: "uuid", nullable: true })
  managerId: string | null;

  @ManyToOne(() => Employee, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "manager_id" })
  manager?: Relation<Employee> | null;

  @Column({ type: "date", nullable: true })
  hiredOn: string | null;

  /** Null = still employed. */
  @Column({ type: "date", nullable: true })
  leftOn: string | null;

  /** CDI / Intérim */
  @Column({ type: "varchar", nullable: true })
  contractType: string | null;

  @Column({ type: "smallint", nullable: true })
  ftePercent: number | null;

  @Column({ type: "varchar", nullable: true })
  technicalLevel: string | null;

  @Column({ type: "varchar", nullable: true })
  annualCostBand: string | null;

  @Column({ type: "varchar", nullable: true })
  email: string | null;
}
