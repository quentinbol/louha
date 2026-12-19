import { Column, Entity, Index } from "typeorm";
import { numeric } from "../transformers";
import { BaseEntity } from "./base.entity";

@Entity("parts")
export class Part extends BaseEntity {
  /** Part code, e.g. COMP-POL-100 */
  @Index({ unique: true })
  @Column({ type: "varchar", length: 40 })
  reference: string;

  @Column({ type: "varchar" })
  label: string;

  @Index()
  @Column({ type: "varchar", nullable: true })
  family: string | null;

  @Column({ type: "varchar", nullable: true })
  brand: string | null;

  @Column({ type: "numeric", precision: 10, scale: 2, nullable: true, transformer: numeric })
  purchasePrice: number | null;

  @Column({ type: "numeric", precision: 10, scale: 2, nullable: true, transformer: numeric })
  salePrice: number | null;

  /** Gennevilliers warehouse quantity. */
  @Column({ type: "integer", default: 0 })
  stockParis: number;

  /** Vénissieux warehouse quantity. */
  @Column({ type: "integer", default: 0 })
  stockLyon: number;

  @Column({ type: "integer", default: 0 })
  reorderThreshold: number;
}
