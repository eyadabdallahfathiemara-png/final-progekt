import { PrismaClient, CustomerStatus, CustomerSource, DealStage, TaskPriority, TaskStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL ?? "eyad.abdallah@gmail.com";
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password || password.length < 12) throw new Error("Set SEED_ADMIN_PASSWORD to a password with at least 12 characters.");
  const admin = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { name: "Alex Morgan", email, password: await bcrypt.hash(password, 12), role: "ADMIN" },
  });
  if ((await prisma.customer.count()) > 0) return;
  const names = ["Sophie Turner", "Daniel Kim", "Maya Patel", "Oliver Chen", "Ava Johnson", "Noah Williams"];
  const companies = ["Layer Labs", "Northstar Co.", "Meridian Studio", "Vertex Systems", "Brightside", "Atlas Works"];
  for (const [index, name] of names.entries()) {
    const customer = await prisma.customer.create({ data: {
      name, email: `contact${index + 1}@example.com`, company: companies[index], position: "Operations Director",
      phone: `+1 555 010 ${String(index + 100).slice(1)}`, status: index < 2 ? CustomerStatus.LEAD : CustomerStatus.ACTIVE,
      source: index % 2 ? CustomerSource.REFERRAL : CustomerSource.WEBSITE, assignedToId: admin.id,
    } });
    await prisma.deal.create({ data: { title: `${companies[index]} — Annual plan`, customerId: customer.id, value: 12000 + index * 8500, stage: [DealStage.PROPOSAL, DealStage.NEGOTIATION, DealStage.CONTACTED][index % 3], probability: [65, 80, 35][index % 3], expectedCloseDate: new Date(Date.now() + (index + 7) * 86400000), assignedToId: admin.id } });
    await prisma.activity.create({ data: { type: "MEETING", description: `Discovery meeting with ${name}`, customerId: customer.id, userId: admin.id } });
    if (index < 4) await prisma.task.create({ data: { title: ["Send product overview", "Schedule follow-up", "Prepare proposal", "Review requirements"][index], priority: index === 2 ? TaskPriority.HIGH : TaskPriority.MEDIUM, status: index === 1 ? TaskStatus.IN_PROGRESS : TaskStatus.TODO, dueDate: new Date(Date.now() + (index + 1) * 86400000), customerId: customer.id, assignedToId: admin.id } });
  }
  await prisma.calendarEvent.create({ data: { title: "Team pipeline review", description: "Weekly sales review", startAt: new Date(Date.now() + 86400000), endAt: new Date(Date.now() + 90000000), userId: admin.id } });
}

main().finally(() => prisma.$disconnect());
