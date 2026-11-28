"use client";

import Link from "next/link";
import { useActionState } from "react";
import { createCustomer } from "@/lib/actions";

const fields = [
  ["name", "Full name", "text", "e.g. Jamie Rivera"],
  ["email", "Email address", "email", "jamie@company.com"],
  ["company", "Company", "text", "Company name"],
  ["position", "Position", "text", "Job title"],
  ["phone", "Phone number", "tel", "+1 (555) 000-0000"],
  ["address", "Address", "text", "City, country"],
] as const;

export function NewCustomerForm() {
  const [state, action, pending] = useActionState(createCustomer, { error: null as string | null });

  return <form action={action} className="space-y-5 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6">
    <div className="grid gap-4 sm:grid-cols-2">{fields.map(([name, label, type, placeholder]) => <label key={name} className="text-xs font-medium">{label}<input name={name} type={type} placeholder={placeholder} required={name === "name"} className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm outline-none focus:border-[#635bff]" /></label>)}
      <label className="text-xs font-medium">Status<select name="status" defaultValue="LEAD" className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm outline-none focus:border-[#635bff]">{[["LEAD","Lead"],["PROSPECT","Prospect"],["ACTIVE","Active"],["INACTIVE","Inactive"]].map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
      <label className="text-xs font-medium">Source<select name="source" defaultValue="OTHER" className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm outline-none focus:border-[#635bff]">{[["WEBSITE","Website"],["REFERRAL","Referral"],["LINKEDIN","LinkedIn"],["EVENT","Event"],["COLD_CALL","Cold call"],["OTHER","Other"]].map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
    </div>
    {state.error && <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600">{state.error}</p>}
    <div className="flex justify-end gap-2 border-t border-[var(--line)] pt-4"><Link href="/customers" className="rounded-lg border border-[var(--line)] px-4 py-2 text-xs">Cancel</Link><button disabled={pending} className="rounded-lg bg-[#635bff] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60">{pending ? "Saving…" : "Save customer"}</button></div>
  </form>;
}
