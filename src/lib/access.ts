import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export async function currentUser() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return session.user;
}

export function canSeeAll(role: string) { return role === "ADMIN" || role === "MANAGER"; }
