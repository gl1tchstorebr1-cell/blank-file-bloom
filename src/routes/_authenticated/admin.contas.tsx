import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, KeyRound, Activity, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader, AdminCard, Modal, Field, inputClass, Badge, EmptyState, KpiCard } from "@/lib/admin-ui";
import { fmtDateTime } from "@/lib/admin-utils";

export const Route = createFileRoute("/_authenticated/admin/contas")({
  component: AdminAccountHealth,
});

type EventRow = {
  id: string; key_id: string; product_id: string | null;
  event_type: "password_changed" | "simultaneous_access" | "needs_replacement" | "replaced" | "ok";
  notes: string | null; resolved_at: string | null; created_at: string;
  product_keys?: { login: string | null; product_id: string };
  products?: { name: string } | null;
};

const TYPE_LABEL: Record<string, { label: string; tone: "warning" | "destructive" | "success" | "info" }> = {
  password_changed: { label: "Senha trocada", tone: "warning" },
  simultaneous_access: { label: "Acessos simultâneos", tone: "warning" },
  needs_replacement: { label: "Precisa substituir", tone: "destructive" },
  replaced: { label: "Substituída", tone: "success" },
  ok: { label: "OK", tone: "info" },
};

function AdminAccountHealth() {
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);

  const { data = [], isLoading } = useQuery({
    queryKey: ["admin-account-health"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("account_health_events")
        .select("*, product_keys(login,product_id), products(name)")
        .order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return (data ?? []) as EventRow[];
    },
  });

  const resolve = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("account_health_events")
        .update({ resolved_at: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Marcado como resolvido"); qc.invalidateQueries({ queryKey: ["admin-account-health"] }); },
  });

  const unresolved = data.filter((e) => !e.resolved_at);
  const needsReplacement = unresolved.filter((e) => e.event_type === "needs_replacement").length;
  const passwordChanged = unresolved.filter((e) => e.event_type === "password_changed").length;
  const concurrent = unresolved.filter((e) => e.event_type === "simultaneous_access").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Saúde das contas compartilhadas"
        subtitle="Registre incidentes (senha trocada, acesso simultâneo, substituição) e mantenha histórico por key."
        actions={<Button onClick={() => setAdding(true)}><Plus className="size-4" /> Novo evento</Button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard tone="destructive" icon={<KeyRound className="size-5" />} label="Precisam substituir" value={needsReplacement} />
        <KpiCard tone="warning" icon={<Activity className="size-5" />} label="Senha trocada" value={passwordChanged} />
        <KpiCard tone="warning" icon={<Activity className="size-5" />} label="Acesso simultâneo" value={concurrent} />
      </div>

      <AdminCard className="p-0 overflow-hidden">
        {isLoading ? (
          <p className="p-6 text-sm text-muted-foreground">Carregando…</p>
        ) : data.length === 0 ? (
          <EmptyState
            icon={<KeyRound className="size-6" />}
            title="Sem eventos registrados"
            description="Adicione um evento sempre que detectar problema em uma conta entregue."
          />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-xs text-muted-foreground uppercase">
              <tr>
                <th className="text-left px-4 py-3">Produto / Login</th>
                <th className="text-left px-4 py-3">Tipo</th>
                <th className="text-left px-4 py-3">Notas</th>
                <th className="text-left px-4 py-3">Quando</th>
                <th className="text-left px-4 py-3">Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.map((e) => {
                const t = TYPE_LABEL[e.event_type];
                return (
                  <tr key={e.id} className="border-t border-border">
                    <td className="px-4 py-3">
                      <div className="font-medium">{e.products?.name ?? "—"}</div>
                      <div className="text-xs text-muted-foreground font-mono">{e.product_keys?.login ?? e.key_id.slice(0, 8)}</div>
                    </td>
                    <td className="px-4 py-3"><Badge tone={t.tone}>{t.label}</Badge></td>
                    <td className="px-4 py-3 max-w-[360px] text-xs text-muted-foreground">{e.notes ?? "—"}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{fmtDateTime(e.created_at)}</td>
                    <td className="px-4 py-3">
                      {e.resolved_at
                        ? <Badge tone="success">Resolvido</Badge>
                        : <Badge tone="warning">Aberto</Badge>}
                    </td>
                    <td className="px-2">
                      {!e.resolved_at && (
                        <Button size="icon" variant="ghost" title="Marcar resolvido" onClick={() => resolve.mutate(e.id)}>
                          <CheckCircle2 className="size-4 text-success" />
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </AdminCard>

      {adding && <AddEventDialog onClose={() => setAdding(false)} />}
    </div>
  );
}

function AddEventDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [keyId, setKeyId] = useState("");
  const [eventType, setEventType] = useState<EventRow["event_type"]>("password_changed");
  const [notes, setNotes] = useState("");

  const { data: keys = [] } = useQuery({
    queryKey: ["admin-keys-options"],
    queryFn: async () => {
      const { data } = await supabase
        .from("product_keys")
        .select("id, login, product_id, products(name)")
        .eq("status", "delivered").order("delivered_at", { ascending: false }).limit(200);
      return (data ?? []) as { id: string; login: string | null; product_id: string; products: { name: string } | null }[];
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      const sel = keys.find((k) => k.id === keyId);
      const { error } = await supabase.from("account_health_events").insert({
        key_id: keyId,
        product_id: sel?.product_id ?? null,
        event_type: eventType,
        notes: notes.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Evento registrado");
      qc.invalidateQueries({ queryKey: ["admin-account-health"] });
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Modal title="Novo evento de conta" onClose={onClose}>
      <Field label="Key entregue">
        <select className={inputClass} value={keyId} onChange={(e) => setKeyId(e.target.value)}>
          <option value="">Selecione…</option>
          {keys.map((k) => (
            <option key={k.id} value={k.id}>
              {k.products?.name ?? "?"} — {k.login ?? k.id.slice(0, 8)}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Tipo de evento">
        <select className={inputClass} value={eventType} onChange={(e) => setEventType(e.target.value as EventRow["event_type"])}>
          <option value="password_changed">Senha trocada pelo cliente</option>
          <option value="simultaneous_access">Acessos simultâneos demais</option>
          <option value="needs_replacement">Precisa substituir</option>
          <option value="replaced">Substituída</option>
          <option value="ok">OK / verificada</option>
        </select>
      </Field>
      <Field label="Notas">
        <textarea className={inputClass} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button onClick={() => save.mutate()} disabled={!keyId || save.isPending}>
          {save.isPending ? "Salvando…" : "Registrar"}
        </Button>
      </div>
    </Modal>
  );
}
