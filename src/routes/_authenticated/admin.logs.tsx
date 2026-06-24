import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Activity } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, AdminCard, inputClass, Badge } from "@/lib/admin-ui";
import { fmtDateTime } from "@/lib/admin-utils";

export const Route = createFileRoute("/_authenticated/admin/logs")({
  component: LogsPage,
});

const ACTION_TONE: Record<string, "success" | "info" | "warning" | "destructive" | "muted"> = {
  product_created: "success", keys_added: "success", keys_generated: "success", admin_added: "success",
  product_updated: "info", order_status_changed: "info", ticket_replied: "info",
  keys_invalidated: "warning",
  product_deleted: "destructive", keys_deleted: "destructive", admin_removed: "destructive",
};

function LogsPage() {
  const [search, setSearch] = useState("");
  const [typeF, setTypeF] = useState("all");

  const { data: logs = [] } = useQuery({
    queryKey: ["admin-logs"],
    queryFn: async () => {
      const { data, error } = await supabase.from("system_logs").select("*").order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      return data;
    },
  });

  const types = useMemo(() => Array.from(new Set(logs.map((l) => l.action_type))), [logs]);
  const filtered = useMemo(() => logs.filter((l) =>
    (typeF === "all" || l.action_type === typeF) &&
    (!search || `${l.description} ${l.action_type}`.toLowerCase().includes(search.toLowerCase()))
  ), [logs, search, typeF]);

  return (
    <div className="space-y-6">
      <PageHeader title="Logs do Sistema" subtitle={`${filtered.length} de ${logs.length} ações`} />

      <AdminCard className="p-4 flex flex-wrap gap-3">
        <input className={`${inputClass} max-w-xs`} placeholder="Buscar…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className={`${inputClass} max-w-[220px]`} value={typeF} onChange={(e) => setTypeF(e.target.value)}>
          <option value="all">Todas ações</option>
          {types.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </AdminCard>

      <AdminCard>
        {filtered.map((l) => (
          <div key={l.id} className="flex items-start gap-3 px-4 py-3 border-b border-border last:border-0">
            <div className="size-8 rounded-lg bg-surface-2 border border-border flex items-center justify-center text-muted-foreground shrink-0">
              <Activity className="size-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge tone={ACTION_TONE[l.action_type] ?? "muted"}>{l.action_type}</Badge>
                <span className="text-xs text-muted-foreground">{fmtDateTime(l.created_at)}</span>
              </div>
              <p className="text-sm mt-1">{l.description}</p>
              {l.target_id && <p className="text-[10px] text-muted-foreground/70 font-mono mt-0.5">{l.target_type} · {l.target_id}</p>}
            </div>
          </div>
        ))}
        {!filtered.length && <p className="p-12 text-center text-sm text-muted-foreground">Nenhum log registrado.</p>}
      </AdminCard>
    </div>
  );
}
