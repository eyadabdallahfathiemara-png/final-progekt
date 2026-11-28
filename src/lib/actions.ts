"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { currentUser, canSeeAll } from "@/lib/access";

const customerSchema = z.object({ name: z.string().trim().min(2).max(120), email: z.union([z.string().email(), z.literal("")]).optional(), company: z.string().max(120).optional(), phone: z.string().max(40).optional(), position: z.string().max(100).optional(), address: z.string().max(240).optional(), status: z.enum(["LEAD", "PROSPECT", "ACTIVE", "INACTIVE"]).default("LEAD"), source: z.enum(["WEBSITE", "REFERRAL", "LINKEDIN", "EVENT", "COLD_CALL", "OTHER"]).default("OTHER"), });
const dealSchema = z.object({ title: z.string().trim().min(2).max(160), customerId: z.string().min(1), value: z.coerce.number().positive(), stage: z.enum(["LEAD", "CONTACTED", "PROPOSAL", "NEGOTIATION", "WON", "LOST"]).default("LEAD"), probability: z.coerce.number().int().min(0).max(100), expectedCloseDate: z.string().optional() });
const taskSchema = z.object({ title: z.string().trim().min(2).max(160), description: z.string().max(1000).optional(), priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]), status: z.enum(["TODO", "IN_PROGRESS", "COMPLETED", "CANCELLED"]), dueDate: z.string().optional(), customerId: z.string().optional() });

export async function saveCustomer(formData: FormData) {
  const user = await currentUser(); const parsed = customerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error("Please check the customer details and try again.");
  const id = String(formData.get("id") ?? ""); const data = { ...parsed.data, email: parsed.data.email || null, company: parsed.data.company || null, phone: parsed.data.phone || null, position: parsed.data.position || null, address: parsed.data.address || null };
  if (id) {
    const existing = await prisma.customer.findUnique({ where: { id }, select: { assignedToId: true } });
    if (!existing || (!canSeeAll(user.role) && existing.assignedToId !== user.id)) throw new Error("You cannot edit this customer.");
    await prisma.customer.update({ where: { id }, data });
    await prisma.activity.create({data:{type:"NOTE",description:"Customer details updated",customerId:id,userId:user.id}});
  } else { const created=await prisma.customer.create({ data: { ...data, assignedToId: user.id } }); await prisma.activity.create({data:{type:"NOTE",description:"Customer added to the workspace",customerId:created.id,userId:user.id}}); }
  revalidatePath("/customers"); revalidatePath("/dashboard");
}

export async function deleteCustomer(formData: FormData) {
  const user = await currentUser(); const id = String(formData.get("id") ?? "");
  const item = await prisma.customer.findUnique({ where: { id }, select: { assignedToId: true } });
  if (!item || (!canSeeAll(user.role) && item.assignedToId !== user.id)) throw new Error("You cannot delete this customer.");
  await prisma.customer.delete({ where: { id } });
  revalidatePath("/customers"); revalidatePath("/dashboard");
  redirect("/customers");
}

export async function saveDeal(formData: FormData) {
  const user = await currentUser(); const parsed = dealSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error("Please check the deal details and try again.");
  const p = parsed.data; const id = String(formData.get("id") ?? "");
  const customer=await prisma.customer.findUnique({where:{id:p.customerId},select:{assignedToId:true}});
  if(!customer||(!canSeeAll(user.role)&&customer.assignedToId!==user.id))throw new Error("You cannot create a deal for this customer.");
  const data = { title: p.title, customerId: p.customerId, value: p.value, stage: p.stage, probability: p.probability, expectedCloseDate: p.expectedCloseDate ? new Date(p.expectedCloseDate) : null };
  if (id) {
    const old = await prisma.deal.findUnique({ where: { id }, select: { assignedToId: true } });
    if (!old || (!canSeeAll(user.role) && old.assignedToId !== user.id)) throw new Error("You cannot edit this deal.");
    await prisma.deal.update({ where: { id }, data: { ...data, wonAt: p.stage === "WON" ? new Date() : null } });
    await prisma.activity.create({data:{type:"DEAL",description:`Deal updated: ${p.title}`,customerId:p.customerId,userId:user.id}});
  } else { await prisma.deal.create({ data: { ...data, assignedToId: user.id } }); await prisma.activity.create({data:{type:"DEAL",description:`New deal created: ${p.title}`,customerId:p.customerId,userId:user.id}}); }
  revalidatePath("/deals"); revalidatePath("/dashboard");
}

