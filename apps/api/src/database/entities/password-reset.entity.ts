import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn, type Relation } from "typeorm";
import { User } from "./user.entity";

/** Pending "forgot password" code: at most one per user, replaced by each new request. */
@Entity("password_resets")
export class PasswordReset {
  @PrimaryColumn({ type: "uuid" })
  userId: string;

  @OneToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user?: Relation<User>;

  /** HMAC of the code, never the code itself. */
  @Column({ type: "varchar", length: 64 })
  codeHash: string;

  @Column({ type: "smallint", default: 0 })
  attempts: number;

  @Column({ type: "timestamptz" })
  sentAt: Date;

  @Column({ type: "timestamptz" })
  expiresAt: Date;
}
