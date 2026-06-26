import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Edit2, Trash2, Dices } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader, AdminCard, Badge, Modal, Field, inputClass } from "@/lib/admin-ui";
import { fmtDate, fmtBRL } from "@/lib/admin-utils";

export const Route = createFileRoute("/_authenticated/admin/cupons")({
  component: CuponsPage,
});

type Coupon = {
  id: string; code: string; discount_type: "percentage" | "fixed"; discount_value: number;
  applies_to: "all" | "products" | "categories"; max_uses: number; uses_per_customer: number;
  total_used: number; valid_from: string | null; valid_until: string | null; is_active: boolean;
};

function CuponsPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Partial<Coupon> | null>(null);

  const { data: coupons = [] } = useQuery({
    queryKey: ["admin-coupons"],
    queryFn: async () => {
      const { data } = await supabase.from("coupons").select("*").order("created_at", { ascending: false });
      return (data ?? []) as Coupon[];
    },
  });

  const save = useMutation({
    mutationFn: async (c: Partial<Coupon>) => {
      const payload = {
        code: (c.code ?? "").toUpperCase(), discount_type: c.discount_type ?? "percentage",
        discount_value: c.discount_value ?? 0, applies_to: c.applies_to ?? "all",
        max_uses: c.max_uses ?? 0, uses_per_customer: c.uses_per_customer ?? 1,
        valid_from: c.valid_from || null, valid_until: c.valid_until || null,
        is_active: c.is_active ?? true,
      };
      if (c.id) { const { error } = await supabase.from("coupons").update(payload).eq("id", c.id); if (error) throw error; }
      else { const { error } = await supabase.from("coupons").insert(payload); if (error) throw error; }
    },
    onSuccess: () => { toast.success("Salvo"); setEditing(null); qc.invalidateQueries({ queryKey: ["admin-coupons"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("coupons").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { toast.success("Excluído"); qc.invalidateQueries({ queryKey: ["admin-coupons"] }); },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Cupons de Desconto" subtitle={`${coupons.length} cupom(ns)`}
        actions={<Button onClick={() => setEditing({ discount_type: "percentage", discount_value: 10, applies_to: "all", uses_per_customer: 1, is_active: true })}><Plus className="size-4" /> Novo cupom</Button>} />

      <AdminCard className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-surface-2 text-left"><tr>
            <Th>Código</Th><Th>Desconto</Th><Th hide>Usos</Th><Th hide>Validade</Th><Th>Status</Th><Th />
          </tr></thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={c.id} className="border-t border-border">
                <Td><span className="font-mono font-bold text-primary">{c.code}</span></Td>
                <Td className="font-mono">{c.discount_type === "percentage" ? `${c.discount_value}%` : fmtBRL(c.discount_value)}</Td>
                <Td hide className="font-mono text-xs">{c.total_used} / {c.max_uses || "∞"}</Td>
                <Td hide className="text-xs text-muted-foreground">{c.valid_until ? fmtDate(c.valid_until) : "Sem expiração"}</Td>
                <Td><Badge tone={c.is_active ? "success" : "muted"}>{c.is_active ? "Ativo" : "Inativo"}</Badge></Td>
                <Td>
                  <Button size="icon" variant="ghost" onClick={() => setEditing(c)}><Edit2 className="size-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => { if (confirm("Excluir?")) del.mutate(c.id); }}><Trash2 className="size-4 text-destructive" /></Button>
                </Td>
              </tr>
            ))}
            {!coupons.length && <tr><td colSpan={6} className="text-center py-12 text-sm text-muted-foreground">Sem cupons</td></tr>}
          </tbody>
        </table>
      </AdminCard>

      {editing && (
        <Modal title={editing.id ? "Editar cupom" : "Novo cupom"} onClose={() => setEditing(null)}>
          <Field label="Código">
            <div className="flex gap-2">
              <input className={`${inputClass} font-mono uppercase`} value={editing.code ?? ""} onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "") })} />
              <Button variant="outline" onClick={() => setEditing({ ...editing, code: `GL1${Math.random().toString(36).slice(2, 7).toUpperCase()}` })}><Dices className="size-4" /></Button>
            </div>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tipo">
              <select className={inputClass} value={editing.discount_type} onChange={(e) => setEditing({ ...editing, discount_type: e.target.value as "percentage" | "fixed" })}>
                <option value="percentage">Percentual</option><option value="fixed">Valor fixo (R$)</option>
              </select>
            </Field>
            <Field label="Valor"><input type="number" step="0.01" className={inputClass} value={editing.discount_value} onChange={(e) => setEditing({ ...editing, discount_value: Number(e.target.value) })} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Usos máximos (0=ilimitado)"><input type="number" className={inputClass} value={editing.max_uses ?? 0} onChange={(e) => setEditing({ ...editing, max_uses: Number(e.target.value) })} /></Field>
            <Field label="Por cliente"><input type="number" className={inputClass} value={editing.uses_per_customer ?? 1} onChange={(e) => setEditing({ ...editing, uses_per_customer: Number(e.target.value) })} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Válido de"><input type="date" className={inputClass} value={editing.valid_from?.slice(0, 10) ?? ""} onChange={(e) => setEditing({ ...editing, valid_from: e.target.value || null })} /></Field>
            <Field label="Válido até"><input type="date" className={inputClass} value={editing.valid_until?.slice(0, 10) ?? ""} onChange={(e) => setEditing({ ...editing, valid_until: e.target.value || null })} /></Field>
          </div>
          <Field label="Status">
            <select className={inputClass} value={String(editing.is_active ?? true)} onChange={(e) => setEditing({ ...editing, is_active: e.target.value === "true" })}>
              <option value="true">Ativo</option><option value="false">Inativo</option>
            </select>
          </Field>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setEditing(null)}>Cancelar</Button><Button onClick={() => save.mutate(editing)} disabled={!editing.code}>Salvar</Button></div>
        </Modal>
      )}
    </div>
  );
}

function Th({ children, hide }: { children?: React.ReactNode; hide?: boolean }) { return <th className={`px-4 py-3 text-[10px] uppercase tracking-wider font-semibold text-muted-foreground ${hide ? "hidden md:table-cell" : ""}`}>{children}</th>; }
function Td({ children, className = "", hide }: { children?: React.ReactNode; className?: string; hide?: boolean }) { return <td className={`px-4 py-3 ${hide ? "hidden md:table-cell" : ""} ${className}`}>{children}</td>; }
