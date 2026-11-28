"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, MessageSquarePlus, Send, Sparkles, Trash2, UserRound } from "lucide-react";

type Conversation = { id: string; title: string; updatedAt: string };
type Message = { id?: string; role: "USER" | "ASSISTANT"; content: string; createdAt?: string };
const suggestions = ["How many customers are in my workspace?", "What is the total open pipeline value?", "Which deals are closing soon?", "Show me overdue tasks."];

function Bubble({ message }: { message: Message }) {
  const isUser = message.role === "USER";
  return <div className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
    {!isUser && <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#efeeff] text-[#635bff]"><Bot size={15} /></span>}
    <div className={`max-w-[85%] whitespace-pre-wrap rounded-xl px-4 py-3 text-xs leading-6 ${isUser ? "bg-[#635bff] text-white" : "bg-[var(--background)]"}`}>
      {message.content || <span className="animate-pulse">Thinking…</span>}
      <span className="mt-1 block text-[9px] opacity-55">{isUser ? "You" : "Northstar"}{message.createdAt ? ` · ${new Date(message.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : ""}</span>
    </div>
    {isUser && <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--background)]"><UserRound size={14} /></span>}
  </div>;
}

export function Chat() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [active, setActive] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const messagePane = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);

  async function open(id: string) {
    setActive(id); setError("");
    const response = await fetch(`/api/ai/conversations/${id}`);
    if (response.ok) { const data = await response.json() as { conversation: { messages: Message[] } }; setMessages(data.conversation.messages); }
  }
  async function refresh() {
    const response = await fetch("/api/ai/conversations"); if (!response.ok) return;
    const data = await response.json() as { conversations: Conversation[] }; setConversations(data.conversations);
    if (!active && data.conversations[0]) await open(data.conversations[0].id);
  }
  useEffect(() => {
    void (async () => {
      const response = await fetch("/api/ai/conversations");
      if (!response.ok) return;
      const data = await response.json() as { conversations: Conversation[] };
      setConversations(data.conversations);
      if (data.conversations[0]) await open(data.conversations[0].id);
    })();
  }, []);
  useEffect(() => {
    if (!messages.length) messagePane.current?.scrollTo({ top: 0 });
    else bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function create() {
    if (creating) return;
    setCreating(true);
    setError("");
    try {
      const response = await fetch("/api/ai/conversations", { method: "POST" });
      if (!response.ok) throw new Error("Unable to start a new chat. Please try again.");
      const data = await response.json() as { conversation: Conversation };
      setConversations((items) => [data.conversation, ...items]);
      setActive(data.conversation.id);
      setMessages([]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to start a new chat. Please try again.");
    } finally {
      setCreating(false);
    }
  }
  async function remove(id: string) {
    await fetch(`/api/ai/conversations/${id}`, { method: "DELETE" });
    const rest = conversations.filter((item) => item.id !== id); setConversations(rest);
    if (active === id) { setActive(""); setMessages([]); if (rest[0]) void open(rest[0].id); }
  }
  async function send(text = input) {
    const content = text.trim(); if (!content || busy) return;
    let id = active;
    if (!id) {
      const response = await fetch("/api/ai/conversations", { method: "POST" });
      if (!response.ok) { setError("Unable to start a conversation."); return; }
      const data = await response.json() as { conversation: Conversation }; id = data.conversation.id; setActive(id);
    }
    setInput(""); setError(""); setBusy(true);
    setMessages((items) => [...items, { role: "USER", content }, { role: "ASSISTANT", content: "" }]);
    try {
      const response = await fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ conversationId: id, message: content }) });
      if (!response.ok) { const data = await response.json() as { error?: string }; throw new Error(data.error ?? "Assistant request failed."); }
      if (!response.body) throw new Error("No response stream returned.");
      const reader = response.body.getReader(); const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read(); if (done) break;
        const delta = decoder.decode(value, { stream: true });
        setMessages((items) => { const next = [...items]; const last = next[next.length - 1]; next[next.length - 1] = { ...last, content: last.content + delta }; return next; });
      }
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The assistant is unavailable.");
      setMessages((items) => items.filter((_, index) => index !== items.length - 1));
    } finally { setBusy(false); }
  }

  return <div className="grid h-[calc(100vh-148px)] min-h-[540px] overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)] md:grid-cols-[255px_1fr]">
    <aside className="hidden border-r border-[var(--line)] bg-[var(--background)] md:flex md:flex-col">
      <div className="px-4 pb-2 pt-4 text-[10px] font-semibold uppercase tracking-[.12em] text-[var(--muted)]">Recent conversations</div>
      <div className="flex-1 overflow-y-auto px-2">{conversations.map((item) => <div key={item.id} className={`group mb-1 flex items-center rounded-lg ${active === item.id ? "bg-[var(--surface)] shadow-sm" : "hover:bg-[var(--surface)]"}`}><button onClick={() => void open(item.id)} className="min-w-0 flex-1 truncate px-3 py-2.5 text-left text-[11px]">{item.title}</button><button onClick={() => void remove(item.id)} aria-label="Delete conversation" className="mr-2 hidden text-[var(--muted)] hover:text-rose-600 group-hover:block"><Trash2 size={12} /></button></div>)}</div>
      <div className="border-t border-[var(--line)] p-4 text-[10px] leading-4 text-[var(--muted)]">Your CRM context stays within your access scope and is sent to your configured Ollama service.</div>
    </aside>
    <section className="flex min-w-0 flex-col">
      <div className="flex items-center gap-3 border-b border-[var(--line)] px-5 py-4"><span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#efeeff] text-[#635bff]"><Sparkles size={16} /></span><div className="min-w-0"><h1 className="text-sm font-semibold">Northstar assistant</h1><p className="text-[10px] text-[var(--muted)]">Grounded in your CRM workspace</p></div><button type="button" onClick={() => void create()} disabled={creating} aria-busy={creating} className="ml-auto flex shrink-0 items-center gap-2 rounded-lg bg-[#635bff] px-3 py-2 text-xs font-semibold text-white hover:bg-[#5149d8] disabled:cursor-wait disabled:opacity-70" aria-label="New chat"><MessageSquarePlus size={15} /><span>{creating ? "Creating…" : "New chat"}</span></button></div>
      <div ref={messagePane} className="flex-1 overflow-y-auto px-4 py-6 md:px-8">
        {!messages.length ? <div className="mx-auto mt-8 max-w-xl text-center"><span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#efeeff] text-[#635bff]"><Bot size={24} /></span><h2 className="mt-4 text-xl font-semibold">A clearer view of your CRM</h2><p className="mt-2 text-xs leading-5 text-[var(--muted)]">Ask about your customers, pipeline, or tasks. Answers use the data you have permission to see.</p><div className="mt-6 grid gap-2 sm:grid-cols-2">{suggestions.map((suggestion) => <button key={suggestion} onClick={() => void send(suggestion)} className="rounded-lg border border-[var(--line)] p-3 text-left text-[11px] transition hover:border-[#bcb8ff] hover:bg-[var(--background)]">{suggestion}<span className="mt-1 block text-[10px] text-[var(--muted)]">Ask Northstar →</span></button>)}</div></div> : <div className="mx-auto max-w-2xl space-y-6">{messages.map((message, index) => <Bubble key={message.id ?? `${message.role}-${index}`} message={message} />)}<div ref={bottom} /></div>}
        {error && <div role="alert" className="mx-auto mt-4 max-w-2xl rounded-lg bg-rose-50 px-4 py-3 text-xs text-rose-700">{error} <button onClick={() => void send(messages.filter((item) => item.role === "USER").at(-1)?.content ?? "")} className="ml-2 underline">Retry</button></div>}
      </div>
      <form onSubmit={(event) => { event.preventDefault(); void send(); }} className="mx-auto w-full max-w-2xl px-4 pb-4"><div className="flex items-end gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-2 shadow-sm"><textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(); } }} maxLength={4000} rows={1} placeholder="Ask about customers, deals, or tasks…" className="max-h-32 min-h-10 flex-1 resize-y bg-transparent px-2 py-2 text-xs outline-none" /><button disabled={busy || !input.trim()} aria-label="Send message" className="flex size-9 items-center justify-center rounded-lg bg-[#635bff] text-white disabled:opacity-50"><Send size={15} /></button></div><p className="mt-2 text-center text-[9px] text-[var(--muted)]">AI responses can be wrong. Verify important details in the CRM records.</p></form>
    </section>
  </div>;
}
