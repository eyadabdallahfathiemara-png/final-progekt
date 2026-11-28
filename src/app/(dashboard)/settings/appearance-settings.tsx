"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { saveThemePreference } from "@/lib/actions";

type Theme = "light" | "dark" | "system";

export function AppearanceSettings({ initialTheme }: { initialTheme: Theme }) {
  const { setTheme } = useTheme();
  const [theme, setLocalTheme] = useState<Theme>(initialTheme);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { setLocalTheme(initialTheme); setTheme(initialTheme); }, [initialTheme, setTheme]);

  async function changeTheme(value: Theme) {
    if (saving || value === theme) return;
    const previous = theme;
    setSaving(true);
    setLocalTheme(value);
    setTheme(value);
    setError("");
    try {
      await saveThemePreference(value);
    } catch {
      setLocalTheme(previous);
      setTheme(previous);
      setError("Could not save your appearance preference. Try again.");
    } finally {
      setSaving(false);
    }
  }

  const options: { value: Theme; label: string }[] = [
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
    { value: "system", label: "System" },
  ];

  return <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5">
    <h2 className="text-sm font-semibold">Appearance</h2>
    <p className="mt-1 text-xs text-[var(--muted)]">Your selected theme is saved to your account.</p>
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <div role="group" aria-label="Theme" className="flex gap-2">
        {options.map(option => <button key={option.value} type="button" disabled={saving} aria-pressed={theme === option.value} onClick={() => void changeTheme(option.value)} className={`rounded-lg border px-3 py-2 text-xs transition disabled:cursor-wait disabled:opacity-60 ${theme === option.value ? "border-[#635bff] bg-[#635bff] font-semibold text-white" : "border-[var(--line)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--background)]"}`}>
          {option.label}
        </button>)}
      </div>
      {saving && <p role="status" aria-live="polite" className="text-xs text-[var(--muted)]">Saving…</p>}
      {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
    </div>
  </section>;
}