export async function moveDeal(formData: FormData) {
  const user = await currentUser(); const id = String(formData.get("id")); const stage = String(formData.get("stage"));
  const parsed = z.enum(["LEAD", "CONTACTED", "PROPOSAL", "NEGOTIATION", "WON", "LOST"]).safeParse(stage);
  const deal = await prisma.deal.findUnique({ where: { id }, select: { assignedToId: true } });
  if (!parsed.success || !deal || (!canSeeAll(user.role) && deal.assignedToId !== user.id)) throw new Error("Invalid deal update.");
  await prisma.deal.update({ where: { id }, data: { stage: parsed.data, wonAt: parsed.data === "WON" ? new Date() : null } }); revalidatePath("/deals"); revalidatePath("/dashboard");
}

export async function deleteDeal(formData: FormData) {
  const user = await currentUser(); const id = String(formData.get("id")); const deal = await prisma.deal.findUnique({ where: { id }, select: { assignedToId: true } });
  if (!deal || (!canSeeAll(user.role) && deal.assignedToId !== user.id)) throw new Error("You cannot delete this deal.");
  await prisma.deal.delete({ where: { id } }); revalidatePath("/deals");
}

export async function saveTask(formData: FormData) {
  const user = await currentUser(); const parsed = taskSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error("Please check the task details and try again.");
  const p = parsed.data; const id = String(formData.get("id") ?? "");
  if(p.customerId){const customer=await prisma.customer.findUnique({where:{id:p.customerId},select:{assignedToId:true}});if(!customer||(!canSeeAll(user.role)&&customer.assignedToId!==user.id))throw new Error("You cannot assign a task to this customer.");}
  const data = { title: p.title, description: p.description || null, priority: p.priority, status: p.status, dueDate: p.dueDate ? new Date(p.dueDate) : null, customerId: p.customerId || null };
  if (id) {
    const old = await prisma.task.findUnique({ where: { id }, select: { assignedToId: true } });
    if (!old || (!canSeeAll(user.role) && old.assignedToId !== user.id)) throw new Error("You cannot edit this task.");
    await prisma.task.update({ where: { id }, data });
  } else { await prisma.task.create({ data: { ...data, assignedToId: user.id } }); if(p.customerId)await prisma.activity.create({data:{type:"TASK",description:`Task created: ${p.title}`,customerId:p.customerId,userId:user.id}}); }
  revalidatePath("/tasks"); revalidatePath("/dashboard");
}

export async function completeTask(formData: FormData) {
  const user = await currentUser(); const id = String(formData.get("id")); const task = await prisma.task.findUnique({ where: { id }, select: { assignedToId: true } });
  if (!task || (!canSeeAll(user.role) && task.assignedToId !== user.id)) throw new Error("You cannot change this task.");
  await prisma.task.update({ where: { id }, data: { status: "COMPLETED" } }); revalidatePath("/tasks"); revalidatePath("/dashboard");
}

export async function deleteTask(formData: FormData) {
  const user = await currentUser(); const id = String(formData.get("id")); const task = await prisma.task.findUnique({ where: { id }, select: { assignedToId: true } });
  if (!task || (!canSeeAll(user.role) && task.assignedToId !== user.id)) throw new Error("You cannot delete this task.");
  await prisma.task.delete({ where: { id } }); revalidatePath("/tasks");
}

