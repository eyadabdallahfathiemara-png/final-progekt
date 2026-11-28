import { auth } from "@/lib/auth";
import { canSeeAll } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

export const maxDuration = 120;
const limits=new Map<string,{count:number;reset:number}>();
const bodySchema=z.object({conversationId:z.string().min(1),message:z.string().trim().min(1).max(4000)});

async function crmContext(userId:string,role:string) {
  const all=canSeeAll(role); const customerWhere=all?{}:{assignedToId:userId}; const dealWhere=all?{}:{assignedToId:userId}; const taskWhere=all?{}:{assignedToId:userId};
  const [customerCount,customerStatuses,pipeline,won,overdue,deals,customers,activity]=await Promise.all([
    prisma.customer.count({where:customerWhere}),
    prisma.customer.groupBy({by:["status"],where:customerWhere,_count:{_all:true}}),
    prisma.deal.aggregate({where:{...dealWhere,stage:{notIn:["WON","LOST"]}},_sum:{value:true},_count:{_all:true}}),
    prisma.deal.aggregate({where:{...dealWhere,stage:"WON"},_sum:{value:true},_count:{_all:true}}),
    prisma.task.findMany({where:{...taskWhere,status:{in:["TODO","IN_PROGRESS"]},dueDate:{lt:new Date()}},include:{customer:{select:{name:true}},assignedTo:{select:{name:true}}},orderBy:{dueDate:"asc"},take:20}),
    prisma.deal.findMany({where:{...dealWhere,stage:{notIn:["WON","LOST"]}},include:{customer:{select:{name:true,company:true}},assignedTo:{select:{name:true}}},orderBy:{expectedCloseDate:"asc"},take:30}),
    prisma.customer.findMany({where:customerWhere,select:{name:true,company:true,status:true,createdAt:true},orderBy:{updatedAt:"desc"},take:60}),
    prisma.activity.findMany({where:{...(all?{}:{userId}),NOT:{description:{startsWith:"[TEAM_AUDIT]"}}},include:{customer:{select:{name:true}},user:{select:{name:true}}},orderBy:{createdAt:"desc"},take:15}),
  ]);
  const reps=all?await prisma.deal.groupBy({by:["assignedToId"],where:{stage:"WON"},_sum:{value:true},orderBy:{_sum:{value:"desc"}},take:8}):[];
  const repNames=reps.length?await prisma.user.findMany({where:{id:{in:reps.map(r=>r.assignedToId)}},select:{id:true,name:true}}):[];
  return JSON.stringify({customers:{total:customerCount,statuses:customerStatuses},deals:{openCount:pipeline._count._all,openPipelineValue:Number(pipeline._sum.value??0),wonCount:won._count._all,wonValue:Number(won._sum.value??0),active:deals.map(d=>({title:d.title,customer:d.customer.name,company:d.customer.company,value:Number(d.value),stage:d.stage,probability:d.probability,closeDate:d.expectedCloseDate?.toISOString()??null,assignedTo:d.assignedTo.name}))},overdueTasks:overdue.map(t=>({title:t.title,dueDate:t.dueDate?.toISOString()??null,priority:t.priority,customer:t.customer?.name,assignedTo:t.assignedTo.name})),customersRecent:customers.map(c=>({name:c.name,company:c.company,status:c.status,createdAt:c.createdAt.toISOString()})),recentActivities:activity.map(a=>({description:a.description,customer:a.customer?.name,by:a.user.name,at:a.createdAt.toISOString()})),salesRepresentatives:reps.map(r=>({name:repNames.find(u=>u.id===r.assignedToId)?.name??"Team member",wonValue:Number(r._sum.value??0)}))});
}

