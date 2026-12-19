import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import { BaseEntity } from "./base.entity";
import { Client } from "./client.entity";
import { Employee } from "./employee.entity";

/** Inbound phone call. */
@Entity("calls")
export class Call extends BaseEntity {
  @Index()
  @Column({ type: "timestamp" })
  calledAt: Date;

  /** Call queue: SAV IDF, SAV Lyon, Standard… */
  @Index()
  @Column({ type: "varchar", length: 40 })
  queue: string;

  @Column({ type: "varchar", length: 30, nullable: true })
  callerPhone: string | null;

  @Index()
  @Column({ type: "uuid", nullable: true })
  clientId: string | null;

  @ManyToOne(() => Client, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "client_id" })
  client?: Relation<Client> | null;

  @Column({ type: "integer", default: 0 })
  waitSeconds: number;

  @Index()
  @Column({ type: "boolean" })
  answered: boolean;

  @Column({ type: "integer", default: 0 })
  talkSeconds: number;

  @Column({ type: "uuid", nullable: true })
  agentId: string | null;

  @ManyToOne(() => Employee, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "agent_id" })
  agent?: Relation<Employee> | null;

  @Column({ type: "varchar", length: 40, nullable: true })
  reason: string | null;

  @Column({ type: "text", nullable: true })
  note: string | null;
}
