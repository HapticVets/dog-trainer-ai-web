import { currentTrainingLogs, getCompletedTrainingSessions } from "@/lib/adminTrainingLog";

export default async function AdminTrainingProgress({ userId }: { userId: string }) {
  try {
    const sessions = await getCompletedTrainingSessions(userId);
    const minutes = currentTrainingLogs(sessions).reduce((sum, log) => sum + log.minutes, 0);
    const hours = minutes / 60;
    const display = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 2 });
    return (
      <section className="mx-auto mt-4 max-w-7xl px-4 sm:px-6" aria-labelledby="training-goal">
        <div className="rounded-xl border border-neutral-800 p-4">
          <h2 id="training-goal" className="font-semibold text-white">CPDT-KA training goal</h2>
          <p className="mt-1 text-sm text-neutral-200">{display(hours)} of 300 hands-on hours logged in the last three years</p>
          <progress aria-label="CPDT-KA hands-on training hours" max={300} value={Math.min(hours, 300)} className="mt-2 w-full accent-amber-400" />
          <p className="text-sm text-neutral-400">
            {hours >= 225 ? "225-hour hands-on minimum reached." : display(225 - hours) + " hours to the hands-on minimum."}
            {" "}{hours >= 300 ? "300-hour goal reached." : display(300 - hours) + " hours to the 300-hour goal."}
          </p>
        </div>
      </section>
    );
  } catch (error) {
    console.error("Training progress unavailable", error);
    return <p className="px-6 py-4 text-sm text-neutral-400">Training goal progress is temporarily unavailable.</p>;
  }
}
