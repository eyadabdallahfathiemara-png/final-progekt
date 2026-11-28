import { auth } from "@/lib/auth";
import { canSeeAll } from "@/lib/access";
import { prisma } from "@/lib/prisma";
export async function GET() {
  const session=await auth(); if(!session?.user)return new Response("Unauthorized",{status:401});
  const customers=await prisma.customer.findMany({where:canSeeAll(session.user.role)?{}:{assignedToId:session.user.id},include:{assignedTo:{select:{name:true}}},orderBy:{createdAt:"desc"}});
  const cell=(value:string|null)=>`"${(value??"").replaceAll('"','""')}"`;
  const rows=[["Name","Email","Phone","Company","Position","Status","Source","Assigned to","Created at"],...customers.map(c=>[c.name,c.email??"",c.phone??"",c.company??"",c.position??"",c.status,c.source,c.assignedTo.name,c.createdAt.toISOString()])];
  return new Response(rows.map(row=>row.map(cell).join(",")).join("\r\n"),{headers:{"content-type":"text/csv; charset=utf-8","content-disposition":"attachment; filename=customers.csv"}});
}
