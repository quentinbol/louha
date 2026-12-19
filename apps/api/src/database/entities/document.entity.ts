import { Column, Entity, Index } from "typeorm";
import { BaseEntity } from "./base.entity";

export type DocumentKind = "memo" | "interview";

/** Internal memo or staff interview (Markdown). */
@Entity("documents")
@Index(["slug", "language"], { unique: true })
export class Document extends BaseEntity {
  /** e.g. conditions_contrats_2026 */
  @Column({ type: "varchar" })
  slug: string;

  @Index()
  @Column({ type: "varchar", length: 20 })
  kind: DocumentKind;

  /** fr / en */
  @Column({ type: "varchar", length: 2 })
  language: string;

  @Column({ type: "varchar" })
  title: string;

  @Column({ type: "text" })
  content: string;
}
