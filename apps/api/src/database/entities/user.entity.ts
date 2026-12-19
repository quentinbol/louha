import { Column, Entity, Index } from "typeorm";
import type { UserRole } from "../enums";
import { BaseEntity } from "./base.entity";

/** Account allowed to use the API. Not exposed through the generic resource routes. */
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

  /** admin = manages the accounts of the team. */
  @Column({ type: "varchar", length: 10, default: "member" })
  role: UserRole;

  /** Set with a temporary password: only changing it is allowed until then. */
  @Column({ type: "boolean", default: false })
  mustChangePassword: boolean;

  /** Carried by the tokens: increasing it logs the user out everywhere. */
  @Column({ type: "integer", default: 0 })
  tokenVersion: number;
}
