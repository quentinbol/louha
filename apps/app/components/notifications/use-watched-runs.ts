import { useCallback, useEffect, useState } from "react";
import { useListJobsQuery } from "@/lib/api/jobs";

const POLL_MS = 2_000;

export interface WatchedRun {
  name: string;
  title: string;
  /** The job's last run before this one. */
  since: string | null;
}

/** Follows the runs started by hand until they end, whatever the page. */
export function useWatchedRuns(onEnd: (run: WatchedRun, succeeded: boolean) => void) {
  const [runs, setRuns] = useState<(WatchedRun & { startedAt: number })[]>([]);
  const { data, isFetching, startedTimeStamp } = useListJobsQuery(undefined, {
    pollingInterval: POLL_MS,
    skip: runs.length === 0,
  });

  useEffect(() => {
    if (!data || isFetching || !startedTimeStamp) return;
    // A list asked for before the run started says nothing about it.
    const ended = runs.filter(
      (run) =>
        startedTimeStamp > run.startedAt && !data.find((job) => job.name === run.name)?.running,
    );
    if (!ended.length) return;
    setRuns((list) => list.filter((run) => !ended.includes(run)));
    for (const run of ended) {
      const job = data.find(({ name }) => name === run.name);
      // Same last run as before: the server stopped before the end. No job: deleted meanwhile.
      if (job) onEnd(run, job.lastStatus === "ok" && job.lastRunAt !== run.since);
    }
  }, [data, isFetching, startedTimeStamp, runs, onEnd]);

  const watchRun = useCallback(
    (run: WatchedRun) =>
      setRuns((list) => [
        ...list.filter(({ name }) => name !== run.name),
        { ...run, startedAt: Date.now() },
      ]),
    [],
  );
  return { runs, watchRun };
}
