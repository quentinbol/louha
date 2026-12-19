import { baseApi } from "./base-api";

/** `every` is in minutes; `dailyAt` is a Paris time ("07:00"); days go from 1 (Monday) to 7. */
export type JobSchedule = { every: number } | { dailyAt: string; days?: number[] };

/** A background job of the API. Only its last run is kept, plus the texts it wrote. */
export interface Job {
  name: string;
  label: string;
  schedule: JobSchedule;
  /** The client's own text, for an automation added in the app; null for a built-in job. */
  instructions: string | null;
  running: boolean;
  /** false: turned off in the settings. */
  enabled: boolean;
  /** false: the scheduler is off on this server, so nothing runs by itself. */
  schedulerOn: boolean;
  /** When it was added, turned on, or its time last changed. */
  activeSince: string | null;
  /** Days with a text to read (Paris time). */
  reportDays: string[];
  lastRunAt: string | null;
  lastStatus: "ok" | "error" | null;
  /** Result of the last successful run. */
  lastResult: Record<string, unknown> | null;
  lastError: string | null;
}

export interface AutomationInput {
  title: string;
  instructions: string;
  dailyAt: string;
  days: number[];
}

/** A task created by a job. */
export interface JobTask {
  id: string;
  title: string;
  status: string;
  dueAt: string;
}

const jobsApi = baseApi.enhanceEndpoints({ addTagTypes: ["Job"] }).injectEndpoints({
  endpoints: (build) => ({
    listJobs: build.query<Job[], void>({ query: () => "/jobs", providesTags: ["Job"] }),
    /** `run` is the job's last run: it only makes a new run load again. */
    getJobReport: build.query<{ text: string }, { name: string; day: string; run: string | null }>({
      query: ({ name, day }) => `/jobs/${encodeURIComponent(name)}/reports/${day}`,
    }),
    listJobTasks: build.query<
      { data: JobTask[]; meta: { total: number } },
      { source: string; run: string | null }
    >({
      query: ({ source }) => ({
        url: "/tasks",
        params: { source, sort: "-createdAt", limit: 10 },
      }),
    }),
    saveAutomation: build.mutation<void, { name?: string; input: AutomationInput }>({
      query: ({ name, input }) => ({
        url: name ? `/jobs/${name}` : "/jobs",
        method: name ? "PUT" : "POST",
        body: input,
      }),
      invalidatesTags: ["Job"],
    }),
    /** Returns as soon as it has started: the outcome comes as a notification. */
    runJob: build.mutation<{ started: boolean }, string>({
      query: (name) => ({
        url: `/jobs/${encodeURIComponent(name)}/run?background=true`,
        method: "POST",
      }),
      invalidatesTags: ["Job"],
    }),
    /** Built-in jobs: only when they run can change. */
    setJobSchedule: build.mutation<void, { name: string; schedule: JobSchedule }>({
      query: ({ name, schedule }) => ({
        url: `/jobs/${name}/schedule`,
        method: "PUT",
        body: schedule,
      }),
      invalidatesTags: ["Job"],
    }),
    setJobEnabled: build.mutation<void, { name: string; enabled: boolean }>({
      query: ({ name, enabled }) => ({
        url: `/jobs/${name}/enabled`,
        method: "PUT",
        body: { enabled },
      }),
      invalidatesTags: ["Job"],
    }),
    deleteAutomation: build.mutation<void, string>({
      query: (name) => ({ url: `/jobs/${name}`, method: "DELETE" }),
      invalidatesTags: ["Job"],
    }),
  }),
});

export const {
  useListJobsQuery,
  useGetJobReportQuery,
  useListJobTasksQuery,
  useRunJobMutation,
  useSaveAutomationMutation,
  useSetJobEnabledMutation,
  useSetJobScheduleMutation,
  useDeleteAutomationMutation,
} = jobsApi;
