import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import { BaseEntity } from "./base.entity";
import { Intervention } from "./intervention.entity";
import { Part } from "./part.entity";

/** Spare part used during a visit. */
@Entity("intervention_parts")
export class InterventionPart extends BaseEntity {
  @Index()
  @Column({ type: "uuid" })
  interventionId: string;

  @ManyToOne(() => Intervention, { onDelete: "CASCADE" })
  @JoinColumn({ name: "intervention_id" })
  intervention?: Relation<Intervention>;

  @Index()
  @Column({ type: "uuid" })
  partId: string;

  @ManyToOne(() => Part, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "part_id" })
  part?: Relation<Part>;

  @Column({ type: "integer", default: 1 })
  quantity: number;

  /** magasin (warehouse) / vehicule (van) */
  @Column({ type: "varchar", length: 20, nullable: true })
  source: string | null;
}
