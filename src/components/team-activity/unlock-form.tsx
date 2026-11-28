"use client";

import { useActionState } from "react";
import { unlockTeamActivity } from "@/lib/actions";

export function UnlockTeamActivityForm() {
  const [state, action, pending] = useActionState(unlockTeamActivity, { error: null as string | null });

  return <form action={action} className="mx-auto mt-6 max-w-sm space-y-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5">
    <label className="block text-xs font-medium">
      Account password
      <input name="password" type="password" required autoComplete="current-password" className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm" />
    </label>
    {state.error && <p role="alert" className="text-xs text-rose-600">{state.error}</p>}
    <button disabled={pending} className="w-full rounded-lg bg-[#635bff] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-60">
      {pending ? "Checking password…" : "Unlock team activity"}
    </button>
  </form>;
}