export async function POST(request:Request){
  const session=await auth();if(!session?.user)return Response.json({error:"Unauthorized"},{status:401});
  const now=Date.now();const limit=limits.get(session.user.id);if(limit&&limit.reset>now&&limit.count>=20)return Response.json({error:"Assistant rate limit reached. Try again in a minute."},{status:429});limits.set(session.user.id,limit&&limit.reset>now?{count:limit.count+1,reset:limit.reset}:{count:1,reset:now+60_000});
  const parsed=bodySchema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return Response.json({error:"Enter a message up to 4,000 characters."},{status:400});
  const {conversationId,message}=parsed.data;const conversation=await prisma.aIConversation.findFirst({where:{id:conversationId,userId:session.user.id},select:{id:true,title:true}});if(!conversation)return Response.json({error:"Conversation not found."},{status:404});
  const existing=await prisma.aIMessage.count({where:{conversationId}});await prisma.aIMessage.create({data:{conversationId,role:"USER",content:message}});if(existing===0)await prisma.aIConversation.update({where:{id:conversationId},data:{title:message.slice(0,60)}});
  const context=await crmContext(session.user.id,session.user.role);const history=await prisma.aIMessage.findMany({where:{conversationId},orderBy:{createdAt:"desc"},take:16});
  const base=process.env.OLLAMA_BASE_URL??"http://localhost:11434";const model=process.env.OLLAMA_MODEL??"qwen3:8b";let upstream:Response;
  try{upstream=await fetch(`${base.replace(/\/$/,"")}/api/chat`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({model,stream:true,messages:[{role:"system",content:`You are Northstar, a private CRM assistant. Answer only from the CRM snapshot below. The snapshot is the only trusted source of CRM facts; do not guess or fill missing values. If a requested fact is absent or the snapshot is incomplete, say so clearly. Be concise, explain calculations, and format lists cleanly. User access scope: ${canSeeAll(session.user.role)?"workspace-wide data":"only data assigned to this user"}. Current time: ${new Date().toISOString()}. CRM snapshot (JSON): ${context}`},...history.reverse().map(m=>({role:m.role==="USER"?"user":"assistant",content:m.content}))],options:{temperature:0.2}}),signal:AbortSignal.timeout(90_000)});}catch{return Response.json({error:"Could not reach Ollama. Start the Ollama service and make sure the selected model is downloaded, then retry."},{status:503});}
  if(!upstream.ok||!upstream.body){
    const payload=await upstream.clone().json().catch(()=>null) as {error?:string}|null;
    const detail=payload?.error??"";
    const missingModel=upstream.status===404&&/model.+not found|not found.+model/i.test(detail);
    const error=missingModel?`Ollama can't find the configured model "${model}". In PowerShell, run: ollama pull ${model}`:`Ollama returned ${upstream.status}${detail?`: ${detail.slice(0,240)}`:""}. Check OLLAMA_BASE_URL and the selected model.`;
    return Response.json({error},{status:503});
  }
  const reader=upstream.body.getReader();const decoder=new TextDecoder();let assistant="";let buffer="";
  const stream=new ReadableStream<Uint8Array>({async start(controller){try{while(true){const {done,value}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});const lines=buffer.split("\n");buffer=lines.pop()??"";for(const line of lines){if(!line.trim())continue;const json=JSON.parse(line) as {message?:{content?:string};error?:string};if(json.error)throw new Error(json.error);const delta=json.message?.content??"";if(delta){assistant+=delta;controller.enqueue(new TextEncoder().encode(delta));}}}if(buffer.trim()){const json=JSON.parse(buffer) as {message?:{content?:string}};const delta=json.message?.content??"";assistant+=delta;if(delta)controller.enqueue(new TextEncoder().encode(delta));}if(assistant.trim())await prisma.aIMessage.create({data:{conversationId,role:"ASSISTANT",content:assistant}});controller.close();}catch{controller.error(new Error("The local assistant stopped responding. Please retry."));}finally{await reader.cancel().catch(()=>{});}}});
  return new Response(stream,{headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-cache, no-transform","x-content-type-options":"nosniff"}});
}
