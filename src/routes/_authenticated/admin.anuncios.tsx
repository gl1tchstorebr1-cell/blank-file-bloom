import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Edit2, Trash2, Eye } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader, AdminCard, Badge, Modal, Field, inputClass } from "@/lib/admin-ui";
import { fmtDate } from "@/lib/admin-utils";

type Json = Record<string, unknown>;
type Announcement = {
  id: string; title: string; display_type: "banner_top" | "banner_center" | "popup" | "notification";
  content: Json; target: string; valid_from: string | null; valid_until: string | null; views: number; is_active: boolean;
};

export const Route = createFileRoute("/_authenticated/admin/anuncios")({
  component: AnunciosPage,
});

function AnunciosPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Partial<Announcement> | null>(null);

  const { data: items = [] } = useQuery({
    queryKey: ["admin-announcements"],
    queryFn: async () => {
      const { data } = await supabase.from("announcements").select("*").order("created_at", { ascending: false });
      return (data ?? []) as Announcement[];
    },
  });

  const save = useMutation({
    mutationFn: async (a: Partial<Announcement>) => {
      const payload = {
        title: a.title!, display_type: a.display_type ?? "banner_top",
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        content: (a.content ?? {}) as any, target: a.target ?? "all",
        valid_from: a.valid_from || null, valid_until: a.valid_until || null,
        is_active: a.is_active ?? true,
      };
      if (a.id) { const { error } = await supabase.from("announcements").update(payload).eq("id", a.id); if (error) throw error; }
      else { const { error } = await supabase.from("announcements").insert(payload); if (error) throw error; }
    },
    onSuccess: () => { toast.success("Salvo"); setEditing(null); qc.invalidateQueries({ queryKey: ["admin-announcements"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("announcements").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { toast.success("Excluído"); qc.invalidateQueries({ queryKey: ["admin-announcements"] }); },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Anúncios e Banners" subtitle={`${items.length} anúncio(s)`}
        actions={<Button onClick={() => setEditing({ display_type: "banner_top", is_active: true, content: { title: "", text: "", button_label: "", button_url: "" } })}><Plus className="size-4" /> Novo anúncio</Button>} />

      <div className="grid sm:grid-cols-2 gap-4">
        {items.map((a) => {
          const c = a.content as { title?: string; text?: string };
          return (
            <AdminCard key={a.id} className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{a.title}</p>
                  <div className="flex gap-2 mt-1 flex-wrap">
                    <Badge tone="primary">{a.display_type}</Badge>
                    <Badge tone={a.is_active ? "success" : "muted"}>{a.is_active ? "Ativo" : "Inativo"}</Badge>
                  </div>
                </div>
              </div>
              <p className="text-sm text-muted-foreground line-clamp-2">{c.text || c.title || "—"}</p>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span><Eye className="size-3 inline mr-1" /> {a.views} views</span>
                <span>{a.valid_until ? `até ${fmtDate(a.valid_until)}` : "permanente"}</span>
              </div>
              <div className="flex gap-1 pt-2 border-t border-border">
                <Button size="sm" variant="outline" className="flex-1" onClick={() => setEditing(a)}><Edit2 className="size-3" /> Editar</Button>
                <Button size="icon" variant="ghost" onClick={() => { if (confirm("Excluir?")) del.mutate(a.id); }}><Trash2 className="size-4 text-destructive" /></Button>
              </div>
            </AdminCard>
          );
        })}
        {!items.length && <p className="col-span-full text-sm text-muted-foreground text-center py-12">Sem anúncios.</p>}
      </div>

      {editing && (() => {
        const content = (editing.content ?? {}) as { title?: string; text?: string; button_label?: string; button_url?: string };
        const setContent = (patch: Partial<typeof content>) => setEditing({ ...editing, content: { ...content, ...patch } });
        return (
          <Modal title={editing.id ? "Editar anúncio" : "Novo anúncio"} onClose={() => setEditing(null)}>
            <Field label="Título interno"><input className={inputClass} value={editing.title ?? ""} onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></Field>
            <Field label="Tipo de exibição">
              <select className={inputClass} value={editing.display_type} onChange={(e) => setEditing({ ...editing, display_type: e.target.value as Announcement["display_type"] })}>
                <option value="banner_top">Banner topo</option><option value="banner_center">Banner central</option><option value="popup">Popup</option><option value="notification">Notificação</option>
              </select>
            </Field>
            <Field label="Título exibido"><input className={inputClass} value={content.title ?? ""} onChange={(e) => setContent({ title: e.target.value })} /></Field>
            <Field label="Texto"><textarea className={`${inputClass} min-h-[80px]`} value={content.text ?? ""} onChange={(e) => setContent({ text: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Texto do botão"><input className={inputClass} value={content.button_label ?? ""} onChange={(e) => setContent({ button_label: e.target.value })} /></Field>
              <Field label="URL do botão"><input className={inputClass} value={content.button_url ?? ""} onChange={(e) => setContent({ button_url: e.target.value })} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Válido de"><input type="date" className={inputClass} value={editing.valid_from?.slice(0, 10) ?? ""} onChange={(e) => setEditing({ ...editing, valid_from: e.target.value || null })} /></Field>
              <Field label="Válido até"><input type="date" className={inputClass} value={editing.valid_until?.slice(0, 10) ?? ""} onChange={(e) => setEditing({ ...editing, valid_until: e.target.value || null })} /></Field>
            </div>
            <Field label="Ativo">
              <select className={inputClass} value={String(editing.is_active ?? true)} onChange={(e) => setEditing({ ...editing, is_active: e.target.value === "true" })}>
                <option value="true">Sim</option><option value="false">Não</option>
              </select>
            </Field>
            <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setEditing(null)}>Cancelar</Button><Button onClick={() => save.mutate(editing)} disabled={!editing.title}>Salvar</Button></div>
          </Modal>
        );
      })()}
    </div>
  );
}
