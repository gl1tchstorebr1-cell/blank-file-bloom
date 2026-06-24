import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader, AdminCard, Field, inputClass } from "@/lib/admin-ui";

export const Route = createFileRoute("/_authenticated/admin/configuracoes")({
  component: SettingsPage,
});

type SettingsBlob = {
  store_name?: string; store_url?: string; support_email?: string; welcome_message?: string;
  warranty_days?: number;
  notify_new_ticket?: boolean; notify_new_order?: boolean; low_stock_threshold?: number; daily_summary?: boolean;
  mp_token?: string; discord_webhook?: string;
  accent_color?: string;
};

const TABS = [
  { id: "general", label: "Geral" },
  { id: "notifications", label: "Notificações" },
  { id: "integrations", label: "Integrações" },
  { id: "appearance", label: "Aparência" },
] as const;

function SettingsPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("general");
  const [values, setValues] = useState<SettingsBlob>({});

  const { data } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: async () => {
      const { data } = await supabase.from("settings").select("*");
      const blob: SettingsBlob = {};
      (data ?? []).forEach((s) => { Object.assign(blob, { [s.key]: (s.value as { v: unknown }).v }); });
      return blob;
    },
  });

  useEffect(() => { if (data) setValues(data); }, [data]);

  const save = useMutation({
    mutationFn: async (v: SettingsBlob) => {
      const rows = Object.entries(v).map(([key, val]) => ({ key, value: { v: val } as Record<string, unknown> }));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await supabase.from("settings").upsert(rows as any);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Configurações salvas"); qc.invalidateQueries({ queryKey: ["admin-settings"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const set = (patch: Partial<SettingsBlob>) => setValues({ ...values, ...patch });

  return (
    <div className="space-y-6">
      <PageHeader title="Configurações" subtitle="Ajustes do sistema"
        actions={<Button onClick={() => save.mutate(values)} disabled={save.isPending}><Save className="size-4" /> Salvar tudo</Button>} />

      <div className="flex gap-2 border-b border-border">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`px-4 py-2 text-sm border-b-2 -mb-px ${tab === t.id ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
            {t.label}
          </button>
        ))}
      </div>

      <AdminCard className="p-5 space-y-4 max-w-2xl">
        {tab === "general" && <>
          <Field label="Nome da loja"><input className={inputClass} value={values.store_name ?? ""} onChange={(e) => set({ store_name: e.target.value })} /></Field>
          <Field label="URL da loja"><input className={inputClass} value={values.store_url ?? ""} onChange={(e) => set({ store_url: e.target.value })} /></Field>
          <Field label="Email de suporte"><input type="email" className={inputClass} value={values.support_email ?? ""} onChange={(e) => set({ support_email: e.target.value })} /></Field>
          <Field label="Mensagem de boas-vindas"><textarea className={`${inputClass} min-h-[80px]`} value={values.welcome_message ?? ""} onChange={(e) => set({ welcome_message: e.target.value })} /></Field>
          <Field label="Garantia padrão (dias)"><input type="number" className={inputClass} value={values.warranty_days ?? 7} onChange={(e) => set({ warranty_days: Number(e.target.value) })} /></Field>
        </>}
        {tab === "notifications" && <>
          <Toggle label="Notificar ao abrir novo ticket" v={values.notify_new_ticket ?? true} onChange={(b) => set({ notify_new_ticket: b })} />
          <Toggle label="Notificar ao receber pedido" v={values.notify_new_order ?? true} onChange={(b) => set({ notify_new_order: b })} />
          <Toggle label="Resumo diário de vendas" v={values.daily_summary ?? false} onChange={(b) => set({ daily_summary: b })} />
          <Field label="Alertar quando estoque ≤"><input type="number" className={inputClass} value={values.low_stock_threshold ?? 5} onChange={(e) => set({ low_stock_threshold: Number(e.target.value) })} /></Field>
        </>}
        {tab === "integrations" && <>
          <Field label="Mercado Pago — Access Token"><input type="password" className={inputClass} value={values.mp_token ?? ""} onChange={(e) => set({ mp_token: e.target.value })} placeholder="APP_USR-…" /></Field>
          <Field label="Discord — Webhook URL" hint="Receberá alertas de novos pedidos e tickets"><input className={inputClass} value={values.discord_webhook ?? ""} onChange={(e) => set({ discord_webhook: e.target.value })} placeholder="https://discord.com/api/webhooks/…" /></Field>
        </>}
        {tab === "appearance" && <>
          <Field label="Cor de destaque (hex)">
            <div className="flex gap-2 items-center">
              <input type="color" className="size-10 rounded border border-border bg-input" value={values.accent_color ?? "#8b5cf6"} onChange={(e) => set({ accent_color: e.target.value })} />
              <input className={`${inputClass} font-mono`} value={values.accent_color ?? "#8b5cf6"} onChange={(e) => set({ accent_color: e.target.value })} />
            </div>
          </Field>
          <p className="text-xs text-muted-foreground">Aplicar a cor exige editar o tema CSS — esta tela apenas salva a preferência.</p>
        </>}
      </AdminCard>
    </div>
  );
}

function Toggle({ label, v, onChange }: { label: string; v: boolean; onChange: (b: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 py-2 border-b border-border last:border-0 cursor-pointer">
      <span className="text-sm">{label}</span>
      <button type="button" onClick={() => onChange(!v)} className={`w-10 h-6 rounded-full transition-colors ${v ? "bg-primary" : "bg-surface-2"} relative`}>
        <span className={`absolute top-0.5 size-5 rounded-full bg-white transition-transform ${v ? "translate-x-[18px]" : "translate-x-0.5"}`} />
      </button>
    </label>
  );
}
