import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(){const session=await auth();if(!session?.user)return Response.json({error:"Unauthorized"},{status:401});const conversations=await prisma.aIConversation.findMany({where:{userId:session.user.id},orderBy:{updatedAt:"desc"},select:{id:true,title:true,createdAt:true,updatedAt:true,_count:{select:{messages:true}}}});return Response.json({conversations});}
export async function POST(){const session=await auth();if(!session?.user)return Response.json({error:"Unauthorized"},{status:401});const conversation=await prisma.aIConversation.create({data:{userId:session.user.id}});return Response.json({conversation});}
