import { Column, Entity } from "typeorm";
import { BaseEntity } from "./base.entity";

/** Email template written by the team for any case (renewal, reminder, dispute…). */
@Entity("mail_templates")
export class MailTemplate extends BaseEntity {
  @Column({ type: "varchar", length: 80 })
  name: string;

  @Column({ type: "varchar", length: 300 })
  subject: string;

  /** Plain text, with variables written {{ client_name }}. */
  @Column({ type: "text" })
  body: string;
}
