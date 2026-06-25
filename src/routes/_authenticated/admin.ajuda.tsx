import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Edit2, Trash2, FolderPlus, FileText, ArrowLeft, Save, X, ExternalLink, Eye, EyeOff, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/admin/ajuda")({
  component: AdminHelp,
});

type Category = { id: string; slug: string; name: string; description: string | null; icon: string | null; sort_order: number; is_published: boolean };
type Article = { id: string; category_id: string; slug: string; title: string; excerpt: string | null; content: string; is_published: boolean; sort_order: number };

function AdminHelp() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();

  const { data: isAdmin, isLoading: checking } = useQuery({
    queryKey: ["is-admin", user.id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      if (error) throw error;
      return data === true;
    },
  });

  const { data: categories } = useQuery({
    queryKey: ["admin-categories"],
    enabled: isAdmin === true,
    queryFn: async () => {
      const { data, error } = await supabase.from("help_categories").select("*").order("sort_order");
      if (error) throw error;
      return (data ?? []) as Category[];
    },
  });

  const { data: articles } = useQuery({
    queryKey: ["admin-articles"],
    enabled: isAdmin === true,
    queryFn: async () => {
      const { data, error } = await supabase.from("help_articles").select("*").order("sort_order");
      if (error) throw error;
      return (data ?? []) as Article[];
    },
  });

  const [editingCat, setEditingCat] = useState<Partial<Category> | null>(null);
  const [editingArt, setEditingArt] = useState<Partial<Article> | null>(null);

  const saveCat = useMutation({
    mutationFn: async (c: Partial<Category>) => {
      const payload = { slug: c.slug!, name: c.name!, description: c.description ?? null, icon: c.icon ?? null, sort_order: c.sort_order ?? 0, is_published: c.is_published ?? true };
      if (c.id) {
        const { error } = await supabase.from("help_categories").update(payload).eq("id", c.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("help_categories").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success("Categoria salva");
      setEditingCat(null);
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
      qc.invalidateQueries({ queryKey: ["help-categories"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const delCat = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("help_categories").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Categoria excluída");
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
      qc.invalidateQueries({ queryKey: ["admin-articles"] });
    },
  });

  const saveArt = useMutation({
    mutationFn: async (a: Partial<Article>) => {
      const payload = {
        category_id: a.category_id!, slug: a.slug!, title: a.title!,
        excerpt: a.excerpt ?? null, content: a.content!,
        is_published: a.is_published ?? true, sort_order: a.sort_order ?? 0,
      };
      if (a.id) {
        const { error } = await supabase.from("help_articles").update(payload).eq("id", a.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("help_articles").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success("Artigo salvo");
      setEditingArt(null);
      qc.invalidateQueries({ queryKey: ["admin-articles"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const delArt = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("help_articles").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Artigo excluído");
      qc.invalidateQueries({ queryKey: ["admin-articles"] });
    },
  });

  const togglePub = useMutation({
    mutationFn: async ({ id, is_published }: { id: string; is_published: boolean }) => {
      const { error } = await supabase.from("help_articles").update({ is_published }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_d, v) => {
      toast.success(v.is_published ? "Artigo publicado" : "Artigo despublicado");
      qc.invalidateQueries({ queryKey: ["admin-articles"] });
      qc.invalidateQueries({ queryKey: ["help-articles"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleCatPub = useMutation({
    mutationFn: async ({ id, is_published }: { id: string; is_published: boolean }) => {
      const { error } = await supabase.from("help_categories").update({ is_published }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
      qc.invalidateQueries({ queryKey: ["help-categories"] });
    },
  });

  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState<string>("all");
  const filteredArticles = (articles ?? []).filter((a) => {
    if (filterCat !== "all" && a.category_id !== filterCat) return false;
    if (search && !`${a.title} ${a.slug} ${a.excerpt ?? ""}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  if (checking) return <p className="text-muted-foreground text-sm">Verificando permissões…</p>;

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto py-20 text-center">
        <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="size-4" /> Voltar
        </Link>
        <h1 className="font-display text-2xl font-bold mb-2">Acesso restrito</h1>
        <p className="text-muted-foreground text-sm">
          Apenas administradores acessam este painel. Peça para um admin executar no banco:
        </p>
        <pre className="mt-4 text-left text-xs bg-surface border border-border rounded-lg p-4 overflow-x-auto">
{`INSERT INTO public.user_roles (user_id, role)
VALUES ('${user.id}', 'admin');`}
        </pre>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <header className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-extrabold">Admin · Central de Ajuda</h1>
          <p className="text-sm text-muted-foreground mt-1">Gerencie categorias e artigos.</p>
        </div>
        <a href="/ajuda" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline">
          Ver central pública <ExternalLink className="size-3.5" />
        </a>
      </header>

      {/* Categories */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-bold flex items-center gap-2"><FolderPlus className="size-4 text-primary" /> Categorias</h2>
          <Button size="sm" onClick={() => setEditingCat({ sort_order: (categories?.length ?? 0) + 1, is_published: true })}>
            <Plus className="size-4" /> Nova categoria
          </Button>
        </div>
        <div className="rounded-xl bg-surface border border-border overflow-hidden">
          {(categories ?? []).map((c) => (
            <div key={c.id} className="flex items-center gap-3 px-4 py-3 border-b border-border last:border-0">
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{c.name} <span className="text-xs text-muted-foreground font-mono">/{c.slug}</span></p>
                {c.description && <p className="text-xs text-muted-foreground truncate">{c.description}</p>}
              </div>
              <Button size="icon" variant="ghost" title={c.is_published ? "Despublicar" : "Publicar"}
                onClick={() => toggleCatPub.mutate({ id: c.id, is_published: !c.is_published })}>
                {c.is_published ? <Eye className="size-4 text-success" /> : <EyeOff className="size-4 text-warning" />}
              </Button>
              <Button size="icon" variant="ghost" onClick={() => setEditingCat(c)}><Edit2 className="size-4" /></Button>
              <Button size="icon" variant="ghost" onClick={() => { if (confirm("Excluir categoria e todos os artigos dela?")) delCat.mutate(c.id); }}>
                <Trash2 className="size-4 text-destructive" />
              </Button>
            </div>
          ))}
          {(categories ?? []).length === 0 && <p className="p-6 text-sm text-muted-foreground text-center">Sem categorias.</p>}
        </div>
      </section>

      {/* Articles */}
      <section>
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <h2 className="font-display text-lg font-bold flex items-center gap-2"><FileText className="size-4 text-primary" /> Artigos</h2>
          <Button size="sm" disabled={!categories?.length} onClick={() => setEditingArt({ category_id: categories?.[0]?.id, is_published: true, sort_order: 1, content: "" })}>
            <Plus className="size-4" /> Novo artigo
          </Button>
        </div>
        <div className="flex gap-2 mb-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por título, slug ou resumo…"
              className="w-full pl-9 pr-3 h-10 bg-surface border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
            />
          </div>
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="h-10 px-3 bg-surface border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
          >
            <option value="all">Todas as categorias</option>
            {(categories ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="rounded-xl bg-surface border border-border overflow-hidden">
          {filteredArticles.map((a) => {
            const cat = categories?.find((c) => c.id === a.category_id);
            return (
              <div key={a.id} className="flex items-center gap-3 px-4 py-3 border-b border-border last:border-0">
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{a.title}</p>
                  <p className="text-xs text-muted-foreground truncate">{cat?.name ?? "?"} · /{a.slug}</p>
                </div>
                <a
                  href={`/ajuda/${cat?.slug}/${a.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  title="Pré-visualizar"
                  className="inline-flex items-center justify-center size-9 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground"
                >
                  <ExternalLink className="size-4" />
                </a>
                <Button size="icon" variant="ghost" title={a.is_published ? "Despublicar" : "Publicar"}
                  onClick={() => togglePub.mutate({ id: a.id, is_published: !a.is_published })}>
                  {a.is_published ? <Eye className="size-4 text-success" /> : <EyeOff className="size-4 text-warning" />}
                </Button>
                <Button size="icon" variant="ghost" onClick={() => setEditingArt(a)}><Edit2 className="size-4" /></Button>
                <Button size="icon" variant="ghost" onClick={() => { if (confirm("Excluir artigo?")) delArt.mutate(a.id); }}>
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            );
          })}
          {filteredArticles.length === 0 && <p className="p-6 text-sm text-muted-foreground text-center">Nenhum artigo encontrado.</p>}
        </div>
      </section>

      {editingCat && (
        <CategoryDialog
          value={editingCat}
          onClose={() => setEditingCat(null)}
          onSave={(v) => saveCat.mutate(v)}
          saving={saveCat.isPending}
        />
      )}
      {editingArt && categories && (
        <ArticleDialog
          value={editingArt}
          categories={categories}
          onClose={() => setEditingArt(null)}
          onSave={(v) => saveArt.mutate(v)}
          saving={saveArt.isPending}
        />
      )}
    </div>
  );
}

function CategoryDialog({ value, onClose, onSave, saving }: { value: Partial<Category>; onClose: () => void; onSave: (v: Partial<Category>) => void; saving: boolean }) {
  const [v, setV] = useState(value);
  return (
    <Modal title={v.id ? "Editar categoria" : "Nova categoria"} onClose={onClose}>
      <Field label="Nome">
        <input className="input" value={v.name ?? ""} onChange={(e) => setV({ ...v, name: e.target.value })} />
      </Field>
      <Field label="Slug (URL)">
        <input className="input font-mono" value={v.slug ?? ""} onChange={(e) => setV({ ...v, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} />
      </Field>
      <Field label="Descrição">
        <input className="input" value={v.description ?? ""} onChange={(e) => setV({ ...v, description: e.target.value })} />
      </Field>
      <Field label="Ícone (Rocket, CreditCard, Key, Shield, LifeBuoy)">
        <input className="input" value={v.icon ?? ""} onChange={(e) => setV({ ...v, icon: e.target.value })} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Ordem">
          <input type="number" className="input" value={v.sort_order ?? 0} onChange={(e) => setV({ ...v, sort_order: Number(e.target.value) })} />
        </Field>
        <Field label="Publicado">
          <select className="input" value={String(v.is_published ?? true)} onChange={(e) => setV({ ...v, is_published: e.target.value === "true" })}>
            <option value="true">Sim</option>
            <option value="false">Não</option>
          </select>
        </Field>
      </div>
      <FooterBtns onClose={onClose} onSave={() => onSave(v)} saving={saving} disabled={!v.name || !v.slug} />
    </Modal>
  );
}

function ArticleDialog({ value, categories, onClose, onSave, saving }: { value: Partial<Article>; categories: Category[]; onClose: () => void; onSave: (v: Partial<Article>) => void; saving: boolean }) {
  const [v, setV] = useState(value);
  return (
    <Modal title={v.id ? "Editar artigo" : "Novo artigo"} onClose={onClose}>
      <Field label="Categoria">
        <select className="input" value={v.category_id ?? ""} onChange={(e) => setV({ ...v, category_id: e.target.value })}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <Field label="Título">
        <input className="input" value={v.title ?? ""} onChange={(e) => setV({ ...v, title: e.target.value })} />
      </Field>
      <Field label="Slug (URL)">
        <input className="input font-mono" value={v.slug ?? ""} onChange={(e) => setV({ ...v, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} />
      </Field>
      <Field label="Resumo (1 linha)">
        <input className="input" value={v.excerpt ?? ""} onChange={(e) => setV({ ...v, excerpt: e.target.value })} />
      </Field>
      <Field label="Conteúdo (use **negrito** e linhas em branco para parágrafos)">
        <textarea className="input min-h-[200px] font-mono text-sm" value={v.content ?? ""} onChange={(e) => setV({ ...v, content: e.target.value })} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Ordem">
          <input type="number" className="input" value={v.sort_order ?? 0} onChange={(e) => setV({ ...v, sort_order: Number(e.target.value) })} />
        </Field>
        <Field label="Publicado">
          <select className="input" value={String(v.is_published ?? true)} onChange={(e) => setV({ ...v, is_published: e.target.value === "true" })}>
            <option value="true">Sim</option>
            <option value="false">Não</option>
          </select>
        </Field>
      </div>
      <FooterBtns onClose={onClose} onSave={() => onSave(v)} saving={saving} disabled={!v.title || !v.slug || !v.category_id || !v.content} />
    </Modal>
  );
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-surface border border-border rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-surface">
          <h3 className="font-display font-bold">{title}</h3>
          <Button size="icon" variant="ghost" onClick={onClose}><X className="size-4" /></Button>
        </div>
        <div className="p-5 space-y-4">
          {children}
        </div>
        <style>{`.input { width:100%; background: var(--input); border:1px solid var(--border); border-radius:8px; padding:0.55rem 0.75rem; font-size:0.875rem; outline:none; }
        .input:focus { border-color: var(--primary); box-shadow: 0 0 0 2px color-mix(in oklab, var(--primary) 30%, transparent); }`}</style>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs text-muted-foreground mb-1.5 block">{label}</span>
      {children}
    </label>
  );
}

function FooterBtns({ onClose, onSave, saving, disabled }: { onClose: () => void; onSave: () => void; saving: boolean; disabled: boolean }) {
  return (
    <div className="flex justify-end gap-2 pt-2">
      <Button variant="ghost" onClick={onClose}>Cancelar</Button>
      <Button onClick={onSave} disabled={disabled || saving}>
        <Save className="size-4" /> {saving ? "Salvando…" : "Salvar"}
      </Button>
    </div>
  );
}
