import { Column, Entity, PrimaryColumn, UpdateDateColumn } from "typeorm";
import type { EmailTemplateType } from "../enums";

/** Subject and body customized by the company. No row = the built-in default is used. */
@Entity("email_templates")
export class EmailTemplate {
  @PrimaryColumn({ type: "varchar", length: 40 })
  type: EmailTemplateType;

  @Column({ type: "varchar", length: 300 })
  subject: string;

  /** Plain text. */
  @Column({ type: "text" })
  body: string;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
