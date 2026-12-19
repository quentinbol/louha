import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import type { Branch } from "../enums";
import { BaseEntity } from "./base.entity";
import { Client } from "./client.entity";
import { Contract } from "./contract.entity";
import { Employee } from "./employee.entity";
import { Equipment } from "./equipment.entity";
import { Part } from "./part.entity";
import { Quote } from "./quote.entity";

export type InterventionType =
  "depannage" | "revisite" | "preventive" | "controle_etancheite" | "installation" | "visite_devis";
export type InterventionStatus =
  "planifiee" | "en_cours" | "en_attente_piece" | "terminee" | "client_absent" | "annulee";
export type InterventionOutcome = "resolu" | "piece_a_commander" | "non_resolu" | "devis_a_faire";
export type Priority = "P1" | "P2" | "P3";

/** A field visit, from planning to completion (Paris and Lyon). */
@Entity("interventions")
export class Intervention extends BaseEntity {
  /** Legacy ID: INT-IDF-… (Paris), LYyy-… (Lyon), PLAN-2026-… (schedule) */
  @Index({ unique: true })
  @Column({ type: "varchar", length: 30, nullable: true })
  reference: string | null;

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
  @Column({ type: "uuid", nullable: true })
  equipmentId: string | null;

  @ManyToOne(() => Equipment, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "equipment_id" })
  equipment?: Relation<Equipment> | null;

  /** Free-text machine description when it is not identified ("le frigo cuisine"). */
  @Column({ type: "varchar", nullable: true })
  equipmentLabel: string | null;

  @Index()
  @Column({ type: "uuid", nullable: true })
  contractId: string | null;

  @ManyToOne(() => Contract, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "contract_id" })
  contract?: Relation<Contract> | null;

  @Index()
  @Column({ type: "uuid", nullable: true })
  technicianId: string | null;

  @ManyToOne(() => Employee, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "technician_id" })
  technician?: Relation<Employee> | null;

  /** Original visit for a return visit (revisite). */
  @Column({ type: "uuid", nullable: true })
  parentInterventionId: string | null;

  @ManyToOne(() => Intervention, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "parent_intervention_id" })
  parentIntervention?: Relation<Intervention> | null;

  /** Quote this visit comes from (installation, heavy repair…). */
  @Column({ type: "uuid", nullable: true })
  quoteId: string | null;

  @ManyToOne(() => Quote, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "quote_id" })
  quote?: Relation<Quote> | null;

  @Index()
  @Column({ type: "varchar", length: 30 })
  type: InterventionType;

  @Index()
  @Column({ type: "varchar", length: 20 })
  status: InterventionStatus;

  @Column({ type: "varchar", length: 2, nullable: true })
  priority: Priority | null;

  /** telephone / email / whatsapp / portail / commercial / interne */
  @Column({ type: "varchar", length: 20, nullable: true })
  channel: string | null;

  @Index()
  @Column({ type: "timestamp", nullable: true })
  requestedAt: Date | null;

  @Index()
  @Column({ type: "date", nullable: true })
  scheduledDate: string | null;

  /** e.g. 08:00-10:00 */
  @Column({ type: "varchar", length: 20, nullable: true })
  timeSlot: string | null;

  @Column({ type: "timestamp", nullable: true })
  startedAt: Date | null;

  @Column({ type: "smallint", nullable: true })
  travelMinutes: number | null;

  @Column({ type: "smallint", nullable: true })
  onSiteMinutes: number | null;

  @Column({ type: "smallint", nullable: true })
  equipmentCount: number | null;

  @Column({ type: "text", nullable: true })
  reportedSymptom: string | null;

  @Index()
  @Column({ type: "varchar", length: 20, nullable: true })
  outcome: InterventionOutcome | null;

  @Column({ type: "varchar", length: 20, nullable: true })
  faultCode: string | null;

  /** Technician report. */
  @Column({ type: "text", nullable: true })
  report: string | null;

  /** Dispatcher note. */
  @Column({ type: "text", nullable: true })
  dispatchNotes: string | null;

  /** Part the visit is waiting for. */
  @Column({ type: "uuid", nullable: true })
  awaitedPartId: string | null;

  @ManyToOne(() => Part, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "awaited_part_id" })
  awaitedPart?: Relation<Part> | null;
}
