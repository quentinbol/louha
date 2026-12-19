import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import { BaseEntity } from "./base.entity";
import { Client } from "./client.entity";
import { Contract } from "./contract.entity";
import { Email } from "./email.entity";
import { Employee } from "./employee.entity";
import { Intervention } from "./intervention.entity";

/** e.g. call_note, email_triage, contract_interest (technician button)… */
export type ActivityKind = string;

/** Something that happened in the app (note, triage, technician lead…). */
@Entity("activities")
export class Activity extends BaseEntity {
  @Index()
  @Column({ type: "varchar", length: 40 })
  kind: ActivityKind;

  @Column({ type: "text", nullable: true })
  text: string | null;

  /** Extra structured data (verdict, chosen tier…). */
  @Column({ type: "jsonb", default: () => "'{}'" })
  data: Record<string, unknown>;

  @Index()
  @Column({ type: "uuid", nullable: true })
  clientId: string | null;

  @ManyToOne(() => Client, { nullable: true, onDelete: "CASCADE" })
  @JoinColumn({ name: "client_id" })
  client?: Relation<Client> | null;

  @Index()
  @Column({ type: "uuid", nullable: true })
  contractId: string | null;

  @ManyToOne(() => Contract, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "contract_id" })
  contract?: Relation<Contract> | null;

  @Index()
  @Column({ type: "uuid", nullable: true })
  emailId: string | null;

  @ManyToOne(() => Email, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "email_id" })
  email?: Relation<Email> | null;

  @Column({ type: "uuid", nullable: true })
  interventionId: string | null;

  @ManyToOne(() => Intervention, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "intervention_id" })
  intervention?: Relation<Intervention> | null;

  /** Who did it. */
  @Column({ type: "uuid", nullable: true })
  employeeId: string | null;

  @ManyToOne(() => Employee, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "employee_id" })
  employee?: Relation<Employee> | null;
}
