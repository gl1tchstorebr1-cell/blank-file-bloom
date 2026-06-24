import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Edit2, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader, AdminCard, Modal, Field, inputClass } from "@/lib/admin-ui";
import { slugify } from "@/lib/admin-utils";

export const Route = createFileRoute("/_authenticated/admin/categorias")({
  component: CategoriasPage,
});

type Cat = { id: string; name: string; slug: string; icon: string | null; sort_order: number; is_active: boolean };

function CategoriasPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Partial<Cat> | null>(null);

  const { data: cats = [] } = useQuery({
    queryKey: ["admin-product-categories"],
    queryFn: async () => {
      const { data } = await supabase.from("product_categories").select("*").order("sort_order");
      return (data ?? []) as Cat[];
    },
  });

  const save = useMutation({
    mutationFn: async (c: Partial<Cat>) => {
      const payload = { name: c.name!, slug: c.slug || slugify(c.name!), icon: c.icon ?? null, sort_order: c.sort_order ?? 0, is_active: c.is_active ?? true };
      if (c.id) {
        const { error } = await supabase.from("product_categories").update(payload).eq("id", c.id); if (error) throw error;
      } else {
        const { error } = await supabase.from("product_categories").insert(payload); if (error) throw error;
      }
    },
    onSuccess: () => { toast.success("Salvo"); setEditing(null); qc.invalidateQueries({ queryKey: ["admin-product-categories"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("product_categories").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { toast.success("Excluída"); qc.invalidateQueries({ queryKey: ["admin-product-categories"] }); },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Categorias de Produtos" subtitle={`${cats.length} categoria(s)`}
        actions={<Button onClick={() => setEditing({ is_active: true, sort_order: cats.length + 1 })}><Plus className="size-4" /> Nova categoria</Button>} />

      <AdminCard className="overflow-hidden">
        {cats.map((c) => (
          <div key={c.id} className="flex items-center gap-3 px-4 py-3 border-b border-border last:border-0">
            <div className="flex-1">
              <p className="font-medium">{c.name} <span className="text-xs text-muted-foreground font-mono">/{c.slug}</span></p>
            </div>
            <Button size="icon" variant="ghost" onClick={() => setEditing(c)}><Edit2 className="size-4" /></Button>
            <Button size="icon" variant="ghost" onClick={() => { if (confirm("Excluir?")) del.mutate(c.id); }}><Trash2 className="size-4 text-destructive" /></Button>
          </div>
        ))}
        {!cats.length && <p className="p-12 text-sm text-muted-foreground text-center">Sem categorias.</p>}
      </AdminCard>

      {editing && (
        <Modal title={editing.id ? "Editar categoria" : "Nova categoria"} onClose={() => setEditing(null)}>
          <Field label="Nome"><input className={inputClass} value={editing.name ?? ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
          <Field label="Slug"><input className={`${inputClass} font-mono`} value={editing.slug ?? ""} onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })} /></Field>
          <Field label="Ordem"><input type="number" className={inputClass} value={editing.sort_order ?? 0} onChange={(e) => setEditing({ ...editing, sort_order: Number(e.target.value) })} /></Field>
          <Field label="Ativa">
            <select className={inputClass} value={String(editing.is_active ?? true)} onChange={(e) => setEditing({ ...editing, is_active: e.target.value === "true" })}>
              <option value="true">Sim</option><option value="false">Não</option>
            </select>
          </Field>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setEditing(null)}>Cancelar</Button><Button onClick={() => save.mutate(editing)} disabled={!editing.name}>Salvar</Button></div>
        </Modal>
      )}
    </div>
  );
}
