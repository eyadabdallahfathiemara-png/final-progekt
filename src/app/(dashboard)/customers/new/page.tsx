import Link from "next/link";
import { saveCustomer } from "@/lib/actions";

const fields = [
  ["name", "Full name", "text", "e.g. Jamie Rivera"],
  ["email", "Email address", "email", "jamie@company.com"],
  ["phone", "Phone number", "tel", "+1 (555) 000-0000"],
  ["address", "Address", "text", "City, country"],
] as const;

export default function NewCustomerPage() {
  return <div className="mx-auto max-w-3xl space-y-6">
    <div><Link href="/customers" className="text-xs text-[var(--muted)]">← Customers</Link><h1 className="mt-3 text-2xl font-semibold">Add a customer</h1><p className="mt-1 text-sm text-[var(--muted)]">Add a new relationship to your workspace.</p></div>
    <form action={saveCustomer} className="space-y-5 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6">
      <div className="grid gap-4 sm:grid-cols-2">{fields.map(([name, label, type, placeholder]) => <label key={name} className="text-xs font-medium">{label}<input name={name} type={type} placeholder={placeholder} required={name === "name"} className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm outline-none focus:border-[#635bff]" /></label>)}</div>
      <div className="flex justify-end gap-2 border-t border-[var(--line)] pt-4"><Link href="/customers" className="rounded-lg border border-[var(--line)] px-4 py-2 text-xs">Cancel</Link><button className="rounded-lg bg-[#635bff] px-4 py-2 text-xs font-semibold text-white">Save customer</button></div>
    </form>
  </div>;
}
