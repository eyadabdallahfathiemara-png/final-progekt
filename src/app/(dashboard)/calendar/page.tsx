import { auth } from "@/lib/auth";
import { canSeeAll } from "@/lib/access";
import { deleteCalendarEvent } from "@/lib/actions";
import { prisma } from "@/lib/prisma";
import { CalendarEventForm } from "./event-form";

type CalendarItem = { id: string; title: string; date: Date; type: string; description: string | null; isEvent: boolean };

export default async function CalendarPage() {
  const session = await auth();
  if (!session?.user) return null;
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  const scope = canSeeAll(session.user.role) ? {} : { assignedToId: session.user.id };
  const [events, tasks, deals] = await Promise.all([
    prisma.calendarEvent.findMany({ where: { userId: session.user.id, startAt: { gte: monthStart, lte: monthEnd } }, orderBy: { startAt: "asc" } }),
    prisma.task.findMany({ where: { ...scope, dueDate: { gte: monthStart, lte: monthEnd }, status: { notIn: ["COMPLETED", "CANCELLED"] } }, orderBy: { dueDate: "asc" }, select: { id: true, title: true, dueDate: true, priority: true } }),
    prisma.deal.findMany({ where: { ...scope, expectedCloseDate: { gte: monthStart, lte: monthEnd }, stage: { notIn: ["WON", "LOST"] } }, orderBy: { expectedCloseDate: "asc" }, select: { id: true, title: true, expectedCloseDate: true, value: true } }),
  ]);
  const items: CalendarItem[] = [
    ...events.map(event => ({ id: event.id, title: event.title, date: event.startAt, type: "Event", description: event.description, isEvent: true })),
    ...tasks.filter(task => task.dueDate).map(task => ({ id: task.id, title: task.title, date: task.dueDate!, type: `Task · ${task.priority.toLowerCase()}`, description: null, isEvent: false })),
    ...deals.filter(deal => deal.expectedCloseDate).map(deal => ({ id: deal.id, title: deal.title, date: deal.expectedCloseDate!, type: "Deal closing", description: null, isEvent: false })),
  ].sort((a, b) => a.date.getTime() - b.date.getTime());
  const offset = monthStart.getDay();
  const daysInMonth = monthEnd.getDate();

  return <div className="space-y-6">
    <div><p className="text-xs text-[var(--muted)]">Workspace / CRM</p><h1 className="mt-2 text-2xl font-semibold">Calendar</h1><p className="mt-1 text-sm text-[var(--muted)]">Events, tasks and deal milestones in one view.</p></div>
    <div className="grid gap-5 xl:grid-cols-[1.3fr_.9fr]">
      <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-sm font-semibold">{now.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h2><p className="mt-1 text-[10px] text-[var(--muted)]">Monthly view · weekdays start Sunday</p></div><span className="rounded-lg bg-[var(--background)] px-3 py-2 text-xs">{items.length} items</span></div>
        <div className="grid grid-cols-7 gap-1">{["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(day=><div key={day} className="py-2 text-center text-[10px] font-medium text-[var(--muted)]">{day}</div>)}{Array.from({ length: offset }, (_, i) => <span key={`blank-${i}`} />)}{Array.from({ length: daysInMonth }, (_, i) => { const day = i + 1; const daily = items.filter(item => item.date.getDate() === day); return <div key={day} className={`min-h-[78px] rounded-lg border p-1.5 ${day === now.getDate() ? "border-[#635bff] bg-[#efeeff] dark:bg-[#27243f]" : "border-[var(--line)]"}`}><span className={`text-[10px] ${day === now.getDate() ? "font-bold text-[#635bff]" : "text-[var(--muted)]"}`}>{day}</span><div className="mt-1 space-y-1">{daily.slice(0, 2).map((item, index) => <div key={`${item.id}-${index}`} title={item.title} className={`truncate rounded px-1 py-0.5 text-[8px] ${item.type === "Event" ? "bg-violet-100 text-violet-700" : item.type.startsWith("Task") ? "bg-sky-100 text-sky-700" : "bg-amber-100 text-amber-700"}`}>{item.title}</div>)}</div></div>; })}</div>
        <div className="mt-4 flex flex-wrap gap-4 text-[10px] text-[var(--muted)]"><span>🟣 Events</span><span>🔵 Tasks</span><span>🟠 Deal closings</span></div>
      </section>
      <div className="space-y-5">
        <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5"><h2 className="text-sm font-semibold">Add an event</h2><CalendarEventForm /></section>
        <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)]"><div className="border-b border-[var(--line)] px-5 py-4"><h2 className="text-sm font-semibold">This month</h2><p className="mt-1 text-[10px] text-[var(--muted)]">{items.length} upcoming items</p></div><div className="max-h-[410px] divide-y divide-[var(--line)] overflow-y-auto">{items.map(item=><div key={`${item.type}-${item.id}`} className="flex gap-3 px-5 py-3"><div className="w-10 shrink-0 text-center"><strong className="block text-sm">{item.date.getDate()}</strong><span className="text-[9px] uppercase text-[var(--muted)]">{item.date.toLocaleDateString("en-US", { month: "short" })}</span></div><div className="min-w-0 flex-1"><p className="truncate text-xs font-medium">{item.title}</p><p className="mt-1 text-[10px] text-[var(--muted)]">{item.type} · {item.date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</p>{item.description&&<p className="mt-1 text-[10px] text-[var(--muted)]">{item.description}</p>}</div>{item.isEvent&&<form action={deleteCalendarEvent}><input type="hidden" name="id" value={item.id}/><button className="text-[10px] text-rose-600">Delete</button></form>}</div>)}{!items.length&&<p className="p-5 text-xs text-[var(--muted)]">Nothing scheduled for this month.</p>}</div></section>
      </div>
    </div>
  </div>;
}
