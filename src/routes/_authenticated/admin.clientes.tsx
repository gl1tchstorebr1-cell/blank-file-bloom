import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { Eye, Ban } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader, AdminCard, inputClass } from "@/lib/admin-ui";
import { fmtBRL, fmtDate } from "@/lib/admin-utils";

export const Route = createFileRoute("/_authenticated/admin/clientes")({
  component: ClientesPage,
});

function ClientesPage() {
  const [search, setSearch] = useState("");

  const { data: customers = [] } = useQuery({
    queryKey: ["admin-customers"],
    queryFn: async () => {
      const { data: profiles, error } = await supabase
        .from("profiles").select("id, full_name, created_at").order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      const ids = (profiles ?? []).map((p) => p.id);
      const { data: orders } = await supabase
        .from("orders").select("user_id, amount_paid, status, created_at").in("user_id", ids);
      return (profiles ?? []).map((p) => {
        const userOrders = (orders ?? []).filter((o) => o.user_id === p.id);
        const totalSpent = userOrders.filter((o) => o.status === "completed").reduce((s, o) => s + Number(o.amount_paid), 0);
        const lastOrder = userOrders.sort((a, b) => b.created_at.localeCompare(a.created_at))[0]?.created_at;
        return { ...p, ordersCount: userOrders.length, totalSpent, lastOrder };
      });
    },
  });

  const filtered = useMemo(() => {
    if (!search) return customers;
    const q = search.toLowerCase();
    return customers.filter((c) => (c.full_name ?? "").toLowerCase().includes(q) || c.id.includes(q));
  }, [customers, search]);

  return (
    <div className="space-y-6">
      <PageHeader title="Clientes" subtitle={`${filtered.length} cliente(s)`} />

      <AdminCard className="p-4">
        <input className={`${inputClass} max-w-md`} placeholder="Buscar por nome ou ID…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </AdminCard>

      <AdminCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-left">
              <tr>
                <Th>Cliente</Th><Th hide>Cadastro</Th><Th hide>Pedidos</Th><Th>Total gasto</Th><Th hide>Último pedido</Th><Th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} className="border-t border-border hover:bg-surface-2/50">
                  <Td>
                    <div className="flex items-center gap-3">
                      <div className="size-9 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-primary font-semibold text-sm">
                        {(c.full_name ?? "?").charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium truncate">{c.full_name || "Sem nome"}</p>
                        <p className="text-xs text-muted-foreground font-mono">{c.id.slice(0, 8)}…</p>
                      </div>
                    </div>
                  </Td>
                  <Td hide className="text-xs text-muted-foreground">{fmtDate(c.created_at)}</Td>
                  <Td hide className="font-mono">{c.ordersCount}</Td>
                  <Td className="font-mono text-success">{fmtBRL(c.totalSpent)}</Td>
                  <Td hide className="text-xs text-muted-foreground">{c.lastOrder ? fmtDate(c.lastOrder) : "—"}</Td>
                  <Td>
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" asChild>
                        <Link to="/admin/clientes/$id" params={{ id: c.id }}><Eye className="size-4" /></Link>
                      </Button>
                      <Button size="icon" variant="ghost" disabled><Ban className="size-4" /></Button>
                    </div>
                  </Td>
                </tr>
              ))}
              {!filtered.length && <tr><td colSpan={6} className="text-center py-12 text-sm text-muted-foreground">Nenhum cliente</td></tr>}
            </tbody>
          </table>
        </div>
      </AdminCard>
    </div>
  );
}

function Th({ children, hide }: { children?: React.ReactNode; hide?: boolean }) { return <th className={`px-4 py-3 text-[10px] uppercase tracking-wider font-semibold text-muted-foreground ${hide ? "hidden md:table-cell" : ""}`}>{children}</th>; }
function Td({ children, className = "", hide }: { children?: React.ReactNode; className?: string; hide?: boolean }) { return <td className={`px-4 py-3 ${hide ? "hidden md:table-cell" : ""} ${className}`}>{children}</td>; }
