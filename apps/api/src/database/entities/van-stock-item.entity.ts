import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from "typeorm";
import { BaseEntity } from "./base.entity";
import { Employee } from "./employee.entity";
import { Part } from "./part.entity";

/** Parts in a technician's van, compared to the target kit. */
@Entity("van_stock_items")
@Index(["technicianId", "partId"], { unique: true })
export class VanStockItem extends BaseEntity {
  @Column({ type: "uuid" })
  technicianId: string;

  @ManyToOne(() => Employee, { onDelete: "CASCADE" })
  @JoinColumn({ name: "technician_id" })
  technician?: Relation<Employee>;

  @Index()
  @Column({ type: "uuid" })
  partId: string;

  @ManyToOne(() => Part, { onDelete: "CASCADE" })
  @JoinColumn({ name: "part_id" })
  part?: Relation<Part>;

  @Column({ type: "integer", default: 0 })
  quantity: number;

  @Column({ type: "integer", default: 0 })
  targetQuantity: number;
}
