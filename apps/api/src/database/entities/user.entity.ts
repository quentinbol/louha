import { Column, Entity, Index } from "typeorm";
import { BaseEntity } from "./base.entity";

/** Account allowed to use the API. Not exposed through the CRUD routes. */
@Entity("users")
export class User extends BaseEntity {
  /** Always stored trimmed and lowercase. */
  @Index({ unique: true })
  @Column({ type: "varchar", length: 254 })
  email: string;

  /** Argon2id. Never loaded unless explicitly selected. */
  @Column({ type: "varchar", select: false })
  passwordHash: string;

  @Column({ type: "varchar", length: 100 })
  name: string;
}
