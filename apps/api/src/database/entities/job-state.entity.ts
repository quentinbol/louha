import { Column, Entity, PrimaryColumn } from "typeorm";

/** Last run of each scheduled job: survives restarts, so a daily job does not run twice a day. */
@Entity("job_states")
export class JobState {
  @PrimaryColumn({ type: "varchar", length: 40 })
  name: string;

  /** Where an incremental job stopped (e.g. the last message read). */
  @Column({ type: "varchar", length: 120, nullable: true })
  cursor: string | null;

  @Column({ type: "timestamptz", nullable: true })
  lastRunAt: Date | null;

  @Column({ type: "varchar", length: 10, nullable: true })
  lastStatus: "ok" | "error" | null;

  @Column({ type: "jsonb", nullable: true })
  lastResult: Record<string, unknown> | null;

  @Column({ type: "text", nullable: true })
  lastError: string | null;
}
