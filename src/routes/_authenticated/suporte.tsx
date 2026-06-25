import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge, EmptyState } from "./dashboard";
import TextType from "@/components/text-type";

const ISSUE_TYPES = [
  "Não recebi minha key",
  "Key inválida/não funciona",
  "Problema com acesso",
  "Dúvida sobre o produto",
  "Outro",
];

export const Route = createFileRoute("/_authenticated/suporte")({
  component: SuportePage,
});

function SuportePage() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const [product, setProduct] = useState("");
  const [issue, setIssue] = useState("");
  const [desc, setDesc] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const { data: orders = [] } = useQuery({
    queryKey: ["orders-min", user.id],
    queryFn: async () => (await supabase.from("orders").select("id, product_name")).data ?? [],
  });

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ["tickets", user.id],
    queryFn: async () => (await supabase.from("support_tickets").select("*").order("created_at", { ascending: false })).data ?? [],
  });

  useEffect(() => {
    const channel = supabase
      .channel(`support-tickets-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "support_tickets", filter: `user_id=eq.${user.id}` },
        () => qc.invalidateQueries({ queryKey: ["tickets", user.id] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user.id, qc]);

  const create = useMutation({
    mutationFn: async () => {
      if (!issue || !desc) throw new Error("Preencha todos os campos");
      const { error } = await supabase.from("support_tickets").insert({
        user_id: user.id,
        ticket_code: "",
        product: product || null,
        issue_type: issue,
        description: desc,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Chamado aberto com sucesso!");
      setProduct(""); setIssue(""); setDesc("");
      qc.invalidateQueries({ queryKey: ["tickets", user.id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div>
        <TextType as="h1" className="text-2xl md:text-3xl font-display font-bold" text={["Central de Suporte", "Fale conosco", "Estamos aqui pra ajudar"]} typingSpeed={60} pauseDuration={2500} />
        <p className="text-sm text-muted-foreground mt-1">Estamos aqui para ajudar</p>
      </div>

      <section className="glass-card rounded-xl p-5 space-y-4">
        <h2 className="font-display font-semibold">Abrir novo chamado</h2>
        <div className="grid md:grid-cols-2 gap-3">
          <Select value={product} onValueChange={setProduct}>
            <SelectTrigger><SelectValue placeholder="Produto relacionado (opcional)" /></SelectTrigger>
            <SelectContent>
              {orders.map((o) => <SelectItem key={o.id} value={o.product_name}>{o.product_name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={issue} onValueChange={setIssue}>
            <SelectTrigger><SelectValue placeholder="Tipo do problema" /></SelectTrigger>
            <SelectContent>
              {ISSUE_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Textarea rows={5} placeholder="Descreva o problema com detalhes…" value={desc} onChange={(e) => setDesc(e.target.value)} />
        {issue && <FaqHelper issueType={issue} userId={user.id} />}
        <Button onClick={() => create.mutate()} disabled={create.isPending} className="btn-glow">
          {create.isPending ? <Loader2 className="size-4 animate-spin mr-2" /> : <Send className="size-4 mr-2" />}
          Abrir chamado
        </Button>
      </section>

      <section className="space-y-3">
        <h2 className="font-display font-semibold">Chamados anteriores</h2>
        {isLoading ? (
          <div className="h-20 rounded-xl bg-surface-2 animate-pulse" />
        ) : tickets.length === 0 ? (
          <div className="glass-card rounded-xl"><EmptyState text="Nenhum chamado aberto ainda." /></div>
        ) : (
          tickets.map((t) => (
            <div key={t.id} className="glass-card rounded-xl">
              <button onClick={() => setOpenId(openId === t.id ? null : t.id)} className="w-full p-4 flex items-center justify-between text-left">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-muted-foreground">#{t.ticket_code}</p>
                  <p className="font-medium truncate">{t.issue_type}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{new Date(t.created_at).toLocaleDateString("pt-BR")} {t.product && `· ${t.product}`}</p>
                </div>
                <StatusBadge status={t.status} />
              </button>
              {openId === t.id && <TicketThread ticketId={t.id} initialDesc={t.description} />}
            </div>
          ))
        )}
      </section>
    </div>
  );
}

function TicketThread({ ticketId, initialDesc }: { ticketId: string; initialDesc: string }) {
  const qc = useQueryClient();
  const [msg, setMsg] = useState("");
  const { data: messages = [] } = useQuery({
    queryKey: ["ticket-msgs", ticketId],
    queryFn: async () => (await supabase.from("ticket_messages").select("*").eq("ticket_id", ticketId).order("created_at")).data ?? [],
  });

  useEffect(() => {
    const channel = supabase
      .channel(`ticket-msgs-${ticketId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "ticket_messages", filter: `ticket_id=eq.${ticketId}` },
        () => qc.invalidateQueries({ queryKey: ["ticket-msgs", ticketId] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [ticketId, qc]);

  const send = useMutation({
    mutationFn: async () => {
      if (!msg.trim()) return;
      const { error } = await supabase.from("ticket_messages").insert({ ticket_id: ticketId, sender: "customer", content: msg });
      if (error) throw error;
    },
    onSuccess: () => {
      setMsg("");
      qc.invalidateQueries({ queryKey: ["ticket-msgs", ticketId] });
    },
  });

  return (
    <div className="px-4 pb-4 space-y-3 border-t border-border pt-4">
      <Bubble sender="customer" content={initialDesc} />
      {messages.map((m) => <Bubble key={m.id} sender={m.sender as any} content={m.content} />)}
      <div className="flex gap-2 pt-2">
        <Textarea rows={2} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Responder…" />
        <Button onClick={() => send.mutate()} disabled={send.isPending} className="btn-glow shrink-0">
          <Send className="size-4" />
        </Button>
      </div>
    </div>
  );
}

function Bubble({ sender, content }: { sender: "customer" | "support"; content: string }) {
  const isMe = sender === "customer";
  return (
    <div className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${isMe ? "bg-primary text-primary-foreground" : "bg-surface-2 text-foreground border border-border"}`}>
        {content}
      </div>
    </div>
  );
}

function FaqHelper({ issueType, userId }: { issueType: string; userId: string }) {
  const [resolved, setResolved] = useState<boolean | null>(null);
  const { data: articles = [] } = useQuery({
    queryKey: ["faq-suggest", issueType],
    queryFn: async () => {
      const { data } = await supabase
        .from("help_articles")
        .select("id, slug, title, category_id, help_categories(slug)")
        .eq("is_published", true)
        .textSearch("title", issueType.split(" ").slice(0, 3).join(" "), { type: "websearch", config: "portuguese" })
        .limit(3);
      if (data && data.length > 0) return data;
      const { data: fallback } = await supabase
        .from("help_articles")
        .select("id, slug, title, category_id, help_categories(slug)")
        .eq("is_published", true)
        .ilike("title", `%${issueType.split(" ")[0]}%`)
        .limit(3);
      return fallback ?? [];
    },
  });

  async function mark(value: boolean, articleId?: string) {
    setResolved(value);
    await (supabase as unknown as { from: (t: string) => { insert: (r: unknown) => Promise<unknown> } })
      .from("faq_resolution_log")
      .insert({ user_id: userId, issue_type: issueType, article_id: articleId ?? null, resolved: value });
    if (value) toast.success("Que bom! Marcamos como resolvido.");
  }

  if (articles.length === 0 || resolved === true) return null;

  return (
    <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 space-y-2">
      <p className="text-xs font-medium text-primary">💡 Antes de abrir o ticket, talvez isso ajude:</p>
      <ul className="space-y-1">
        {articles.map((a) => {
          const cat = (a as { help_categories?: { slug?: string } }).help_categories?.slug ?? "geral";
          return (
            <li key={a.id}>
              <a
                href={`/ajuda/${cat}/${a.slug}`}
                target="_blank"
                rel="noreferrer"
                onClick={() => mark(false, a.id)}
                className="text-sm text-primary hover:underline"
              >
                → {a.title}
              </a>
            </li>
          );
        })}
      </ul>
      <div className="flex gap-2 pt-1">
        <Button size="sm" variant="outline" onClick={() => mark(true)}>Resolveu minha dúvida</Button>
        <Button size="sm" variant="ghost" onClick={() => mark(false)}>Ainda preciso de ajuda</Button>
      </div>
    </div>
  );
}
