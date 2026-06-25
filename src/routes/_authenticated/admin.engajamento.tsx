import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Star, Sparkles, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader, AdminCard, Field, inputClass, Badge } from "@/lib/admin-ui";
import { fmtDateTime } from "@/lib/admin-utils";
import { generateRenewalCoupons } from "@/lib/customer-ops.functions";

export const Route = createFileRoute("/_authenticated/admin/engajamento")({
  component: EngajamentoPage,
});

function EngajamentoPage() {
  const qc = useQueryClient();
  const [discount, setDiscount] = useState(15);
  const [days, setDays] = useState(30);
  const gen = useServerFn(generateRenewalCoupons);

  const { data: reviews = [] } = useQuery({
    queryKey: ["admin-reviews"],
    queryFn: async () => {
      const { data } = await supabase
        .from("product_reviews")
        .select("id, rating, comment, is_published, created_at, products(name)")
        .order("created_at", { ascending: false })
        .limit(100);
      return data ?? [];
    },
  });

  const { data: coupons = [] } = useQuery({
    queryKey: ["admin-user-coupons"],
    queryFn: async () => {
      const { data } = await supabase
        .from("user_coupons")
        .select("id, code, discount_percent, reason, expires_at, used_at, created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      return data ?? [];
    },
  });

  const togglePub = useMutation({
    mutationFn: async (r: { id: string; is_published: boolean }) => {
      const { error } = await supabase.from("product_reviews").update({ is_published: !r.is_published }).eq("id", r.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-reviews"] }),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("product_reviews").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-reviews"] }),
  });

  async function runGen() {
    try {
      const r = await gen({ data: { discountPercent: discount, days } });
      toast.success(`${r.created} cupom(ns) criado(s).`);
      qc.invalidateQueries({ queryKey: ["admin-user-coupons"] });
    } catch (e) { toast.error((e as Error).message); }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Engajamento" subtitle="Avaliações pós-compra e cupons de renovação" />

      <AdminCard className="p-5">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="size-4 text-primary" />
          <h3 className="font-semibold">Gerar cupons de renovação</h3>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          Cria cupons exclusivos para clientes que não compram há mais de N dias. Valem 14 dias e ignoram quem já tem um cupom ativo.
        </p>
        <div className="grid sm:grid-cols-3 gap-3">
          <Field label="Desconto (%)"><input type="number" min={5} max={50} className={inputClass} value={discount} onChange={(e) => setDiscount(Number(e.target.value))} /></Field>
          <Field label="Dias sem comprar"><input type="number" min={7} className={inputClass} value={days} onChange={(e) => setDays(Number(e.target.value))} /></Field>
          <div className="flex items-end"><Button onClick={runGen} className="w-full">Gerar agora</Button></div>
        </div>
      </AdminCard>

      <AdminCard className="p-4">
        <h3 className="font-semibold mb-3">Cupons exclusivos ({coupons.length})</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-left">
              <tr>
                <th className="px-3 py-2 text-xs uppercase text-muted-foreground">Código</th>
                <th className="px-3 py-2 text-xs uppercase text-muted-foreground">%</th>
                <th className="px-3 py-2 text-xs uppercase text-muted-foreground">Motivo</th>
                <th className="px-3 py-2 text-xs uppercase text-muted-foreground">Expira</th>
                <th className="px-3 py-2 text-xs uppercase text-muted-foreground">Status</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.id} className="border-t border-border">
                  <td className="px-3 py-2 font-mono">{c.code}</td>
                  <td className="px-3 py-2">{c.discount_percent}%</td>
                  <td className="px-3 py-2 text-xs">{c.reason}</td>
                  <td className="px-3 py-2 text-xs">{new Date(c.expires_at).toLocaleDateString("pt-BR")}</td>
                  <td className="px-3 py-2">
                    {c.used_at ? <Badge tone="success">Usado</Badge>
                      : new Date(c.expires_at) < new Date() ? <Badge tone="muted">Expirado</Badge>
                      : <Badge tone="primary">Ativo</Badge>}
                  </td>
                </tr>
              ))}
              {!coupons.length && <tr><td colSpan={5} className="text-center py-8 text-sm text-muted-foreground">Nenhum cupom gerado ainda.</td></tr>}
            </tbody>
          </table>
        </div>
      </AdminCard>

      <AdminCard className="p-4">
        <h3 className="font-semibold mb-3">Avaliações de clientes ({reviews.length})</h3>
        <div className="space-y-2">
          {reviews.map((r) => (
            <div key={r.id} className="border border-border rounded-lg p-3 flex gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-medium text-sm">{(r.products as { name: string } | null)?.name ?? "—"}</p>
                  <div className="flex">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className={`size-3 ${r.rating >= n ? "fill-warning text-warning" : "text-muted-foreground"}`} />
                    ))}
                  </div>
                  {!r.is_published && <Badge tone="muted">Oculto</Badge>}
                </div>
                {r.comment && <p className="text-xs text-muted-foreground">{r.comment}</p>}
                <p className="text-[10px] text-muted-foreground mt-1">{fmtDateTime(r.created_at)}</p>
              </div>
              <div className="flex flex-col gap-1">
                <Button size="sm" variant="outline" onClick={() => togglePub.mutate({ id: r.id, is_published: r.is_published })}>
                  {r.is_published ? "Ocultar" : "Publicar"}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => del.mutate(r.id)}><Trash2 className="size-3" /></Button>
              </div>
            </div>
          ))}
          {!reviews.length && <p className="text-sm text-muted-foreground text-center py-8">Nenhuma avaliação ainda.</p>}
        </div>
      </AdminCard>
    </div>
  );
}
