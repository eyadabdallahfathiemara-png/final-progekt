import Link from "next/link";
import { Activity, Bot, CalendarDays, ChartNoAxesCombined, CheckSquare2, ChevronLeft, CircleUserRound, Gem, LayoutDashboard, Settings2, UsersRound } from "lucide-react";
import { auth } from "@/lib/auth";

const items = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Customers", href: "/customers", icon: UsersRound },
  { label: "Deals", href: "/deals", icon: Gem },
  { label: "Tasks", href: "/tasks", icon: CheckSquare2 },
  { label: "Calendar", href: "/calendar", icon: CalendarDays },
  { label: "AI assistant", href: "/ai-assistant", icon: Bot },
];

export async function Sidebar({ isPrimaryAccount }: { isPrimaryAccount: boolean }) {
  const session = await auth();
  return <aside className="hidden w-[248px] shrink-0 border-r border-[var(--line)] bg-[var(--surface)] px-4 py-5 md:flex md:flex-col">
    <Link href="/dashboard" className="mb-9 flex items-center gap-3 px-2"><span className="flex size-9 items-center justify-center rounded-xl bg-[#635bff] text-white"><ChartNoAxesCombined size={19}/></span><span><strong className="block text-[15px] tracking-tight">northstar</strong><span className="text-[10px] uppercase tracking-[.16em] text-[var(--muted)]">Revenue workspace</span></span></Link>
    <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[.15em] text-[var(--muted)]">Workspace</div>
    <nav className="space-y-1">{items.map(({label,href,icon:Icon})=><Link key={href} href={href} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium text-[var(--muted)] transition hover:bg-[var(--background)] hover:text-[var(--foreground)]"><Icon size={17} strokeWidth={1.8}/>{label}{label==="Tasks"&&<span className="ml-auto rounded-md bg-[var(--background)] px-1.5 py-0.5 text-[10px]">↗</span>}</Link>)}</nav>
    <div className="mt-8 px-3 pb-2 text-[10px] font-semibold uppercase tracking-[.15em] text-[var(--muted)]">Manage</div><nav><Link href="/settings" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium text-[var(--muted)] transition hover:bg-[var(--background)] hover:text-[var(--foreground)]"><Settings2 size={17} strokeWidth={1.8}/>Settings</Link>{session?.user?.role==="ADMIN"&&<Link href="/settings/users" className="mt-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium text-[var(--muted)] transition hover:bg-[var(--background)] hover:text-[var(--foreground)]"><UsersRound size={17} strokeWidth={1.8}/>Team members</Link>}{isPrimaryAccount&&<Link href="/team-activity" className="mt-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium text-[var(--muted)] transition hover:bg-[var(--background)] hover:text-[var(--foreground)]"><Activity size={17} strokeWidth={1.8}/>Team activity</Link>}</nav>
    <div className="mt-auto rounded-xl border border-[var(--line)] bg-[var(--background)] p-3"><div className="flex items-center gap-2"><CircleUserRound size={30} className="text-[var(--muted)]"/><div className="min-w-0"><p className="truncate text-xs font-semibold">{session?.user?.name ?? "Team member"}</p><p className="text-[10px] capitalize text-[var(--muted)]">{session?.user?.role?.toLowerCase().replace("_", " ")}</p></div><ChevronLeft className="ml-auto rotate-180 text-[var(--muted)]" size={14}/></div></div>
    <div className="mt-3 flex items-center gap-2 px-2 text-[10px] text-[var(--muted)]"><Activity size={12}/>All systems operational</div>
  </aside>;
}
