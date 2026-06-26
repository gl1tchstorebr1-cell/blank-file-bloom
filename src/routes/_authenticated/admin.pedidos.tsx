import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Download, Eye, X, Copy, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader, AdminCard, StatusBadge, Modal, Field, inputClass } from "@/lib/admin-ui";
import { fmtBRL, fmtDateTime, exportToCSV, logAction } from "@/lib/admin-utils";

export const Route = createFileRoute("/_authenticated/admin/pedidos")({
  component: PedidosPage,
});

function PedidosPage() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null);

  const { data: orders = [] } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders").select("*").order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      return data;
    },
  });

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (status !== "all" && o.status !== status) return false;
      if (search && !`${o.order_code} ${o.product_name}`.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [orders, search, status]);

  const updateStatus = useMutation({
    mutationFn: async ({ id, newStatus }: { id: string; newStatus: string }) => {
      const { error } = await supabase.from("orders").update({ status: newStatus }).eq("id", id);
      if (error) throw error;
      await logAction({ adminId: user.id, actionType: "order_status_changed", description: `Alterou status do pedido para ${newStatus}`, targetType: "order", targetId: id });
    },
    onSuccess: () => {
      toast.success("Status atualizado");
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
    },
  });

  function handleExport() {
    exportToCSV(filtered.map((o) => ({
      codigo: o.order_code, produto: o.product_name, valor: o.amount_paid,
      status: o.status, pagamento: o.payment_method, data: o.created_at,
    })), "pedidos");
    toast.success("Exportado");
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Pedidos" subtitle={`${filtered.length} de ${orders.length}`} actions={
        <Button onClick={handleExport} variant="outline"><Download className="size-4" /> Exportar CSV</Button>
      } />

      <AdminCard className="p-4 flex flex-wrap gap-3">
        <input className={`${inputClass} max-w-xs`} placeholder="Buscar por código ou produto…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className={`${inputClass} max-w-[180px]`} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">Todos status</option>
          <option value="pending">Pendente</option>
          <option value="completed">Concluído</option>
          <option value="cancelled">Cancelado</option>
          <option value="refunded">Reembolsado</option>
        </select>
      </AdminCard>

      <AdminCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-left">
              <tr>
                <Th>Código</Th><Th>Produto</Th><Th hide>Valor</Th><Th hide>Pagamento</Th><Th hide>Data</Th><Th>Status</Th><Th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.id} className="border-t border-border hover:bg-surface-2/50">
                  <Td><span className="font-mono text-primary text-xs">{o.order_code}</span></Td>
                  <Td>{o.product_name}</Td>
                  <Td hide><span className="font-mono text-success">{fmtBRL(o.amount_paid)}</span></Td>
                  <Td hide className="text-xs text-muted-foreground">{o.payment_method ?? "—"}</Td>
                  <Td hide className="text-xs text-muted-foreground">{fmtDateTime(o.created_at)}</Td>
                  <Td><StatusBadge status={o.status} /></Td>
                  <Td><Button size="icon" variant="ghost" onClick={() => setSelectedOrder(o.id)}><Eye className="size-4" /></Button></Td>
                </tr>
              ))}
              {!filtered.length && <tr><td colSpan={7} className="text-center py-12 text-sm text-muted-foreground">Nenhum pedido</td></tr>}
            </tbody>
          </table>
        </div>
      </AdminCard>

      {selectedOrder && (
        <OrderDrawer
          orderId={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onStatusChange={(newStatus) => updateStatus.mutate({ id: selectedOrder, newStatus })}
        />
      )}
    </div>
  );
}

function Th({ children, hide }: { children?: React.ReactNode; hide?: boolean }) {
  return <th className={`px-4 py-3 text-[10px] uppercase tracking-wider font-semibold text-muted-foreground ${hide ? "hidden md:table-cell" : ""}`}>{children}</th>;
}
function Td({ children, className = "", hide }: { children?: React.ReactNode; className?: string; hide?: boolean }) {
  return <td className={`px-4 py-3 ${hide ? "hidden md:table-cell" : ""} ${className}`}>{children}</td>;
}

