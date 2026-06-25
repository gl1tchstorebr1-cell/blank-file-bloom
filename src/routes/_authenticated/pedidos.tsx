import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Search, KeyRound, LifeBuoy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { StatusBadge, EmptyState } from "./dashboard";
import { OrderProgress } from "@/components/order-progress";
import TextType from "@/components/text-type";

export const Route = createFileRoute("/_authenticated/pedidos")({
  component: PedidosPage,
});

function PedidosPage() {
  const { user } = Route.useRouteContext();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");

  const qc = useQueryClient();

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["orders", user.id],
    queryFn: async () => (await supabase.from("orders").select("*").order("created_at", { ascending: false })).data ?? [],
  });

  useEffect(() => {
    const ch = supabase
      .channel(`orders-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: `user_id=eq.${user.id}` }, (p) => {
        qc.invalidateQueries({ queryKey: ["orders", user.id] });
        if (p.eventType === "UPDATE") {
          const oldRow = p.old as { status?: string } | null;
          const n = p.new as { order_code: string; status: string };
          if (oldRow?.status && oldRow.status !== n.status) {
            toast.info(`Pedido ${n.order_code} atualizado: ${n.status}`);
          }
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user.id, qc]);

  const filtered = orders.filter((o) => {
    if (status !== "all" && o.status !== status) return false;
    if (q && !o.product_name.toLowerCase().includes(q.toLowerCase()) && !o.order_code.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <TextType as="h1" className="text-2xl md:text-3xl font-display font-bold" text={["Meus Pedidos", "Suas compras", "Histórico de keys"]} typingSpeed={60} pauseDuration={2500} />
        <p className="text-sm text-muted-foreground mt-1">Histórico completo de compras</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Buscar por produto ou código…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-full sm:w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="completed">Concluído</SelectItem>
            <SelectItem value="pending">Pendente</SelectItem>
            <SelectItem value="cancelled">Cancelado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-24 rounded-xl bg-surface-2 animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-xl"><EmptyState text="Nenhum pedido encontrado." /></div>
      ) : (
        <div className="space-y-3">
          {filtered.map((o) => (
            <div key={o.id} className="glass-card rounded-xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row gap-4 sm:items-center">
                <div className="size-16 rounded-lg bg-surface-2 border border-border flex items-center justify-center overflow-hidden shrink-0">
                  {o.product_image ? <img src={o.product_image} alt="" className="size-full object-cover" /> : <KeyRound className="size-6 text-muted-foreground" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold">{o.product_name}</p>
                  <p className="text-xs text-muted-foreground font-mono mt-0.5">#{o.order_code}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(o.created_at).toLocaleString("pt-BR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                  <span className="font-mono text-success font-semibold">R$ {Number(o.amount_paid).toFixed(2)}</span>
                  <StatusBadge status={o.status} />
                </div>
                <div className="flex gap-2 sm:flex-col">
                  <Link to="/keys"><Button size="sm" variant="outline" className="w-full"><KeyRound className="size-3 mr-1" />Keys</Button></Link>
                  <Link to="/suporte"><Button size="sm" variant="ghost" className="w-full"><LifeBuoy className="size-3 mr-1" />Suporte</Button></Link>
                </div>
              </div>
              <OrderProgress status={o.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
