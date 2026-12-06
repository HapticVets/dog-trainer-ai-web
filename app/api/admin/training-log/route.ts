import { AdminAuthorizationError, requireAdmin } from "@/lib/admin";
import { currentTrainingLogs, getCompletedTrainingSessions } from "@/lib/adminTrainingLog";

function csvCell(value: string | number) {
  const text = String(value);
  const safe = /^[\s]*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export async function GET(request: Request) {
  try {
    const userId = await requireAdmin();
    const sessions = await getCompletedTrainingSessions(userId);
    const details = new URL(request.url).searchParams.get("format") === "details";
    const rows: (string | number)[][] = details
      ? [["Session ID", "Dog profile ID", "Session", "Completed at", "Training date", "Client", "Service", "Training", "Hands-on minutes", "Log status"],
        ...sessions.map(({ id, dog_id, title, completed_at, training_log: log }) =>
          [id, dog_id, title, completed_at ?? "", log?.date ?? "", log?.client ?? "", log?.service ?? "",
            log?.training ?? "", log?.minutes ?? "", log ? "Recorded" : "No client training-log details"])]
      : [["Date", "Client/Facility Name", "Type of Service", "Type of Training", "HandsOnHours", "Assisting Hours"],
        ...currentTrainingLogs(sessions).map(log => {
          const [year, month, day] = log.date.split("-");
          return [month + "/" + day + "/" + year, log.client, log.service, log.training, Number((log.minutes / 60).toFixed(6)), ""];
        })];
    const filename = details ? "patriot-k9-session-records.csv" : "patriot-k9-cpdt-training-log.csv";
    return new Response(rows.map(row => row.map(csvCell).join(",")).join("\r\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="' + filename + '"',
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (error instanceof AdminAuthorizationError) return Response.json({ error: error.message }, { status: error.status });
    console.error("Training log export failed", error);
    return Response.json({ error: "Unable to export training sessions." }, { status: 500 });
  }
}
