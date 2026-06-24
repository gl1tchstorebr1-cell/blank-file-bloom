import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Edit2, Trash2, Package as PackageIcon, Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader, AdminCard, Badge, Modal, Field, inputClass, EmptyState } from "@/lib/admin-ui";
import { fmtBRL, slugify, logAction } from "@/lib/admin-utils";

export const Route = createFileRoute("/_authenticated/admin/produtos")({
  component: ProdutosPage,
});

type Product = {
  id: string; name: string; slug: string; short_description: string | null; description: string | null;
  image_url: string | null; category_id: string | null; original_price: number | null; sale_price: number;
  delivery_type: string; is_unlimited: boolean; warranty_days: number; max_devices: number | null;
  tags: string[] | null; is_active: boolean; is_featured: boolean; total_sales: number;
};

function ProdutosPage() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Partial<Product> | null>(null);

  const { data: products = [] } = useQuery({
    queryKey: ["admin-products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data as Product[];
    },
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: async () => {
      const { data } = await supabase.from("product_categories").select("id, name").order("name");
      return data ?? [];
    },
  });

  const { data: stock = {} } = useQuery({
    queryKey: ["admin-stock-counts"],
    queryFn: async () => {
      const { data } = await supabase.from("product_keys").select("product_id, status");
      const counts: Record<string, number> = {};
      (data ?? []).filter((k) => k.status === "available").forEach((k) => { counts[k.product_id] = (counts[k.product_id] ?? 0) + 1; });
      return counts;
    },
  });

  const save = useMutation({
    mutationFn: async (p: Partial<Product>) => {
      const payload = {
        name: p.name!, slug: p.slug || slugify(p.name!),
        short_description: p.short_description ?? null, description: p.description ?? null,
        image_url: p.image_url ?? null, category_id: p.category_id ?? null,
        original_price: p.original_price ?? null, sale_price: p.sale_price ?? 0,
        delivery_type: p.delivery_type ?? "manual", is_unlimited: p.is_unlimited ?? false,
        warranty_days: p.warranty_days ?? 7, max_devices: p.max_devices ?? null,
        tags: p.tags ?? null, is_active: p.is_active ?? true, is_featured: p.is_featured ?? false,
      };
      if (p.id) {
        const { error } = await supabase.from("products").update(payload).eq("id", p.id);
        if (error) throw error;
        await logAction({ adminId: user.id, actionType: "product_updated", description: `Editou produto ${p.name}`, targetType: "product", targetId: p.id });
      } else {
        const { data, error } = await supabase.from("products").insert(payload).select().single();
        if (error) throw error;
        await logAction({ adminId: user.id, actionType: "product_created", description: `Criou produto ${p.name}`, targetType: "product", targetId: data.id });
      }
    },
    onSuccess: () => {
      toast.success("Produto salvo");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin-products"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
      await logAction({ adminId: user.id, actionType: "product_deleted", description: `Excluiu produto`, targetType: "product", targetId: id });
    },
    onSuccess: () => { toast.success("Excluído"); qc.invalidateQueries({ queryKey: ["admin-products"] }); },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Produtos" subtitle={`${products.length} produto(s)`}
        actions={<Button onClick={() => setEditing({ delivery_type: "credentials", is_active: true, warranty_days: 7 })}><Plus className="size-4" /> Novo produto</Button>} />

      {products.length === 0 ? (
        <EmptyState icon={<PackageIcon className="size-5" />} title="Nenhum produto" description="Crie o primeiro produto pra começar a vender."
          action={<Button onClick={() => setEditing({ delivery_type: "credentials", is_active: true, warranty_days: 7 })}><Plus className="size-4" /> Novo produto</Button>} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((p) => {
            const inStock = stock[p.id] ?? 0;
            const stockTone = p.is_unlimited ? "info" : inStock > 10 ? "success" : inStock > 4 ? "warning" : "destructive";
            return (
              <AdminCard key={p.id} className="overflow-hidden flex flex-col">
                <div className="aspect-[3/2] bg-surface-2 relative">
                  {p.image_url ? <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-muted-foreground"><PackageIcon className="size-8" /></div>}
                  {p.is_featured && <div className="absolute top-2 right-2"><Badge tone="primary"><Star className="size-3" /> Destaque</Badge></div>}
                </div>
                <div className="p-4 flex-1 flex flex-col gap-3">
                  <div>
                    <div className="flex gap-2 mb-2 flex-wrap">
                      <Badge tone={p.is_active ? "success" : "muted"}>{p.is_active ? "Ativo" : "Rascunho"}</Badge>
                      <Badge tone="primary">{p.delivery_type}</Badge>
                    </div>
                    <h3 className="font-semibold truncate">{p.name}</h3>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-mono font-bold text-success">{fmtBRL(p.sale_price)}</span>
                    <span className="text-xs text-muted-foreground">{p.total_sales} vendas</span>
                  </div>
                  <div className="text-xs">
                    Estoque: <Badge tone={stockTone}>{p.is_unlimited ? "Ilimitado" : `${inStock} keys`}</Badge>
                  </div>
                  <div className="flex gap-1 mt-auto">
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => setEditing(p)}><Edit2 className="size-3" /> Editar</Button>
                    <Button size="icon" variant="ghost" onClick={() => { if (confirm("Excluir produto?")) del.mutate(p.id); }}><Trash2 className="size-4 text-destructive" /></Button>
                  </div>
                </div>
              </AdminCard>
            );
          })}
        </div>
      )}

      {editing && <ProductDialog value={editing} categories={categories} onClose={() => setEditing(null)} onSave={(v) => save.mutate(v)} saving={save.isPending} />}
    </div>
  );
}

