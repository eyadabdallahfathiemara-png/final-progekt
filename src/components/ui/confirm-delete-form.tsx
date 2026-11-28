"use client";
export function ConfirmDeleteForm({action,id,label="Delete",confirmation="Delete this item? This action cannot be undone."}:{action:(formData:FormData)=>void|Promise<void>;id:string;label?:string;confirmation?:string}){
  return <form action={action} onSubmit={event=>{if(!window.confirm(confirmation))event.preventDefault();}}><input type="hidden" name="id" value={id}/><button className="rounded-lg border border-rose-200 px-3 py-1.5 text-[10px] text-rose-600 hover:bg-rose-50">{label}</button></form>;
}
