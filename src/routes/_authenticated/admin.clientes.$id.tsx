import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Mail, Package, KeyRound, LifeBuoy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, AdminCard, KpiCard, StatusBadge } from "@/lib/admin-ui";
import { fmtBRL, fmtDateTime } from "@/lib/admin-utils";

export const Route = createFileRoute("/_authenticated/admin/clientes/$id")({
  component: ClienteDetalhePage,
});

function ClienteDetalhePage() {
  const { id } = Route.useParams();
  const [tab, setTab] = useState<"orders" | "keys" | "tickets">("orders");

  const { data } = useQuery({
    queryKey: ["admin-customer-detail", id],
    queryFn: async () => {
      const [profile, orders, keys, tickets] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
        supabase.from("orders").select("*").eq("user_id", id).order("created_at", { ascending: false }),
        supabase.from("keys").select("*").eq("user_id", id).order("created_at", { ascending: false }),
        supabase.from("support_tickets").select("*").eq("user_id", id).order("created_at", { ascending: false }),
      ]);
      const completed = (orders.data ?? []).filter((o) => o.status === "completed");
      const totalSpent = completed.reduce((s, o) => s + Number(o.amount_paid), 0);
      const openTickets = (tickets.data ?? []).filter((t) => t.status === "open").length;
      return { profile: profile.data, orders: orders.data ?? [], keys: keys.data ?? [], tickets: tickets.data ?? [], totalSpent, openTickets };
    },
  });

  if (!data?.profile) return <p className="text-muted-foreground text-sm">Carregando…</p>;
  const p = data.profile;

  return (
    <div className="space-y-6">
      <Link to="/admin/clientes" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Clientes</Link>

      <PageHeader title={p.full_name || "Sem nome"} subtitle={`ID: ${p.id}`} />

      <div className="grid sm:grid-cols-3 gap-4">
        <KpiCard tone="primary" icon={<Package className="size-5" />} label="Pedidos" value={data.orders.length} />
        <KpiCard tone="success" icon={<Mail className="size-5" />} label="Total gasto" value={fmtBRL(data.totalSpent)} />
        <KpiCard tone="destructive" icon={<LifeBuoy className="size-5" />} label="Tickets abertos" value={data.openTickets} />
      </div>

      <div className="flex gap-2 border-b border-border">
        {(["orders", "keys", "tickets"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm border-b-2 -mb-px transition-colors ${tab === t ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
            {t === "orders" ? "Pedidos" : t === "keys" ? "Keys" : "Tickets"}
          </button>
        ))}
      </div>

      <AdminCard className="overflow-hidden">
        {tab === "orders" && (
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-left"><tr>
              <Th>Código</Th><Th>Produto</Th><Th>Valor</Th><Th>Status</Th><Th hide>Data</Th>
            </tr></thead>
            <tbody>
              {data.orders.map((o) => (
                <tr key={o.id} className="border-t border-border">
                  <Td><span className="font-mono text-xs text-primary">{o.order_code}</span></Td>
                  <Td>{o.product_name}</Td>
                  <Td className="font-mono text-success">{fmtBRL(o.amount_paid)}</Td>
                  <Td><StatusBadge status={o.status} /></Td>
                  <Td hide className="text-xs text-muted-foreground">{fmtDateTime(o.created_at)}</Td>
                </tr>
              ))}
              {!data.orders.length && <tr><td colSpan={5} className="text-center py-8 text-sm text-muted-foreground">Sem pedidos</td></tr>}
            </tbody>
          </table>
        )}
        {tab === "keys" && (
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-left"><tr>
              <Th>Produto</Th><Th hide>Tipo</Th><Th>Conteúdo</Th><Th hide>Criada em</Th>
            </tr></thead>
            <tbody>
              {data.keys.map((k) => (
                <tr key={k.id} className="border-t border-border">
                  <Td>{k.product_name}</Td>
                  <Td hide className="text-xs">{k.key_type}</Td>
                  <Td className="font-mono text-xs text-muted-foreground truncate max-w-[200px]">{k.serial_key || k.login || "—"}</Td>
                  <Td hide className="text-xs text-muted-foreground">{fmtDateTime(k.created_at)}</Td>
                </tr>
              ))}
              {!data.keys.length && <tr><td colSpan={4} className="text-center py-8 text-sm text-muted-foreground">Sem keys</td></tr>}
            </tbody>
          </table>
        )}
        {tab === "tickets" && (
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-left"><tr>
              <Th>Código</Th><Th>Produto</Th><Th>Status</Th><Th hide>Aberto em</Th>
            </tr></thead>
            <tbody>
              {data.tickets.map((t) => (
                <tr key={t.id} className="border-t border-border">
                  <Td><Link to="/admin/suporte/$id" params={{ id: t.id }} className="font-mono text-xs text-primary hover:underline">{t.ticket_code}</Link></Td>
                  <Td>{t.product ?? "—"}</Td>
                  <Td><StatusBadge status={t.status} /></Td>
                  <Td hide className="text-xs text-muted-foreground">{fmtDateTime(t.created_at)}</Td>
                </tr>
              ))}
              {!data.tickets.length && <tr><td colSpan={4} className="text-center py-8 text-sm text-muted-foreground">Sem tickets</td></tr>}
            </tbody>
          </table>
        )}
      </AdminCard>
    </div>
  );
}

function Th({ children, hide }: { children?: React.ReactNode; hide?: boolean }) { return <th className={`px-4 py-3 text-[10px] uppercase tracking-wider font-semibold text-muted-foreground ${hide ? "hidden md:table-cell" : ""}`}>{children}</th>; }
function Td({ children, className = "", hide }: { children?: React.ReactNode; className?: string; hide?: boolean }) { return <td className={`px-4 py-3 ${hide ? "hidden md:table-cell" : ""} ${className}`}>{children}</td>; }
