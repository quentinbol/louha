import {
  AlarmClock,
  Ban,
  CircleCheck,
  CircleDashed,
  CircleX,
  Clock,
  FilePen,
  History,
  LoaderCircle,
  type LucideIcon,
  MailSearch,
  Sparkles,
  Sunrise,
} from "lucide-react";
import type { Job, JobSchedule } from "@/lib/api/jobs";
import type { Tone } from "@/lib/domain/tone";
import type { RunStatus } from "./schedule";

interface JobInfo {
  title: string;
  description: string;
  icon: LucideIcon;
  /** CSS colour from the theme. */
  color: string;
}

const JOBS: Record<string, JobInfo> = {
  renewal_drafts: {
    title: "Renouvellements",
    description:
      "Repère les contrats qui se terminent dans les 60 jours sans proposition, prépare un brouillon avec la formule et le prix conseillés, puis crée une tâche pour que vous le validiez. Rien n'est envoyé au client sans vous.",
    icon: FilePen,
    color: "var(--chart-1)",
  },
  morning_brief: {
    title: "Brief du matin",
    description:
      "Résume les priorités du jour : les tâches à faire, les contrats à sauver, les clients qui attendent une réponse et le planning des techniciens.",
    icon: Sunrise,
    color: "var(--chart-2)",
  },
  message_deadlines: {
    title: "Lecture des messages",
    description:
      "Lit les nouveaux emails et messages Teams, repère les demandes datées (« avant vendredi ») et les transforme en tâches.",
    icon: MailSearch,
    color: "var(--chart-5)",
  },
};

/** The client's own automations, and any job added to the API later, show their own label. */
export const jobInfo = (job: Job): JobInfo =>
  JOBS[job.name] ?? {
    title: job.label,
    description: job.instructions ?? job.label,
    icon: job.instructions === null ? AlarmClock : Sparkles,
    color: "var(--chart-3)",
  };

export const STATUS: Record<RunStatus, { label: string; icon: LucideIcon; tone: Tone }> = {
  planned: { label: "Programmé", icon: Clock, tone: "info" },
  paused: { label: "En pause", icon: Ban, tone: "neutral" },
  running: { label: "En cours", icon: LoaderCircle, tone: "info" },
  success: { label: "Réussi", icon: CircleCheck, tone: "success" },
  error: { label: "Échec", icon: CircleX, tone: "danger" },
  missed: { label: "Non exécuté", icon: CircleDashed, tone: "neutral" },
  past: { label: "Passé", icon: History, tone: "neutral" },
};

/** "07:00" → "7 h", "06:30" → "6 h 30" */
export const spokenTime = (time: string) => {
  const [hours, minutes] = time.split(":");
  return `${Number(hours)} h${minutes === "00" ? "" : ` ${minutes}`}`;
};

export const DAY_NAMES = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];

const daysLabel = (days?: number[]) => {
  if (!days || days.length === 7) return "Tous les jours";
  if (days.join() === "1,2,3,4,5") return "Du lundi au vendredi";
  const names = days.map((day) => DAY_NAMES[day - 1]);
  if (names.length === 1) return `Chaque ${names[0]}`;
  return `Les ${names.slice(0, -1).join(", ")} et ${names.at(-1)}`;
};

export const scheduleLabel = (schedule: JobSchedule) => {
  if ("dailyAt" in schedule) {
    return `${daysLabel(schedule.days)} à ${spokenTime(schedule.dailyAt)}`;
  }
  const { every } = schedule;
  if (every === 1) return "Toutes les minutes";
  if (every === 60) return "Toutes les heures";
  return every % 60 ? `Toutes les ${every} min` : `Toutes les ${every / 60} h`;
};

const count = (value: unknown, one: string, many: string) => {
  const n = Number(value) || 0;
  return `${n} ${n > 1 ? many : one}`;
};

/** The last successful result in plain words. Empty for a job this screen does not know. */
export const resultLines = ({ name, lastResult: result }: Job): string[] => {
  if (!result) return [];
  if (name === "renewal_drafts") {
    return [
      count(result.created, "brouillon préparé", "brouillons préparés"),
      count(result.candidates, "contrat sans proposition", "contrats sans proposition"),
      count(result.skipped, "déjà traité", "déjà traités"),
    ];
  }
  if (name === "message_deadlines") {
    return [
      count(result.read, "message lu", "messages lus"),
      count(result.created, "tâche créée", "tâches créées"),
      ...(result.waiting
        ? [
            `${count(result.waiting, "message en attente", "messages en attente")} : l'Assistant n'est pas configuré`,
          ]
        : []),
    ];
  }
  if (name === "morning_brief") {
    return [
      result.ai ? "Rédigé par l'Assistant" : "Rédigé sans l'Assistant, en liste simple",
      result.sent
        ? `Envoyé à ${count(result.sent, "personne", "personnes")}`
        : "Enregistré, sans envoi par email",
    ];
  }
  return [];
};
