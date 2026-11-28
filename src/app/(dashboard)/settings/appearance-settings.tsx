"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { saveThemePreference } from "@/lib/actions";

type Theme = "light" | "dark" | "system";

export function AppearanceSettings({ initialTheme }: { initialTheme: Theme }) {
  const { setTheme } = useTheme();
  const [theme, setLocalTheme] = useState<Theme>(initialTheme);
  const [error, setError] = useState("");

  useEffect(() => { setTheme(initialTheme); }, [initialTheme, setTheme]);

  async function changeTheme(value: Theme) {
    const previous = theme;
    setLocalTheme(value); setTheme(value); setError("");
    try { await saveThemePreference(value); }
    catch { setLocalTheme(previous); setTheme(previous); setError("Could not save your appearance preference. Try again."); }
  }

  return <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5"><h2 className="text-sm font-semibold">Appearance</h2><p className="mt-1 text-xs text-[var(--muted)]">Your selected theme is saved to your account.</p><div className="mt-4 flex flex-wrap items-center gap-3"><label className="text-xs">Theme<select name="theme" value={theme} onChange={event => void changeTheme(event.target.value as Theme)} className="ml-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2"><option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option></select></label>{error&&<p role="alert" className="text-xs text-rose-600">{error}</p>}</div></section>;
}
