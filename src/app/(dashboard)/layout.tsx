import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { isPrimaryAccount } from "@/lib/access";

export default async function DashboardLayout({children}:{children:React.ReactNode}) {
  const session = await auth(); if (!session?.user) redirect("/login");
  const primary = await isPrimaryAccount(session.user);
  return <div className="flex min-h-screen"><Sidebar isPrimaryAccount={primary}/><div className="min-w-0 flex-1"><Topbar name={session.user.name??"Team member"} showTeamActivity={primary}/><main className="mx-auto w-full max-w-[1500px] p-5 md:p-8">{children}</main></div></div>;
}
