"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { saveCalendarEvent } from "@/lib/actions";

export function CalendarEventForm() {
  const [state, action, pending] = useActionState(saveCalendarEvent, { error: null as string | null, success: false });
  const [clientError, setClientError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const input = "mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2";

  useEffect(() => { if (state.success) { formRef.current?.reset(); setClientError(""); } }, [state.success]);

  function validateAndConvert(event: FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    const values = new FormData(form);
    const start = new Date(String(values.get("startLocal"))).getTime();
    const end = new Date(String(values.get("endLocal"))).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end)) { event.preventDefault(); setClientError("اختاري وقت بداية ونهاية صالحين."); return; }
    if (end <= start) { event.preventDefault(); setClientError("اختاري وقت نهاية بعد وقت البداية."); return; }
    (form.elements.namedItem("startAt") as HTMLInputElement).value = new Date(start).toISOString();
    (form.elements.namedItem("endAt") as HTMLInputElement).value = new Date(end).toISOString();
    setClientError("");
  }

  return <form ref={formRef} action={action} onSubmit={validateAndConvert} className="mt-4 space-y-3">
    <input type="hidden" name="startAt"/><input type="hidden" name="endAt"/>
    <label className="block text-xs">Event title<input name="title" required minLength={2} maxLength={160} placeholder="Customer check-in" className={input}/></label>
    <label className="block text-xs">Description<input name="description" maxLength={1000} className={input}/></label>
    <label className="block text-xs">Starts<input name="startLocal" required type="datetime-local" className={input}/></label>
    <label className="block text-xs">Ends<input name="endLocal" required type="datetime-local" className={input}/></label>
    {(clientError||state.error)&&<p role="alert" className="text-xs text-rose-600">{clientError||state.error}</p>}
    {state.success&&<p role="status" className="text-xs text-emerald-600">Event saved.</p>}
    <button disabled={pending} className="rounded-lg bg-[#635bff] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60">{pending?"Saving…":"Save event"}</button>
  </form>;
}
