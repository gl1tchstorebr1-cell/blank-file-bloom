import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, ShieldAlert, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader, AdminCard, Modal, Field, inputClass, Badge, EmptyState } from "@/lib/admin-ui";
import { fmtDateTime } from "@/lib/admin-utils";

export const Route = createFileRoute("/_authenticated/admin/blacklist")({
  component: AdminBlacklist,
});

type Row = {
  id: string; email: string | null; cpf: string | null;
  reason: string; severity: "warn" | "block"; created_at: string;
};

function AdminBlacklist() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({
    queryKey: ["admin-blacklist"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("customer_blacklist").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  const [adding, setAdding] = useState(false);
  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("customer_blacklist").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Removido da blacklist"); qc.invalidateQueries({ queryKey: ["admin-blacklist"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Blacklist de clientes"
        subtitle="Emails e CPFs bloqueados de comprar. Reembolso fraudulento, chargeback, tickets falsos."
        actions={<Button onClick={() => setAdding(true)}><Plus className="size-4" /> Adicionar</Button>}
      />

      <AdminCard className="p-0 overflow-hidden">
        {isLoading ? (
          <p className="p-6 text-sm text-muted-foreground">Carregando…</p>
        ) : data.length === 0 ? (
          <EmptyState
            icon={<ShieldAlert className="size-6" />}
            title="Blacklist vazia"
            description="Adicione emails ou CPFs problemáticos para bloqueá-los antes da compra."
          />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-xs text-muted-foreground uppercase">
              <tr>
                <th className="text-left px-4 py-3">Email / CPF</th>
                <th className="text-left px-4 py-3">Motivo</th>
                <th className="text-left px-4 py-3">Severidade</th>
                <th className="text-left px-4 py-3">Adicionado</th>
                <th className="w-12" />
              </tr>
            </thead>
            <tbody>
              {data.map((r) => (
                <tr key={r.id} className="border-t border-border">
                  <td className="px-4 py-3 font-mono text-xs">
                    {r.email && <div>{r.email}</div>}
                    {r.cpf && <div className="text-muted-foreground">CPF: {r.cpf}</div>}
                  </td>
                  <td className="px-4 py-3 max-w-[400px]">{r.reason}</td>
                  <td className="px-4 py-3">
                    <Badge tone={r.severity === "block" ? "destructive" : "warning"}>
                      {r.severity === "block" ? "Bloqueio" : "Aviso"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{fmtDateTime(r.created_at)}</td>
                  <td className="px-2">
                    <Button size="icon" variant="ghost"
                      onClick={() => { if (confirm("Remover da blacklist?")) del.mutate(r.id); }}>
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </AdminCard>

      {adding && <AddDialog onClose={() => setAdding(false)} />}

      <AdminCard className="p-4 flex gap-3 items-start">
        <AlertTriangle className="size-4 text-warning shrink-0 mt-0.5" />
        <p className="text-xs text-muted-foreground">
          O bloqueio é verificado no servidor ao criar pedido (server fn <code>isBlacklisted</code>).
          Plugue na sua rota de checkout para impedir a compra de emails/CPFs listados.
        </p>
      </AdminCard>
    </div>
  );
}

function AddDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [cpf, setCpf] = useState("");
  const [reason, setReason] = useState("");
  const [severity, setSeverity] = useState<"warn" | "block">("block");

  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("customer_blacklist").insert({
        email: email.trim() ? email.trim().toLowerCase() : null,
        cpf: cpf.trim() || null,
        reason: reason.trim(),
        severity,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Adicionado à blacklist");
      qc.invalidateQueries({ queryKey: ["admin-blacklist"] });
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const canSave = (email.trim() || cpf.trim()) && reason.trim().length >= 3;

  return (
    <Modal title="Adicionar à blacklist" onClose={onClose}>
      <Field label="Email" hint="Opcional se preencher CPF">
        <input className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="cliente@email.com" />
      </Field>
      <Field label="CPF" hint="Opcional se preencher email">
        <input className={inputClass} value={cpf} onChange={(e) => setCpf(e.target.value.replace(/\D/g, ""))} placeholder="00000000000" />
      </Field>
      <Field label="Motivo">
        <textarea className={inputClass} rows={3} value={reason} onChange={(e) => setReason(e.target.value)}
          placeholder="Ex: chargeback em 12/06, abriu 3 tickets falsos pedindo reembolso." />
      </Field>
      <Field label="Severidade">
        <select className={inputClass} value={severity} onChange={(e) => setSeverity(e.target.value as "warn" | "block")}>
          <option value="block">Bloquear compra</option>
          <option value="warn">Apenas alertar admin</option>
        </select>
      </Field>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button onClick={() => add.mutate()} disabled={!canSave || add.isPending}>
          {add.isPending ? "Salvando…" : "Adicionar"}
        </Button>
      </div>
    </Modal>
  );
}
