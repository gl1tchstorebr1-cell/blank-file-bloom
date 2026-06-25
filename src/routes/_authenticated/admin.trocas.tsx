import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { RefreshCw, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, AdminCard, Badge } from "@/lib/admin-ui";
import { fmtDateTime } from "@/lib/admin-utils";

export const Route = createFileRoute("/_authenticated/admin/trocas")({
  component: TrocasPage,
});

function TrocasPage() {
  const { data: rows = [] } = useQuery({
    queryKey: ["admin-key-replacements"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("key_replacements")
        .select("id, reason, created_at, product_id, order_id, products(name)")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });

  const stats = useMemo(() => {
    const byProduct = new Map<string, { name: string; count: number }>();
    rows.forEach((r) => {
      const name = (r.products as { name: string } | null)?.name ?? "—";
      const id = r.product_id ?? name;
      const e = byProduct.get(id) ?? { name, count: 0 };
      e.count += 1;
      byProduct.set(id, e);
    });
    return [...byProduct.values()].sort((a, b) => b.count - a.count);
  }, [rows]);

  return (
    <div className="space-y-6">
      <PageHeader title="Histórico de Trocas de Keys" subtitle="Produtos com alta taxa de troca indicam fornecedor problemático" />

      <div className="grid md:grid-cols-2 gap-4">
        <AdminCard className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="size-4 text-warning" />
            <h3 className="font-semibold">Ranking por produto</h3>
          </div>
          <div className="space-y-2">
            {stats.slice(0, 10).map((s) => (
              <div key={s.name} className="flex items-center justify-between text-sm border-b border-border pb-2">
                <span>{s.name}</span>
                <Badge tone={s.count >= 5 ? "destructive" : s.count >= 2 ? "warning" : "muted"}>{s.count} troca(s)</Badge>
              </div>
            ))}
            {!stats.length && <p className="text-sm text-muted-foreground">Nenhuma troca registrada.</p>}
          </div>
        </AdminCard>

        <AdminCard className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <RefreshCw className="size-4 text-primary" />
            <h3 className="font-semibold">Como registrar</h3>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Ao atender um ticket de key inválida, marque a key original como inválida no estoque
            e use o botão "Registrar troca" no detalhe do pedido. O histórico aparecerá aqui.
          </p>
        </AdminCard>
      </div>

      <AdminCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-left">
              <tr>
                <th className="px-4 py-3 text-xs uppercase text-muted-foreground">Data</th>
                <th className="px-4 py-3 text-xs uppercase text-muted-foreground">Produto</th>
                <th className="px-4 py-3 text-xs uppercase text-muted-foreground">Motivo</th>
                <th className="px-4 py-3 text-xs uppercase text-muted-foreground">Pedido</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-border">
                  <td className="px-4 py-3 text-xs text-muted-foreground">{fmtDateTime(r.created_at)}</td>
                  <td className="px-4 py-3 font-medium">{(r.products as { name: string } | null)?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-sm">{r.reason}</td>
                  <td className="px-4 py-3 font-mono text-xs">{r.order_id?.slice(0, 8) ?? "—"}</td>
                </tr>
              ))}
              {!rows.length && (
                <tr><td colSpan={4} className="text-center py-12 text-sm text-muted-foreground">Sem registros de troca ainda.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </AdminCard>
    </div>
  );
}
