import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { LayoutGrid, List } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader, AdminCard, StatusBadge, Badge, inputClass } from "@/lib/admin-ui";
import { fmtDateTime } from "@/lib/admin-utils";

export const Route = createFileRoute("/_authenticated/admin/suporte")({
  component: SuportePage,
});

function SuportePage() {
  const [view, setView] = useState<"kanban" | "list">("kanban");
  const [search, setSearch] = useState("");

  const { data: tickets = [] } = useQuery({
    queryKey: ["admin-tickets"],
    queryFn: async () => {
      const { data, error } = await supabase.from("support_tickets").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = useMemo(() => tickets.filter((t) =>
    !search || `${t.ticket_code} ${t.product ?? ""} ${t.description ?? ""}`.toLowerCase().includes(search.toLowerCase())
  ), [tickets, search]);

  const cols = useMemo(() => ({
    open: filtered.filter((t) => t.status === "open"),
    in_review: filtered.filter((t) => t.status === "in_review"),
    resolved: filtered.filter((t) => t.status === "resolved" || t.status === "closed"),
  }), [filtered]);

  return (
    <div className="space-y-6">
      <PageHeader title="Central de Suporte" subtitle={
        <span className="flex gap-2 mt-1">
          <Badge tone="warning">{cols.open.length} Abertos</Badge>
          <Badge tone="info">{cols.in_review.length} Em análise</Badge>
          <Badge tone="success">{cols.resolved.length} Resolvidos</Badge>
        </span> as unknown as string
      } actions={
        <div className="flex gap-1 bg-surface-2 rounded-lg p-1">
          <Button size="sm" variant={view === "kanban" ? "default" : "ghost"} onClick={() => setView("kanban")}><LayoutGrid className="size-4" /></Button>
          <Button size="sm" variant={view === "list" ? "default" : "ghost"} onClick={() => setView("list")}><List className="size-4" /></Button>
        </div>
      } />

      <AdminCard className="p-4">
        <input className={`${inputClass} max-w-md`} placeholder="Buscar tickets…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </AdminCard>

      {view === "kanban" ? (
        <div className="grid md:grid-cols-3 gap-4">
          {(["open", "in_review", "resolved"] as const).map((col) => (
            <div key={col}>
              <h3 className="font-display font-bold mb-3 flex items-center gap-2 text-sm uppercase tracking-wider">
                {col === "open" ? "Abertos" : col === "in_review" ? "Em análise" : "Resolvidos"}
                <Badge tone="muted">{cols[col].length}</Badge>
              </h3>
              <div className="space-y-2 min-h-[200px]">
                {cols[col].map((t) => (
                  <Link key={t.id} to="/admin/suporte/$id" params={{ id: t.id }}>
                    <AdminCard className="p-3 hover:border-primary/40 cursor-pointer transition-colors">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-mono text-xs text-primary">{t.ticket_code}</span>
                        {t.priority === "urgent" && <Badge tone="destructive">URGENTE</Badge>}
                      </div>
                      <p className="text-sm font-medium truncate">{t.product ?? "—"}</p>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{t.description}</p>
                      <p className="text-[10px] text-muted-foreground mt-2">{fmtDateTime(t.created_at)}</p>
                    </AdminCard>
                  </Link>
                ))}
                {!cols[col].length && <p className="text-xs text-muted-foreground text-center py-8">Nenhum</p>}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <AdminCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-2 text-left"><tr>
                <Th>Código</Th><Th>Produto</Th><Th hide>Tipo</Th><Th hide>Prioridade</Th><Th>Status</Th><Th hide>Aberto em</Th>
              </tr></thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id} className="border-t border-border hover:bg-surface-2/50 cursor-pointer">
                    <Td><Link to="/admin/suporte/$id" params={{ id: t.id }} className="font-mono text-xs text-primary hover:underline">{t.ticket_code}</Link></Td>
                    <Td>{t.product ?? "—"}</Td>
                    <Td hide className="text-xs text-muted-foreground">{t.issue_type ?? "—"}</Td>
                    <Td hide>{t.priority === "urgent" ? <Badge tone="destructive">URGENTE</Badge> : <Badge tone="muted">Normal</Badge>}</Td>
                    <Td><StatusBadge status={t.status} /></Td>
                    <Td hide className="text-xs text-muted-foreground">{fmtDateTime(t.created_at)}</Td>
                  </tr>
                ))}
                {!filtered.length && <tr><td colSpan={6} className="text-center py-12 text-sm text-muted-foreground">Nenhum ticket</td></tr>}
              </tbody>
            </table>
          </div>
        </AdminCard>
      )}
    </div>
  );
}

function Th({ children, hide }: { children?: React.ReactNode; hide?: boolean }) { return <th className={`px-4 py-3 text-[10px] uppercase tracking-wider font-semibold text-muted-foreground ${hide ? "hidden md:table-cell" : ""}`}>{children}</th>; }
function Td({ children, className = "", hide }: { children?: React.ReactNode; className?: string; hide?: boolean }) { return <td className={`px-4 py-3 ${hide ? "hidden md:table-cell" : ""} ${className}`}>{children}</td>; }
