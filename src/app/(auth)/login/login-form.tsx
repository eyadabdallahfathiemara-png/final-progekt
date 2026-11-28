"use client";
import { useActionState } from "react";
import { loginAction } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, { error: null as string | null });
  return <form action={action} className="space-y-4"><label className="block text-xs font-medium">Work email<input name="email" type="email" required autoComplete="email" placeholder="you@company.com" className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm outline-none focus:border-[#635bff]"/></label><label className="block text-xs font-medium">Password<input name="password" type="password" required autoComplete="current-password" placeholder="Enter your password" className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm outline-none focus:border-[#635bff]"/></label>{state.error&&<p role="alert" className="text-xs text-rose-600">{state.error}</p>}<button disabled={pending} className="w-full rounded-lg bg-[#635bff] py-2.5 text-sm font-semibold text-white transition hover:bg-[#554ce8] disabled:opacity-60">{pending?"Signing in…":"Sign in to Northstar"}</button></form>;
}
