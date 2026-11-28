"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import { Bell, Menu, Moon, Search, Sun } from "lucide-react";
import { signOut } from "next-auth/react";
import { saveThemePreference } from "@/lib/actions";

type SearchResult = { id: string; title: string; subtitle: string; type: string; href: string };

function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) { setResults([]); setLoading(false); return; }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Search failed");
        const data = await response.json() as { results: SearchResult[] };
        setResults(data.results);
      } catch {
        if (!controller.signal.aborted) setResults([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); inputRef.current?.focus(); setOpen(true); }
      if (event.key === "Escape") { setOpen(false); inputRef.current?.blur(); }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  return <div className="relative w-[min(42vw,260px)] min-w-[135px]">
    <div className="flex items-center gap-2 rounded-lg border border-[var(--line)] px-3 py-2 text-xs text-[var(--muted)] focus-within:border-[#aaa5ff]">
      <Search size={14} className="shrink-0" />
      <input ref={inputRef} value={query} onChange={event => setQuery(event.target.value)} onFocus={() => setOpen(true)} placeholder="Search anything..." aria-label="Search customers, deals, and tasks" className="min-w-0 flex-1 bg-transparent text-xs text-[var(--foreground)] outline-none placeholder:text-[var(--muted)]" />
    </div>
    {open && query.trim().length >= 2 && <div className="absolute left-0 top-11 z-50 max-h-[min(65vh,420px)] w-[min(88vw,380px)] overflow-y-auto rounded-xl border border-[var(--line)] bg-[var(--surface)] p-2 shadow-xl">
      {loading && <p className="px-3 py-3 text-xs text-[var(--muted)]">Searching…</p>}
      {!loading && results.map(result => <Link key={`${result.type}-${result.id}`} href={result.href} onClick={() => setOpen(false)} className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 hover:bg-[var(--background)]"><span className="min-w-0"><span className="block truncate text-xs font-medium text-[var(--foreground)]">{result.title}</span><span className="mt-0.5 block truncate text-[10px] text-[var(--muted)]">{result.subtitle}</span></span><span className="shrink-0 rounded bg-[var(--background)] px-2 py-1 text-[9px] text-[var(--muted)]">{result.type}</span></Link>)}
      {!loading && results.length === 0 && <p className="px-3 py-3 text-xs text-[var(--muted)]">No matching records.</p>}
    </div>}
  </div>;
}

const mobileWorkspaceItems: [string, string][] = [["Dashboard","/dashboard"],["Customers","/customers"],["Deals","/deals"],["Tasks","/tasks"],["Calendar","/calendar"],["AI assistant","/ai-assistant"]];

export function Topbar({ name, showTeamActivity }: { name: string; showTeamActivity: boolean }) {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const manageItems: [string, string][] = showTeamActivity ? [["Settings","/settings"],["Team activity","/team-activity"]] : [["Settings","/settings"]];

  async function toggleTheme() {
    const previous = resolvedTheme === "dark" ? "dark" : "light";
    const next = previous === "dark" ? "light" : "dark";
    setTheme(next);
    try { await saveThemePreference(next); }
    catch { setTheme(previous); }
  }

  return <header className="relative z-30 flex h-[68px] items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--surface)] px-4 md:px-8">
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <details className="relative md:hidden"><summary aria-label="Open navigation" className="list-none cursor-pointer text-[var(--muted)]"><Menu size={20} /></summary><nav className="absolute left-0 top-8 z-50 w-48 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-2 shadow-xl">{mobileWorkspaceItems.map(([label,href])=><Link key={href} href={href} onClick={event => event.currentTarget.closest("details")?.removeAttribute("open")} aria-current={pathname===href?"page":undefined} className={`block rounded-lg px-3 py-2 text-xs hover:bg-[var(--background)] ${pathname===href?"bg-[var(--background)] font-semibold text-[var(--foreground)]":"text-[var(--muted)]"}`}>{label}</Link>)}<div className="px-3 pb-1 pt-3 text-[9px] font-semibold uppercase tracking-[.12em] text-[var(--muted)]">Manage</div>{manageItems.map(([label,href])=><Link key={href} href={href} onClick={event => event.currentTarget.closest("details")?.removeAttribute("open")} aria-current={pathname===href?"page":undefined} className={`block rounded-lg px-3 py-2 text-xs hover:bg-[var(--background)] ${pathname===href?"bg-[var(--background)] font-semibold text-[var(--foreground)]":"text-[var(--muted)]"}`}>{label}</Link>)}</nav></details>
      <GlobalSearch />
    </div>
    <div className="flex shrink-0 items-center gap-1 sm:gap-2"><button className="flex size-9 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--background)]" aria-label="Notifications"><Bell size={17} /></button><button className="flex size-9 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--background)]" aria-label="Toggle theme" onClick={() => void toggleTheme()}>{mounted && resolvedTheme === "dark" ? <Sun size={17} /> : <Moon size={17} />}</button><div className="ml-1 h-7 border-l border-[var(--line)]" /><button onClick={() => signOut({ callbackUrl: "/login" })} className="ml-1 flex items-center gap-2 rounded-lg px-1.5 py-1.5 text-xs font-medium hover:bg-[var(--background)] sm:ml-2 sm:px-2"><span className="flex size-7 items-center justify-center rounded-full bg-[#e8e6ff] text-[10px] font-bold text-[#5149d8]">{name.split(" ").map(part => part[0]).slice(0,2).join("")}</span><span className="hidden sm:block">{name}</span></button></div>
  </header>;
}
