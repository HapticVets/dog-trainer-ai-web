import Link from "next/link";
import { redirect } from "next/navigation";
import AdminDogWorkspace from "@/components/AdminDogWorkspace";
import AdminTrainingProgress from "@/components/AdminTrainingProgress";
import { AdminAuthorizationError, requireAdmin } from "@/lib/admin";
import { currentTrainingLogs, getCompletedTrainingSessions } from "@/lib/adminTrainingLog";

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ report?: string }> }) {
  let userId;
  try {
    userId = await requireAdmin();
  } catch (error) {
    if (error instanceof AdminAuthorizationError) {
      redirect(error.status === 401 ? "/sign-in" : "/dashboard");
    }
    throw error;
  }

  const { report } = await searchParams;
  if (report === "training") return <TrainingReport userId={userId} />;

  return (
    <>
      <nav aria-label="Admin tools" className="mx-auto flex max-w-7xl flex-wrap gap-2 px-4 pt-5 sm:px-6">
        {[["/admin/litters", "Litters"], ["/admin/trials", "Trial QR Codes"], ["/admin/testimonials", "Testimonials"]].map(([href, label]) => (
          <Link key={href} href={href} className="rounded-lg border border-amber-400/35 px-3 py-2 text-sm font-semibold text-amber-100">{label}</Link>
        ))}
      </nav>
      <nav aria-label="Training exports" className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-4 pt-4 sm:px-6">
        <Link href="/admin?report=training" className="rounded-lg bg-amber-400 px-3 py-2 text-sm font-bold text-black">Print / Save Training Log as PDF</Link>
        <a href="/api/admin/training-log" className="text-sm font-semibold text-amber-200">Export Training Log (CSV)</a>
        <a href="/api/admin/training-log?format=details" className="text-sm font-semibold text-amber-200">Export Session Records (CSV)</a>
      </nav>
      <AdminTrainingProgress userId={userId} />
      <AdminDogWorkspace />
    </>
  );
}

const formatHours = (minutes: number) => (minutes / 60).toLocaleString("en-US", { maximumFractionDigits: 2 });

async function TrainingReport({ userId }: { userId: string }) {
  let logs;
  try {
    logs = currentTrainingLogs(await getCompletedTrainingSessions(userId));
  } catch (error) {
    console.error("Training report unavailable", error);
    return <main className="mx-auto max-w-5xl p-6"><p>Unable to load the training report.</p><Link href="/admin">Back to admin</Link></main>;
  }

  const totals = new Map<string, number>();
  for (const log of logs) totals.set(log.client, (totals.get(log.client) ?? 0) + log.minutes);
  const totalMinutes = logs.reduce((sum, log) => sum + log.minutes, 0);

  return (
    <main id="training-report" className="mx-auto my-6 max-w-5xl bg-white p-6 text-neutral-950 sm:p-10 print:m-0 print:max-w-none print:p-0">
      <style>{"@media print { body:has(#training-report) { background: white !important; } body:has(#training-report) header, body:has(#training-report) footer { display: none !important; } #training-report tr { break-inside: avoid; } #training-report thead { display: table-header-group; } }"}</style>
      <div className="mb-6 print:hidden">
        <Link href="/admin" className="font-semibold underline">Back to admin</Link>
        <p className="mt-2 text-sm">Press Ctrl+P on Windows or Command+P on Mac, then choose Save as PDF.</p>
      </div>
      <p className="text-sm font-semibold">Patriot K9 Command</p>
      <h1 className="mt-1 text-2xl font-bold">CPDT-KA Hands-On Training Log</h1>
      <p className="mt-2">{formatHours(totalMinutes)} hands-on hours across {logs.length} documented sessions in the last three years.</p>
      {logs.length === 0 ? (
        <p className="mt-5">No completed sessions have training log details in this reporting period.</p>
      ) : (
        <>
          <h2 className="mt-6 text-lg font-semibold">Hours by client</h2>
          <ul className="mb-6 mt-2 space-y-1">
            {Array.from(totals).sort(([a], [b]) => a.localeCompare(b)).map(([client, minutes]) => (
              <li key={client}>{client} — {formatHours(minutes)} hours</li>
            ))}
          </ul>
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full border-collapse text-left text-sm">
              <thead><tr>{["Date", "Client", "Service", "Skills trained", "Active minutes"].map(label => (
                <th key={label} scope="col" className="border-b border-neutral-500 p-2">{label}</th>
              ))}</tr></thead>
              <tbody>{logs.map((log, index) => (
                <tr key={index} className="align-top">
                  <td className="whitespace-nowrap border-b border-neutral-300 p-2">{log.date}</td>
                  <td className="border-b border-neutral-300 p-2">{log.client}</td>
                  <td className="border-b border-neutral-300 p-2">{log.service}</td>
                  <td className="border-b border-neutral-300 p-2">{log.training}</td>
                  <td className="border-b border-neutral-300 p-2">{log.minutes}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
