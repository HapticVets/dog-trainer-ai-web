import { supabaseAdmin } from "@/lib/supabase-admin";

type TrainingLog = { date: string; client: string; service: string; training: string; minutes: number };
type Session = {
  id: string;
  dog_id: string;
  title: string;
  completed_at: string | null;
  training_log: TrainingLog | null;
};

export async function getCompletedTrainingSessions(userId: string) {
  const sessions: Session[] = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabaseAdmin.from("admin_training_sessions")
      .select("id, dog_id, title, completed_at, training_log")
      .eq("status", "completed").eq("created_by_clerk_user_id", userId)
      .order("id").range(offset, offset + pageSize - 1);
    if (error) throw error;
    sessions.push(...data);
    if (data.length < pageSize) return sessions;
  }
}

export function currentTrainingLogs(sessions: Session[], now = new Date()) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const [year, month, day] = today.split("-").map(Number);
  const priorYear = year - 3;
  const lastDay = new Date(Date.UTC(priorYear, month, 0)).getUTCDate();
  const since = new Date(Date.UTC(priorYear, month - 1, Math.min(lastDay, day))).toISOString().slice(0, 10);
  return sessions.flatMap(({ training_log: log }) =>
    log && log.date >= since && log.date <= today ? [log] : [],
  ).sort((a, b) => a.date.localeCompare(b.date));
}