function ProductDialog({ value, categories, onClose, onSave, saving }: {
  value: Partial<Product>; categories: { id: string; name: string }[];
  onClose: () => void; onSave: (v: Partial<Product>) => void; saving: boolean;
}) {
  const [v, setV] = useState(value);
  return (
    <Modal title={v.id ? "Editar produto" : "Novo produto"} onClose={onClose} size="lg">
      <Field label="Nome"><input className={inputClass} value={v.name ?? ""} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
      <Field label="Slug" hint="Deixe vazio para gerar do nome"><input className={`${inputClass} font-mono`} value={v.slug ?? ""} onChange={(e) => setV({ ...v, slug: slugify(e.target.value) })} /></Field>
      <Field label="Descrição curta"><input className={inputClass} value={v.short_description ?? ""} onChange={(e) => setV({ ...v, short_description: e.target.value })} /></Field>
      <Field label="Descrição completa"><textarea className={`${inputClass} min-h-[100px]`} value={v.description ?? ""} onChange={(e) => setV({ ...v, description: e.target.value })} /></Field>
      <Field label="URL da imagem"><input className={inputClass} value={v.image_url ?? ""} onChange={(e) => setV({ ...v, image_url: e.target.value })} /></Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Categoria">
          <select className={inputClass} value={v.category_id ?? ""} onChange={(e) => setV({ ...v, category_id: e.target.value || null })}>
            <option value="">Sem categoria</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Tipo de entrega">
          <select className={inputClass} value={v.delivery_type ?? "manual"} onChange={(e) => setV({ ...v, delivery_type: e.target.value })}>
            <option value="credentials">Credenciais (login+senha)</option>
            <option value="full_access">Full access</option>
            <option value="serial_key">Serial / código</option>
            <option value="link">Link</option>
            <option value="invite">Convite</option>
            <option value="random">Aleatório</option>
            <option value="manual">Manual</option>
          </select>
        </Field>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Field label="Preço original (R$)"><input type="number" step="0.01" className={inputClass} value={v.original_price ?? ""} onChange={(e) => setV({ ...v, original_price: e.target.value ? Number(e.target.value) : null })} /></Field>
        <Field label="Preço venda (R$)"><input type="number" step="0.01" className={inputClass} value={v.sale_price ?? 0} onChange={(e) => setV({ ...v, sale_price: Number(e.target.value) })} /></Field>
        <Field label="Garantia (dias)"><input type="number" className={inputClass} value={v.warranty_days ?? 7} onChange={(e) => setV({ ...v, warranty_days: Number(e.target.value) })} /></Field>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Field label="Estoque ilimitado">
          <select className={inputClass} value={String(v.is_unlimited ?? false)} onChange={(e) => setV({ ...v, is_unlimited: e.target.value === "true" })}>
            <option value="false">Não</option><option value="true">Sim</option>
          </select>
        </Field>
        <Field label="Status">
          <select className={inputClass} value={String(v.is_active ?? true)} onChange={(e) => setV({ ...v, is_active: e.target.value === "true" })}>
            <option value="true">Ativo</option><option value="false">Rascunho</option>
          </select>
        </Field>
        <Field label="Destaque na home">
          <select className={inputClass} value={String(v.is_featured ?? false)} onChange={(e) => setV({ ...v, is_featured: e.target.value === "true" })}>
            <option value="false">Não</option><option value="true">Sim</option>
          </select>
        </Field>
      </div>

      <Field label="Tags (separadas por vírgula)">
        <input className={inputClass} value={(v.tags ?? []).join(", ")} onChange={(e) => setV({ ...v, tags: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} />
      </Field>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button onClick={() => onSave(v)} disabled={!v.name || saving}>{saving ? "Salvando…" : "Salvar"}</Button>
      </div>
    </Modal>
  );
}
