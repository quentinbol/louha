import { Column, Entity, PrimaryColumn } from "typeorm";

/** Last run of each scheduled job: survives restarts, so a daily job does not run twice a day. */
@Entity("job_states")
export class JobState {
  @PrimaryColumn({ type: "varchar", length: 40 })
  name: string;

  /** false: removed from the calendar in the app's settings. The job stays available. */
  @Column({ type: "boolean", default: true })
  enabled: boolean;

  /** Days and time (or interval) chosen in the app for a built-in job; null keeps the job's own. */
  @Column({ type: "jsonb", nullable: true })
  schedule: { every: number } | { dailyAt: string; days?: number[] } | null;

  /** When it was added or its time last changed: an earlier time that day is not caught up. */
  @Column({ type: "timestamptz", nullable: true })
  activeSince: Date | null;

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
