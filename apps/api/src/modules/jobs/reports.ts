import { notFound } from "../../common/http-error";
import { AppDataSource } from "../../database/data-source";

/** The texts the jobs write (the morning brief, the clients' automations), kept as activities. */

const JOB = `CASE kind WHEN 'morning_brief' THEN 'morning_brief' ELSE data->>'job' END`;
const DAY = `to_char(created_at AT TIME ZONE 'Europe/Paris', 'YYYY-MM-DD')`;

/** Days with a text, per job: what the calendar can open. */
export const reportDays = async () => {
  const rows: { job: string; days: string[] }[] = await AppDataSource.query(
    `SELECT ${JOB} AS job, array_agg(DISTINCT ${DAY}) AS days FROM activities
     WHERE kind IN ('morning_brief', 'automation') GROUP BY 1`,
  );
  return new Map(rows.map((row) => [row.job, row.days]));
};

/** The last text a job wrote that day (Paris time). */
export const getReport = async (job: string, date: string) => {
  const [report] = await AppDataSource.query(
    `SELECT text, created_at AS "createdAt" FROM activities
     WHERE kind IN ('morning_brief', 'automation') AND ${JOB} = $1 AND ${DAY} = $2
     ORDER BY created_at DESC LIMIT 1`,
    [job, date],
  );
  if (!report) throw notFound(`No report of ${job} on ${date}`);
  return report as { text: string; createdAt: Date };
};
