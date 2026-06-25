import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { TrendingUp, Bell, Webhook, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader, AdminCard, Field, inputClass, Badge, EmptyState } from "@/lib/admin-ui";
import { checkLowStockAlerts, getSalesVelocity } from "@/lib/admin-ops.functions";

export const Route = createFileRoute("/_authenticated/admin/reposicao")({
  component: AdminRestock,
});

function AdminRestock() {
  const velocityFn = useServerFn(getSalesVelocity);
  const checkFn = useServerFn(checkLowStockAlerts);

  const { data: rows = [], isLoading, refetch } = useQuery({
    queryKey: ["sales-velocity"],
    queryFn: () => velocityFn(),
  });

  const runCheck = useMutation({
    mutationFn: () => checkFn(),
    onSuccess: (r) => {
      if (r.notified) toast.success(`Alerta enviado: ${r.critical.length} produto(s) críticos`);
      else if (r.critical.length) toast.warning(`${r.critical.length} crítico(s), mas Discord não enviou (config?)`);
      else toast.success("Nenhum produto em estoque crítico");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reposição inteligente"
        subtitle="Velocidade de vendas (14 dias) e quantos dias o estoque ainda dura."
        actions={
          <>
            <Button variant="outline" onClick={() => refetch()}>
              <TrendingUp className="size-4" /> Recalcular
            </Button>
            <Button onClick={() => runCheck.mutate()} disabled={runCheck.isPending}>
              <Bell className="size-4" /> {runCheck.isPending ? "Enviando…" : "Disparar alerta Discord"}
            </Button>
          </>
        }
      />

      <AlertsSettings />

      <AdminCard className="p-0 overflow-hidden">
        {isLoading ? (
          <p className="p-6 text-sm text-muted-foreground">Calculando velocidade…</p>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<TrendingUp className="size-6" />}
            title="Sem produtos com estoque finito"
            description="Produtos ilimitados não aparecem aqui."
          />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-xs text-muted-foreground uppercase">
              <tr>
                <th className="text-left px-4 py-3">Produto</th>
                <th className="text-right px-4 py-3">Vendas 14d</th>
                <th className="text-right px-4 py-3">Por dia</th>
                <th className="text-right px-4 py-3">Estoque</th>
                <th className="text-right px-4 py-3">Dias restantes</th>
                <th className="text-center px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const tone: "destructive" | "warning" | "success" | "muted" =
                  r.daysLeft == null ? "muted"
                  : r.daysLeft <= 2 ? "destructive"
                  : r.daysLeft <= 7 ? "warning"
                  : "success";
                const label = r.daysLeft == null ? "Sem vendas"
                  : r.daysLeft <= 2 ? "Crítico"
                  : r.daysLeft <= 7 ? "Reabasteça"
                  : "Saudável";
                return (
                  <tr key={r.id} className="border-t border-border">
                    <td className="px-4 py-3 font-medium">{r.name}</td>
                    <td className="px-4 py-3 text-right font-mono">{r.sold14d}</td>
                    <td className="px-4 py-3 text-right font-mono">{r.perDay.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right font-mono">{r.stock}</td>
                    <td className="px-4 py-3 text-right font-mono">{r.daysLeft ?? "—"}</td>
                    <td className="px-4 py-3 text-center"><Badge tone={tone}>{label}</Badge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </AdminCard>
    </div>
  );
}

type AlertsCfg = { discord_webhook_url: string; low_stock_threshold: number; enabled: boolean };
type MpCfg = { access_token: string; webhook_secret: string };

function AlertsSettings() {
  const { data: alerts } = useQuery({
    queryKey: ["settings-alerts"],
    queryFn: async () => {
      const { data } = await supabase.from("settings").select("value").eq("key", "alerts").maybeSingle();
      return (data?.value ?? { discord_webhook_url: "", low_stock_threshold: 5, enabled: true }) as AlertsCfg;
    },
  });
  const { data: mp } = useQuery({
    queryKey: ["settings-mp"],
    queryFn: async () => {
      const { data } = await supabase.from("settings").select("value").eq("key", "mercadopago").maybeSingle();
      return (data?.value ?? { access_token: "", webhook_secret: "" }) as MpCfg;
    },
  });

  const [a, setA] = useState<AlertsCfg>({ discord_webhook_url: "", low_stock_threshold: 5, enabled: true });
  const [m, setM] = useState<MpCfg>({ access_token: "", webhook_secret: "" });
  useEffect(() => { if (alerts) setA(alerts); }, [alerts]);
  useEffect(() => { if (mp) setM(mp); }, [mp]);

  const save = useMutation({
    mutationFn: async () => {
      const { error: e1 } = await supabase.from("settings").upsert({ key: "alerts", value: a });
      if (e1) throw e1;
      const { error: e2 } = await supabase.from("settings").upsert({ key: "mercadopago", value: m });
      if (e2) throw e2;
    },
    onSuccess: () => toast.success("Configurações salvas"),
    onError: (e: Error) => toast.error(e.message),
  });

  const webhookUrl = typeof window !== "undefined"
    ? `${window.location.origin}/api/public/webhooks/mercadopago` : "";

  return (
    <AdminCard className="p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Bell className="size-4 text-primary" />
        <h2 className="font-display font-bold">Alertas de estoque (Discord)</h2>
      </div>
      <div className="grid md:grid-cols-3 gap-4">
        <div className="md:col-span-2">
          <Field label="Webhook URL do Discord" hint="Configurações do canal → Integrações → Webhooks">
            <input className={inputClass} value={a.discord_webhook_url}
              onChange={(e) => setA({ ...a, discord_webhook_url: e.target.value })}
              placeholder="https://discord.com/api/webhooks/…" />
          </Field>
        </div>
        <Field label="Threshold (keys)">
          <input type="number" min={1} className={inputClass} value={a.low_stock_threshold}
            onChange={(e) => setA({ ...a, low_stock_threshold: Number(e.target.value) })} />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={a.enabled} onChange={(e) => setA({ ...a, enabled: e.target.checked })} />
        Alertas habilitados
      </label>

      <div className="flex items-center gap-2 pt-4 border-t border-border">
        <Webhook className="size-4 text-primary" />
        <h2 className="font-display font-bold">Mercado Pago (entrega automática)</h2>
      </div>
      <Field label="URL do webhook (cole no MP → Notificações)">
        <input readOnly className={`${inputClass} font-mono text-xs`} value={webhookUrl} onClick={(e) => (e.target as HTMLInputElement).select()} />
      </Field>
      <div className="grid md:grid-cols-2 gap-4">
        <Field label="Access Token do MP" hint="Encontre em Suas integrações → Credenciais de produção">
          <input className={inputClass} type="password" value={m.access_token}
            onChange={(e) => setM({ ...m, access_token: e.target.value })}
            placeholder="APP_USR-…" />
        </Field>
        <Field label="Webhook secret (opcional)" hint="Se preencher, o MP deve enviar header x-webhook-secret">
          <input className={inputClass} value={m.webhook_secret}
            onChange={(e) => setM({ ...m, webhook_secret: e.target.value })} />
        </Field>
      </div>

      <div className="flex justify-end">
        <Button onClick={() => save.mutate()} disabled={save.isPending}>
          <Save className="size-4" /> {save.isPending ? "Salvando…" : "Salvar configurações"}
        </Button>
      </div>
    </AdminCard>
  );
}
