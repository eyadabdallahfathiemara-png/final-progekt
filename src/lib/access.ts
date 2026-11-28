import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export async function currentUser() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return session.user;
}

export function canSeeAll(role: string) { return role === "ADMIN" || role === "MANAGER"; }

export async function isPrimaryAccount(user: { id: string; email?: string | null }) {
  const primaryEmail = (process.env.SEED_ADMIN_EMAIL ?? "eyad.abdallah@gmail.com").trim().toLowerCase();
  if (user.email?.trim().toLowerCase() === primaryEmail) return true;
  const configured = await prisma.user.findUnique({ where: { email: primaryEmail }, select: { id: true } });
  const primary = configured ?? await prisma.user.findFirst({ orderBy: { createdAt: "asc" }, select: { id: true } });
  return primary?.id === user.id;
}
