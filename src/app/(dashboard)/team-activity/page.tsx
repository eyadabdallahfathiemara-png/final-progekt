import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { auth } from "@/lib/auth";
import { isPrimaryAccount } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { TEAM_ACTIVITY_COOKIE, getTeamActivityAccessExpiry } from "@/lib/team-activity-access";
import { UnlockTeamActivityForm } from "@/components/team-activity/unlock-form";
import { TeamActivitySessionExpiry } from "@/components/team-activity/session-expiry";
import { lockTeamActivity } from "@/lib/actions";

const roleLabel: Record<string, string> = { ADMIN: "Admin", MANAGER: "Manager", SALES_REP: "Sales representative" };
type TeamAuditEvent = { actorId: string; actorName: string; actorEmail: string; actorRole: string; action: string; entityType: string; entityId: string | null; summary: string };

export default async function TeamActivityPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!(await isPrimaryAccount(session.user))) redirect("/dashboard");

  const cookieStore = await cookies();
  const expiresAt = getTeamActivityAccessExpiry(cookieStore.get(TEAM_ACTIVITY_COOKIE)?.value, session.user.id);

  if (expiresAt === null) return <div className="mx-auto max-w-4xl space-y-5">
    <div>
      <Link href="/settings/users" className="text-xs text-[var(--muted)]">← Team members</Link>
      <h1 className="mt-3 text-2xl font-semibold">Team activity</h1>
      <p className="mt-1 text-sm text-[var(--muted)]">Enter the primary account password to view team actions.</p>
    </div>
    <UnlockTeamActivityForm />
  </div>;

  const auditRows = await prisma.activity.findMany({
    where: { description: { startsWith: "[TEAM_AUDIT]" } },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { id: true, description: true, createdAt: true },
  });
  const auditLogs = auditRows.flatMap((row) => {
    try {
      const event = JSON.parse(row.description.slice("[TEAM_AUDIT]".length)) as TeamAuditEvent;
      return [{ ...event, id: row.id, createdAt: row.createdAt }];
    } catch {
      return [];
    }
  });

  return <div className="mx-auto max-w-4xl space-y-5">
    <TeamActivitySessionExpiry expiresAt={expiresAt} />
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <Link href="/settings/users" className="text-xs text-[var(--muted)]">← Team members</Link>
        <h1 className="mt-3 text-2xl font-semibold">Team activity</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Recent changes made by your team.</p>
      </div>
      <form action={lockTeamActivity}><button className="rounded-lg border border-[var(--line)] px-3 py-2 text-xs font-medium">Lock now</button></form>
    </div>
    <section className="overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)]">
      <div className="border-b border-[var(--line)] px-5 py-4">
        <h2 className="text-sm font-semibold">Recent actions</h2>
        <p className="mt-1 text-[11px] text-[var(--muted)]">Latest 100 actions · timestamps use Cairo time</p>
      </div>
      <div className="divide-y divide-[var(--line)]">
        {auditLogs.map((entry) => <div key={entry.id} className="grid gap-2 px-5 py-3 sm:grid-cols-[minmax(150px,1fr)_minmax(0,2fr)_auto] sm:items-center">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium">{entry.actorName} <span className="font-normal text-[var(--muted)]">· {roleLabel[entry.actorRole] ?? entry.actorRole}</span></p>
            <p className="truncate text-[10px] text-[var(--muted)]">{entry.actorEmail}</p>
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs">{entry.summary}</p>
            <p className="mt-1 text-[9px] uppercase tracking-wide text-[var(--muted)]">{entry.action} · {entry.entityType.replaceAll("_", " ")}</p>
          </div>
          <time className="text-[10px] text-[var(--muted)]" dateTime={entry.createdAt.toISOString()}>{entry.createdAt.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" })}</time>
        </div>)}
        {!auditLogs.length && <p className="p-10 text-center text-xs text-[var(--muted)]">No team activity recorded yet.</p>}
      </div>
    </section>
  </div>;
}
