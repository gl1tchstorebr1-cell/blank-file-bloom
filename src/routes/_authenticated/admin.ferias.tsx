import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Pause, Play, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader, AdminCard, Badge, inputClass } from "@/lib/admin-ui";
import { fmtDate } from "@/lib/admin-utils";

export const Route = createFileRoute("/_authenticated/admin/ferias")({
  component: FeriasPage,
});

type Product = { id: string; name: string; is_paused: boolean; pause_reason: string | null; is_active: boolean };

function FeriasPage() {
  const qc = useQueryClient();
  const [reasonDraft, setReasonDraft] = useState<Record<string, string>>({});

  const { data: products = [] } = useQuery({
    queryKey: ["admin-products-pause"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, is_paused, pause_reason, is_active")
        .order("name");
      if (error) throw error;
      return data as Product[];
    },
  });

  const { data: waitlist = [] } = useQuery({
    queryKey: ["admin-restock-waitlist"],
    queryFn: async () => {
      const { data } = await supabase
        .from("restock_notifications")
        .select("id, email, product_id, created_at, notified_at, products(name)")
        .order("created_at", { ascending: false })
        .limit(200);
      return data ?? [];
    },
  });

  const toggle = useMutation({
    mutationFn: async (p: Product) => {
      const newState = !p.is_paused;
      const { error } = await supabase
        .from("products")
        .update({ is_paused: newState, pause_reason: newState ? reasonDraft[p.id] || "Reposição de estoque" : null })
        .eq("id", p.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Produto atualizado");
      qc.invalidateQueries({ queryKey: ["admin-products-pause"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Modo Férias / Manutenção" subtitle="Pause vendas de produtos temporariamente sem removê-los" />

      <AdminCard className="p-4">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-left">
              <tr>
                <th className="px-3 py-2 text-xs uppercase text-muted-foreground">Produto</th>
                <th className="px-3 py-2 text-xs uppercase text-muted-foreground">Status</th>
                <th className="px-3 py-2 text-xs uppercase text-muted-foreground">Motivo</th>
                <th className="px-3 py-2 text-xs uppercase text-muted-foreground w-32" />
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-t border-border">
                  <td className="px-3 py-2 font-medium">{p.name}</td>
                  <td className="px-3 py-2">
                    {!p.is_active ? <Badge tone="muted">Inativo</Badge>
                      : p.is_paused ? <Badge tone="warning">Pausado</Badge>
                      : <Badge tone="success">Vendendo</Badge>}
                  </td>
                  <td className="px-3 py-2">
                    {p.is_paused ? (
                      <span className="text-xs text-muted-foreground">{p.pause_reason}</span>
                    ) : (
                      <input
                        className={`${inputClass} h-8 text-xs`}
                        placeholder="Motivo (ex: reposição)"
                        value={reasonDraft[p.id] ?? ""}
                        onChange={(e) => setReasonDraft({ ...reasonDraft, [p.id]: e.target.value })}
                      />
                    )}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <Button size="sm" variant={p.is_paused ? "default" : "outline"} onClick={() => toggle.mutate(p)}>
                      {p.is_paused ? <><Play className="size-3 mr-1" /> Retomar</> : <><Pause className="size-3 mr-1" /> Pausar</>}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminCard>

      <AdminCard className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Mail className="size-4 text-primary" />
          <h3 className="font-semibold">Lista de espera ({waitlist.length})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-left">
              <tr>
                <th className="px-3 py-2 text-xs uppercase text-muted-foreground">Email</th>
                <th className="px-3 py-2 text-xs uppercase text-muted-foreground">Produto</th>
                <th className="px-3 py-2 text-xs uppercase text-muted-foreground">Inscrito em</th>
                <th className="px-3 py-2 text-xs uppercase text-muted-foreground">Notificado?</th>
              </tr>
            </thead>
            <tbody>
              {waitlist.map((w) => (
                <tr key={w.id} className="border-t border-border">
                  <td className="px-3 py-2 font-mono text-xs">{w.email}</td>
                  <td className="px-3 py-2">{(w.products as { name: string } | null)?.name ?? "—"}</td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">{fmtDate(w.created_at)}</td>
                  <td className="px-3 py-2">
                    {w.notified_at ? <Badge tone="success">Sim</Badge> : <Badge tone="muted">Aguardando</Badge>}
                  </td>
                </tr>
              ))}
              {!waitlist.length && (
                <tr><td colSpan={4} className="text-center py-8 text-sm text-muted-foreground">Ninguém na lista de espera ainda.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </AdminCard>
    </div>
  );
}