export async function addCustomerNote(formData: FormData) {
  const user = await currentUser(); const parsed = z.object({ customerId: z.string().min(1), content: z.string().trim().min(2).max(3000) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error("Write a note before saving.");
  const customer = await prisma.customer.findUnique({ where: { id: parsed.data.customerId }, select: { assignedToId: true } });
  if (!customer || (!canSeeAll(user.role) && customer.assignedToId !== user.id)) throw new Error("You cannot edit this customer.");
  await prisma.note.create({ data: { ...parsed.data, userId: user.id } }); await prisma.activity.create({ data: { type: "NOTE", description: "Added a customer note", customerId: parsed.data.customerId, userId: user.id } });
  revalidatePath(`/customers/${parsed.data.customerId}`);
}

export async function saveCalendarEvent(_previousState: { error: string | null; success: boolean }, formData: FormData) {
  const user = await currentUser();
  const parsed = z.object({ title: z.string().trim().min(2).max(160), description: z.string().max(1000).optional(), startAt: z.string().datetime(), endAt: z.string().datetime() }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "أكملي عنوان الحدث ووقت البداية والنهاية.", success: false };
  const startAt = new Date(parsed.data.startAt); const endAt = new Date(parsed.data.endAt);
  if (!Number.isFinite(startAt.getTime()) || !Number.isFinite(endAt.getTime()) || endAt <= startAt) return { error: "وقت النهاية لازم يكون بعد وقت البداية.", success: false };
  const id = String(formData.get("id") ?? ""); const data = { title: parsed.data.title, description: parsed.data.description || null, startAt, endAt };
  try {
    if (id) { const event = await prisma.calendarEvent.findFirst({ where: { id, userId: user.id } }); if (!event) return { error: "الحدث غير موجود.", success: false }; await prisma.calendarEvent.update({ where: { id }, data }); }
    else await prisma.calendarEvent.create({ data: { ...data, userId: user.id } });
  } catch { return { error: "ما قدرناش نحفظ الحدث. راجعي البيانات وحاولي تاني.", success: false }; }
  revalidatePath("/calendar");
  return { error: null, success: true };
}

export async function deleteCalendarEvent(formData: FormData) {
  const user = await currentUser(); await prisma.calendarEvent.deleteMany({ where: { id: String(formData.get("id")), userId: user.id } }); revalidatePath("/calendar");
}

export async function updateProfile(formData: FormData) {
  const user = await currentUser(); const parsed = z.object({ name: z.string().trim().min(2).max(100), email: z.string().email() }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error("Enter a valid name and email.");
  await prisma.user.update({ where: { id: user.id }, data: parsed.data }); revalidatePath("/settings");
}

export async function createTeamMember(_previousState: { error: string | null }, formData: FormData) {
  const actor = await currentUser();
  if (actor.role !== "ADMIN") return { error: "Only an administrator can add team members." };
  const parsed = z.object({ name: z.string().trim().min(2).max(100), email: z.string().trim().email().max(254), password: z.string().min(12).max(128), role: z.enum(["ADMIN", "MANAGER", "SALES_REP"]) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Enter a valid name, email, role, and password with at least 12 characters." };
  try {
    await prisma.user.create({ data: { ...parsed.data, email: parsed.data.email.toLowerCase(), password: await (await import("bcryptjs")).default.hash(parsed.data.password, 12) } });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return { error: "An account with this email already exists." };
    return { error: "Could not create the account. Please try again." };
  }
  revalidatePath("/settings/users");
  return { error: null };
}

export async function updatePassword(formData: FormData) {
  const user = await currentUser(); const parsed = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(10).max(128) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error("Use a password with at least 10 characters.");
  const record = await prisma.user.findUnique({ where: { id: user.id }, select: { password: true } });
  if (!record || !(await (await import("bcryptjs")).default.compare(parsed.data.currentPassword, record.password))) throw new Error("Current password is incorrect.");
  await prisma.user.update({ where: { id: user.id }, data: { password: await (await import("bcryptjs")).default.hash(parsed.data.newPassword, 12) } });
}

export async function updatePreferences(formData: FormData) {
  const user = await currentUser(); const parsed = z.object({ theme: z.enum(["light", "dark", "system"]), notificationsEnabled: z.string().optional(), emailNotifications: z.string().optional(), taskReminders: z.string().optional() }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error("Invalid preferences.");
  await prisma.user.update({ where: { id: user.id }, data: { theme: parsed.data.theme, notificationsEnabled: parsed.data.notificationsEnabled === "on", emailNotifications: parsed.data.emailNotifications === "on", taskReminders: parsed.data.taskReminders === "on" } }); revalidatePath("/settings");
}

export async function saveThemePreference(theme: string) {
  const user = await currentUser();
  const parsed = z.enum(["light", "dark", "system"]).safeParse(theme);
  if (!parsed.success) throw new Error("Invalid theme preference.");
  await prisma.user.update({ where: { id: user.id }, data: { theme: parsed.data } });
}
