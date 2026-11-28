import Link from "next/link";
import { auth } from "@/lib/auth";
import { canSeeAll } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { saveDeal } from "@/lib/actions";

export default async function NewDealPage() {
  const session = await auth();
  if (!session?.user) return null;

  const customers = await prisma.customer.findMany({
    where: canSeeAll(session.user.role) ? {} : { assignedToId: session.user.id },
    orderBy: { name: "asc" },
    select: { id: true, name: true, company: true },
  });

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <Link href="/deals" className="text-xs text-[var(--muted)]">← Pipeline</Link>
        <h1 className="mt-3 text-2xl font-semibold">Create a deal</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Capture an opportunity and the next milestone.</p>
      </div>
      <form action={saveDeal} className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6">
        <label className="block text-xs font-medium">
          Deal title
          <input name="title" required minLength={2} maxLength={160} placeholder="e.g. Annual platform subscription" className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm" />
        </label>
        <label className="block text-xs font-medium">
          Customer
          <select name="customerId" required className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm">
            <option value="">Choose a customer</option>
            {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}{customer.company ? ` · ${customer.company}` : ""}</option>)}
          </select>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-medium">
            Deal value
            <input name="value" type="number" min="1" step="0.01" required placeholder="25000" className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5" />
          </label>
          <label className="text-xs font-medium">
            Probability (%)
            <input name="probability" type="number" min="0" max="100" defaultValue="25" required className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5" />
          </label>
          <label className="text-xs font-medium">
            Expected close date
            <input name="expectedCloseDate" type="date" className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5" />
          </label>
        </div>
        <div className="flex justify-end gap-2 border-t border-[var(--line)] pt-4">
          <Link href="/deals" className="rounded-lg border border-[var(--line)] px-4 py-2 text-xs">Cancel</Link>
          <button className="rounded-lg bg-[#635bff] px-4 py-2 text-xs font-semibold text-white">Save deal</button>
        </div>
      </form>
    </div>
  );
}
