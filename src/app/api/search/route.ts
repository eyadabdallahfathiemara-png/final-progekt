import { auth } from "@/lib/auth";
import { canSeeAll } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const querySchema = z.string().trim().min(2).max(80);

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = querySchema.safeParse(new URL(request.url).searchParams.get("q") ?? "");
  if (!parsed.success) return Response.json({ results: [] });

  const q = parsed.data;
  const scope = canSeeAll(session.user.role) ? {} : { assignedToId: session.user.id };
  const [customers, deals, tasks] = await Promise.all([
    prisma.customer.findMany({ where: { ...scope, OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { company: { contains: q, mode: "insensitive" } }] }, select: { id: true, name: true, company: true }, take: 5, orderBy: { updatedAt: "desc" } }),
    prisma.deal.findMany({ where: { ...scope, OR: [{ title: { contains: q, mode: "insensitive" } }, { customer: { is: { name: { contains: q, mode: "insensitive" } } } }] }, select: { id: true, title: true, stage: true, customer: { select: { name: true } } }, take: 5, orderBy: { updatedAt: "desc" } }),
    prisma.task.findMany({ where: { ...scope, OR: [{ title: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }] }, select: { id: true, title: true, status: true }, take: 5, orderBy: { updatedAt: "desc" } }),
  ]);

  const encoded = encodeURIComponent(q);
  const results = [
    ...customers.map(item => ({ id: item.id, title: item.name, subtitle: item.company ?? "Customer", type: "Customer", href: `/customers/${item.id}` })),
    ...deals.map(item => ({ id: item.id, title: item.title, subtitle: `${item.customer.name} · ${item.stage.toLowerCase()}`, type: "Deal", href: `/deals?q=${encoded}` })),
    ...tasks.map(item => ({ id: item.id, title: item.title, subtitle: item.status.toLowerCase().replace("_", " "), type: "Task", href: `/tasks?q=${encoded}` })),
  ];
  return Response.json({ results });
}
