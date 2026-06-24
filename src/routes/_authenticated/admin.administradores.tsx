import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader, AdminCard, Badge, Modal, Field, inputClass } from "@/lib/admin-ui";
import { fmtDate, logAction } from "@/lib/admin-utils";

export const Route = createFileRoute("/_authenticated/admin/administradores")({
  component: AdminsPage,
});

function AdminsPage() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [newUserId, setNewUserId] = useState("");
  const [newRole, setNewRole] = useState<"admin" | "moderator">("admin");

  const { data: admins = [] } = useQuery({
    queryKey: ["admin-admins"],
    queryFn: async () => {
      const { data: roles } = await supabase.from("user_roles").select("*").in("role", ["admin", "moderator"]);
      const ids = (roles ?? []).map((r) => r.user_id);
      const { data: profs } = ids.length ? await supabase.from("profiles").select("id, full_name, created_at").in("id", ids) : { data: [] };
      return (roles ?? []).map((r) => ({
        ...r,
        profile: profs?.find((p) => p.id === r.user_id),
      }));
    },
  });

  const add = useMutation({
    mutationFn: async () => {
      if (!newUserId) throw new Error("Informe o User ID");
      const { error } = await supabase.from("user_roles").insert({ user_id: newUserId, role: newRole });
      if (error) throw error;
      await logAction({ adminId: user.id, actionType: "admin_added", description: `Concedeu papel ${newRole} a ${newUserId}`, targetType: "user", targetId: newUserId });
    },
    onSuccess: () => { toast.success("Admin adicionado"); setAdding(false); setNewUserId(""); qc.invalidateQueries({ queryKey: ["admin-admins"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("user_roles").delete().eq("id", id);
      if (error) throw error;
      await logAction({ adminId: user.id, actionType: "admin_removed", description: `Revogou papel de admin`, targetType: "role", targetId: id });
    },
    onSuccess: () => { toast.success("Removido"); qc.invalidateQueries({ queryKey: ["admin-admins"] }); },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Administradores" subtitle={`${admins.length} pessoa(s) com acesso`}
        actions={<Button onClick={() => setAdding(true)}><Plus className="size-4" /> Adicionar admin</Button>} />

      <AdminCard className="overflow-hidden">
        {admins.map((a) => (
          <div key={a.id} className="flex items-center gap-4 px-4 py-3 border-b border-border last:border-0">
            <div className="size-10 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-primary"><Shield className="size-5" /></div>
            <div className="flex-1 min-w-0">
              <p className="font-medium">{a.profile?.full_name || "Sem nome"}</p>
              <p className="text-xs text-muted-foreground font-mono">{a.user_id}</p>
            </div>
            <Badge tone={a.role === "admin" ? "primary" : "info"}>{a.role}</Badge>
            <span className="text-xs text-muted-foreground">Desde {fmtDate(a.created_at)}</span>
            {a.user_id !== user.id && (
              <Button size="icon" variant="ghost" onClick={() => { if (confirm("Remover acesso?")) remove.mutate(a.id); }}><Trash2 className="size-4 text-destructive" /></Button>
            )}
          </div>
        ))}
        {!admins.length && <p className="p-12 text-center text-sm text-muted-foreground">Sem administradores cadastrados.</p>}
      </AdminCard>

      {adding && (
        <Modal title="Adicionar administrador" onClose={() => setAdding(false)}>
          <Field label="User ID (UUID do auth.users)" hint="Peça pro usuário fazer login e copie o ID dele.">
            <input className={`${inputClass} font-mono`} value={newUserId} onChange={(e) => setNewUserId(e.target.value)} placeholder="00000000-0000-…" />
          </Field>
          <Field label="Papel">
            <select className={inputClass} value={newRole} onChange={(e) => setNewRole(e.target.value as "admin" | "moderator")}>
              <option value="admin">admin (acesso total)</option>
              <option value="moderator">moderator (limitado)</option>
            </select>
          </Field>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setAdding(false)}>Cancelar</Button><Button onClick={() => add.mutate()} disabled={!newUserId}>Adicionar</Button></div>
        </Modal>
      )}

      <AdminCard className="p-4 border-warning/40 bg-warning/5 text-sm">
        <p className="text-warning font-semibold mb-1">⚠️ Permissões granulares</p>
        <p className="text-muted-foreground text-xs">Esta versão usa apenas os papéis <code>admin</code> e <code>moderator</code>. Permissões granulares por feature ainda não estão implementadas — admins têm acesso total.</p>
      </AdminCard>
    </div>
  );
}
