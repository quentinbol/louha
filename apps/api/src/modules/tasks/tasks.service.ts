import type { EntityManager, QueryDeepPartialEntity } from "typeorm";
import { badRequest } from "../../common/http-error";
import { AppDataSource } from "../../database/data-source";
import { Task } from "../../database/entities";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Creates a task unless one with the same sourceKey exists. Returns its id, or null if it existed. */
export const createTaskOnce = async (
  task: QueryDeepPartialEntity<Task> & { sourceKey: string },
  /** Pass the transaction's manager when the task belongs to a larger write. */
  manager: EntityManager = AppDataSource.manager,
) => {
  const result = await manager
    .createQueryBuilder()
    .insert()
    .into(Task)
    .values(task)
    .orIgnore()
    .returning(["id"])
    .execute();
  return (result.raw as { id: string }[])[0]?.id ?? null;
};

export const taskExists = async (sourceKey: string) =>
  (await AppDataSource.query(`SELECT 1 FROM tasks WHERE source_key = $1`, [sourceKey])).length > 0;

/** Open tasks due in [from, to] (dates, inclusive), plus overdue ones when `withOverdue`. */
export const listTasks = async (options: {
  from?: string;
  to?: string;
  status?: string;
  withOverdue?: boolean;
  limit?: number;
}) => {
  for (const date of [options.from, options.to]) {
    if (date && !DATE.test(date)) throw badRequest(`Invalid date "${date}" (expected YYYY-MM-DD)`);
  }
  const rows = await AppDataSource.query(
    `SELECT t.id, t.title, t.description, t.kind, t.status, t.priority,
       to_char(t.due_at, 'YYYY-MM-DD') AS "dueDate", to_char(t.due_at, 'HH24:MI') AS "dueTime", t.all_day AS "allDay",
       t.source, t.data,
       CASE WHEN cl.id IS NULL THEN NULL ELSE json_build_object('id', cl.id, 'reference', cl.reference, 'name', cl.name) END AS client,
       CASE WHEN ct.id IS NULL THEN NULL ELSE json_build_object('id', ct.id, 'reference', ct.reference) END AS contract,
       t.proposal_id AS "proposalId", t.email_id AS "emailId", t.teams_message_id AS "teamsMessageId"
     FROM tasks t
     LEFT JOIN clients cl ON cl.id = t.client_id
     LEFT JOIN contracts ct ON ct.id = t.contract_id
     WHERE ($1::text IS NULL OR t.status = $1)
       AND (
         (($2::date IS NULL OR t.due_at::date >= $2::date) AND ($3::date IS NULL OR t.due_at::date <= $3::date))
         OR ($4::boolean AND $2::date IS NOT NULL AND t.due_at::date < $2::date AND t.status = 'a_faire')
       )
     ORDER BY t.due_at, CASE t.priority WHEN 'haute' THEN 0 WHEN 'normale' THEN 1 ELSE 2 END
     LIMIT $5`,
    [
      options.status ?? null,
      options.from ?? null,
      options.to ?? null,
      options.withOverdue ?? false,
      Math.min(options.limit ?? 200, 500),
    ],
  );
  return rows as { dueDate: string; [key: string]: unknown }[];
};

/** Tasks grouped by day, for a calendar view. */
export const getCalendar = async (from: string, to: string, status?: string) => {
  if (!DATE.test(from) || !DATE.test(to)) throw badRequest("from and to are required (YYYY-MM-DD)");
  if (to < from) throw badRequest("to must be after from");
  const tasks = await listTasks({ from, to, status, limit: 500 });
  const days = new Map<string, typeof tasks>();
  for (const task of tasks) days.set(task.dueDate, [...(days.get(task.dueDate) ?? []), task]);
  return {
    from,
    to,
    total: tasks.length,
    days: [...days].map(([date, items]) => ({ date, tasks: items })),
  };
};
