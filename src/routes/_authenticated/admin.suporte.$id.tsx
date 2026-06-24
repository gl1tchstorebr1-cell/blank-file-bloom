import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Send, User, Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { AdminCard, StatusBadge, inputClass, Field } from "@/lib/admin-ui";
import { fmtDateTime, logAction } from "@/lib/admin-utils";

const TEMPLATES = [
  { label: "Key inválida", text: "Olá! Identificamos um problema com sua key. Vou trocar agora mesmo." },
  { label: "Aguardando pagamento", text: "Olá! Estamos aguardando a confirmação do pagamento. Pode demorar alguns minutos." },
  { label: "Resolvido", text: "Pronto! Problema resolvido. Qualquer coisa, chama aqui de novo." },
  { label: "Solicitar vídeo", text: "Pra entender melhor, você consegue gravar um vídeo curto mostrando o problema?" },
];

export const Route = createFileRoute("/_authenticated/admin/suporte/$id")({
  component: TicketDetailPage,
});

function TicketDetailPage() {
  const { id } = Route.useParams();
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const [reply, setReply] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: ticket } = useQuery({
    queryKey: ["admin-ticket", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("support_tickets").select("*").eq("id", id).single();
      if (error) throw error;
      return data;
    },
  });

  const { data: messages = [] } = useQuery({
    queryKey: ["admin-ticket-msgs", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("ticket_messages").select("*").eq("ticket_id", id).order("created_at");
      if (error) throw error;
      return data;
    },
    refetchInterval: 5_000,
  });

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [messages]);

  useEffect(() => {
    const ch = supabase.channel(`admin-ticket-${id}`).on("postgres_changes",
      { event: "INSERT", schema: "public", table: "ticket_messages", filter: `ticket_id=eq.${id}` },
      () => qc.invalidateQueries({ queryKey: ["admin-ticket-msgs", id] })).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [id, qc]);

  const send = useMutation({
    mutationFn: async (content: string) => {
      const { error } = await supabase.from("ticket_messages").insert({ ticket_id: id, sender: "admin", content });
      if (error) throw error;
      await logAction({ adminId: user.id, actionType: "ticket_replied", description: `Respondeu ticket ${ticket?.ticket_code}`, targetType: "ticket", targetId: id });
    },
    onSuccess: () => { setReply(""); qc.invalidateQueries({ queryKey: ["admin-ticket-msgs", id] }); },
  });

  const updateField = useMutation({
    mutationFn: async (patch: Record<string, unknown>) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await supabase.from("support_tickets").update(patch as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Atualizado"); qc.invalidateQueries({ queryKey: ["admin-ticket", id] }); qc.invalidateQueries({ queryKey: ["admin-tickets"] }); },
  });

  if (!ticket) return <p className="text-muted-foreground text-sm">Carregando…</p>;

  return (
    <div className="space-y-4">
      <Link to="/admin/suporte" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Suporte</Link>

      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <p className="font-mono text-primary text-sm">{ticket.ticket_code}</p>
          <h1 className="font-display text-2xl font-bold">{ticket.product ?? "Ticket"}</h1>
        </div>
        <StatusBadge status={ticket.status} />
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-4">
        <AdminCard className="flex flex-col h-[calc(100vh-260px)] min-h-[500px]">
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="rounded-lg bg-surface-2 p-3 text-sm">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Descrição inicial</p>
              <p>{ticket.description}</p>
            </div>
            {messages.map((m) => {
              const isAdmin = m.sender === "admin" || m.sender === "support";
              return (
                <div key={m.id} className={`flex gap-3 ${isAdmin ? "flex-row-reverse" : ""}`}>
                  <div className={`size-8 rounded-full flex items-center justify-center shrink-0 ${isAdmin ? "bg-primary/20 text-primary" : "bg-surface-2 text-muted-foreground"}`}>
                    {isAdmin ? <Shield className="size-4" /> : <User className="size-4" />}
                  </div>
                  <div className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${isAdmin ? "bg-primary/15 border border-primary/25" : "bg-surface-2"}`}>
                    <p className="whitespace-pre-wrap break-words">{m.content}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">{fmtDateTime(m.created_at)}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-border p-4 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {TEMPLATES.map((t) => (
                <button key={t.label} onClick={() => setReply(t.text)} className="text-[11px] px-2 py-1 rounded-md bg-surface-2 hover:bg-surface-2/70 text-muted-foreground">{t.label}</button>
              ))}
            </div>
            <div className="flex gap-2">
              <textarea className={`${inputClass} flex-1 min-h-[60px]`} placeholder="Sua resposta…" value={reply} onChange={(e) => setReply(e.target.value)} />
              <div className="flex flex-col gap-2">
                <Button onClick={() => reply.trim() && send.mutate(reply)} disabled={!reply.trim() || send.isPending}><Send className="size-4" /></Button>
                <Button variant="outline" size="sm" onClick={() => { if (reply.trim()) send.mutate(reply); updateField.mutate({ status: "resolved", resolved_at: new Date().toISOString() }); }}>Resolver</Button>
              </div>
            </div>
          </div>
        </AdminCard>

        <div className="space-y-4">
          <AdminCard className="p-4 space-y-3">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Controles</p>
            <Field label="Status">
              <select className={inputClass} value={ticket.status} onChange={(e) => updateField.mutate({ status: e.target.value, resolved_at: e.target.value === "resolved" ? new Date().toISOString() : null })}>
                <option value="open">Aberto</option><option value="in_review">Em análise</option><option value="resolved">Resolvido</option><option value="closed">Fechado</option>
              </select>
            </Field>
            <Field label="Prioridade">
              <select className={inputClass} value={ticket.priority} onChange={(e) => updateField.mutate({ priority: e.target.value })}>
                <option value="normal">Normal</option><option value="urgent">Urgente</option>
              </select>
            </Field>
          </AdminCard>

          <AdminCard className="p-4 space-y-2 text-sm">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Dados</p>
            <KV k="Cliente" v={<Link to="/admin/clientes/$id" params={{ id: ticket.user_id }} className="text-primary hover:underline font-mono text-xs">{ticket.user_id.slice(0, 8)}…</Link>} />
            <KV k="Produto" v={ticket.product ?? "—"} />
            <KV k="Tipo" v={ticket.issue_type ?? "—"} />
            <KV k="Aberto em" v={<span className="text-xs">{fmtDateTime(ticket.created_at)}</span>} />
            {ticket.order_id && <KV k="Pedido" v={<span className="font-mono text-xs">{ticket.order_id.slice(0, 8)}…</span>} />}
          </AdminCard>
        </div>
      </div>
    </div>
  );
}

function KV({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="flex items-start gap-3"><span className="text-muted-foreground w-20 shrink-0 text-xs">{k}</span><span className="flex-1 break-all">{v}</span></div>;
}
