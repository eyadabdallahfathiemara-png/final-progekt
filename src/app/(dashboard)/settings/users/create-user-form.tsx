"use client";

import { useActionState } from "react";
import { createTeamMember } from "@/lib/actions";

export function CreateUserForm() {
  const [state, action, pending] = useActionState(createTeamMember, { error: null as string | null });
  const input = "mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm";
  return <form action={action} className="grid gap-4 sm:grid-cols-2">
    <label className="text-xs">Full name<input name="name" required minLength={2} maxLength={100} className={input} placeholder="Sam Rivera" /></label>
    <label className="text-xs">Work email<input name="email" type="email" required maxLength={254} className={input} placeholder="sam@company.com" /></label>
    <label className="text-xs">Temporary password<input name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" className={input} /><span className="mt-1 block text-[10px] text-[var(--muted)]">At least 12 characters. Share it with the new member securely.</span></label>
    <label className="text-xs">Role<select name="role" defaultValue="SALES_REP" className={input}><option value="SALES_REP">Sales representative</option><option value="MANAGER">Manager</option><option value="ADMIN">Admin</option></select></label>
    {state.error && <p role="alert" className="text-xs text-rose-600 sm:col-span-2">{state.error}</p>}
    <div className="sm:col-span-2"><button disabled={pending} className="rounded-lg bg-[#635bff] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-60">{pending ? "Creating account…" : "Create account"}</button></div>
  </form>;
}
