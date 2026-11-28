import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updatePassword, updatePreferences, updateProfile } from "@/lib/actions";
import { AppearanceSettings } from "./appearance-settings";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user) return null;
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) return null;
  const input = "mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm";

  return <div className="mx-auto max-w-4xl space-y-6">
    <div><p className="text-xs text-[var(--muted)]">Workspace / Preferences</p><h1 className="mt-2 text-2xl font-semibold">Settings</h1><p className="mt-1 text-sm text-[var(--muted)]">Manage your profile and workspace preferences.</p></div>
    <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5"><h2 className="text-sm font-semibold">Profile</h2><p className="mt-1 text-xs text-[var(--muted)]">Your details are used across your workspace.</p><form action={updateProfile} className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-xs">Full name<input name="name" required defaultValue={user.name} className={input}/></label><label className="text-xs">Email address<input name="email" type="email" required defaultValue={user.email} className={input}/></label><div className="flex items-end"><button className="rounded-lg bg-[#635bff] px-4 py-2.5 text-xs font-semibold text-white">Save profile</button></div></form></section>
    <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5"><h2 className="text-sm font-semibold">Change password</h2><form action={updatePassword} className="mt-4 grid gap-4 sm:grid-cols-3"><label className="text-xs">Current password<input name="currentPassword" type="password" required className={input}/></label><label className="text-xs">New password<input name="newPassword" type="password" minLength={10} required className={input}/></label><div className="flex items-end"><button className="rounded-lg border border-[var(--line)] px-4 py-2.5 text-xs font-medium">Update password</button></div></form></section>
    <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5"><h2 className="text-sm font-semibold">Notifications</h2><p className="mt-1 text-xs text-[var(--muted)]">Choose which updates you want to receive.</p><form action={updatePreferences} className="mt-4 space-y-3"><input type="hidden" name="theme" value={user.theme}/>{[["notificationsEnabled","In-app notifications",user.notificationsEnabled],["emailNotifications","Email notifications",user.emailNotifications],["taskReminders","Task reminders",user.taskReminders]].map(([name,label,checked])=><label key={String(name)} className="flex items-center justify-between border-b border-[var(--line)] py-2 text-xs"><span>{String(label)}</span><input type="checkbox" name={String(name)} defaultChecked={Boolean(checked)} className="size-4 accent-[#635bff]"/></label>)}<button className="mt-2 rounded-lg bg-[#635bff] px-4 py-2.5 text-xs font-semibold text-white">Save notifications</button></form></section>
    <AppearanceSettings initialTheme={user.theme as "light"|"dark"|"system"}/>
  </div>;
}