function OrderDrawer({ orderId, onClose, onStatusChange }: { orderId: string; onClose: () => void; onStatusChange: (s: string) => void }) {
  const { data: order } = useQuery({
    queryKey: ["admin-order-detail", orderId],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("*").eq("id", orderId).single();
      if (error) throw error;
      return data;
    },
  });

  const { data: customer } = useQuery({
    queryKey: ["admin-order-customer", order?.user_id],
    enabled: !!order?.user_id,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("full_name").eq("id", order!.user_id).maybeSingle();
      return data;
    },
  });

  const { data: deliveredKey } = useQuery({
    queryKey: ["admin-order-key", orderId],
    queryFn: async () => {
      const { data } = await supabase.from("keys").select("*").eq("order_id", orderId).maybeSingle();
      return data;
    },
  });

  const [copied, setCopied] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <aside className="absolute inset-y-0 right-0 w-full max-w-md bg-surface border-l border-border flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div>
            <p className="text-xs text-muted-foreground">Pedido</p>
            <p className="font-mono font-bold text-primary">{order?.order_code}</p>
          </div>
          <Button size="icon" variant="ghost" onClick={onClose}><X className="size-4" /></Button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {order && (
            <>
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Status</p>
                <select value={order.status} onChange={(e) => onStatusChange(e.target.value)} className={inputClass}>
                  <option value="pending">Pendente</option>
                  <option value="completed">Concluído</option>
                  <option value="cancelled">Cancelado</option>
                  <option value="refunded">Reembolsado</option>
                </select>
              </div>

              <div className="space-y-2">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Pedido</p>
                <KV k="Produto" v={order.product_name} />
                <KV k="Valor pago" v={<span className="font-mono text-success">{fmtBRL(order.amount_paid)}</span>} />
                <KV k="Pagamento" v={order.payment_method ?? "—"} />
                <KV k="Criado em" v={fmtDateTime(order.created_at)} />
                <KV k="IP" v={order.ip_address ?? "—"} />
              </div>

              <div className="space-y-2">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Cliente</p>
                <KV k="Nome" v={customer?.full_name ?? "—"} />
                <KV k="ID" v={<span className="font-mono text-xs">{order.user_id?.slice(0, 8)}…</span>} />
              </div>

              <div className="space-y-2">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Key entregue</p>
                {deliveredKey ? (
                  <AdminCard className="p-3 space-y-1">
                    {deliveredKey.login && <KV k="Login" v={<span className="font-mono text-xs">{deliveredKey.login}</span>} />}
                    {deliveredKey.password && <KV k="Senha" v={<span className="font-mono text-xs">{deliveredKey.password}</span>} />}
                    {deliveredKey.serial_key && (
                      <div className="flex items-center gap-2 mt-2">
                        <code className="flex-1 text-xs bg-surface-2 px-2 py-1 rounded font-mono break-all">{deliveredKey.serial_key}</code>
                        <Button size="icon" variant="ghost" onClick={() => { navigator.clipboard.writeText(deliveredKey.serial_key!); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
                          {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
                        </Button>
                      </div>
                    )}
                  </AdminCard>
                ) : (
                  <p className="text-xs text-muted-foreground">Nenhuma key entregue ainda.</p>
                )}
              </div>

              <Field label="Notas internas">
                <textarea
                  className={`${inputClass} min-h-[80px]`}
                  defaultValue={order.internal_notes ?? ""}
                  onBlur={async (e) => {
                    if (e.target.value !== (order.internal_notes ?? "")) {
                      await supabase.from("orders").update({ internal_notes: e.target.value }).eq("id", order.id);
                      toast.success("Nota salva");
                    }
                  }}
                />
              </Field>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

function KV({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 text-sm">
      <span className="text-muted-foreground w-24 shrink-0">{k}</span>
      <span className="flex-1 break-all">{v}</span>
    </div>
  );
}
