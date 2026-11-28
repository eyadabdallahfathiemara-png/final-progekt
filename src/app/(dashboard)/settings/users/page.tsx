import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteTeamMember } from "@/lib/actions";
import { ConfirmDeleteForm } from "@/components/ui/confirm-delete-form";
import { CreateUserForm } from "./create-user-form";

const roleLabel: Record<string, string> = { ADMIN: "Admin", MANAGER: "Manager", SALES_REP: "Sales representative" };

export default async function TeamMembersPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMIN") redirect("/dashboard");

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });
  const primaryEmail = (process.env.SEED_ADMIN_EMAIL ?? "eyad.abdallah@gmail.com").trim().toLowerCase();
  const primaryAccount = users.find((user) => user.email.trim().toLowerCase() === primaryEmail)
    ?? users[0];

  return <div className="mx-auto max-w-4xl space-y-6">
    <div>
      <Link href="/settings" className="text-xs text-[var(--muted)]">← Settings</Link>
      <h1 className="mt-3 text-2xl font-semibold">Team members</h1>
      <p className="mt-1 text-sm text-[var(--muted)]">Add people to your workspace and assign their access role.</p>
    </div>

    <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5">
      <h2 className="text-sm font-semibold">Add a team member</h2>
      <p className="mb-5 mt-1 text-xs text-[var(--muted)]">Their account is ready as soon as you create it.</p>
      <CreateUserForm />
    </section>

    <section className="overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)]">
      <div className="border-b border-[var(--line)] px-5 py-4">
        <h2 className="text-sm font-semibold">Workspace accounts</h2>
        <p className="mt-1 text-[11px] text-[var(--muted)]">{users.length} members</p>
      </div>
      <div className="divide-y divide-[var(--line)]">
        {users.map((user) => {
          const isPrimary = user.id === primaryAccount?.id;
          const isCurrent = user.id === session.user.id;
          return <div key={user.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
            <span className="flex size-9 items-center justify-center rounded-full bg-[#efeeff] text-[10px] font-bold text-[#635bff]">
              {user.name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()}
            </span>
            <div className="min-w-44 flex-1">
              <p className="text-xs font-semibold">{user.name}</p>
              <p className="mt-1 text-[10px] text-[var(--muted)]">{user.email}</p>
            </div>
            <span className="rounded-full bg-[var(--background)] px-2.5 py-1 text-[10px]">{roleLabel[user.role]}</span>
            {isPrimary && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] text-emerald-700">Primary account</span>}
            {isCurrent && !isPrimary && <span className="text-[10px] text-[var(--muted)]">You</span>}
            <span className="text-[10px] text-[var(--muted)]">Joined {user.createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
            {!isPrimary && !isCurrent && <ConfirmDeleteForm
              action={deleteTeamMember}
              id={user.id}
              label="Delete account"
              confirmation={`Remove ${user.name}'s workspace account? Their assigned customers, deals, tasks, notes, and activity will be transferred to the primary account. Their AI chats, calendar events, and notifications will be deleted. This cannot be undone.`}
            />}
          </div>;
        })}
      </div>
    </section>

  </div>;
}
