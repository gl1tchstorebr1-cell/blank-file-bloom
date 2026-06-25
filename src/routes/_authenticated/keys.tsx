import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Copy, Eye, EyeOff, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { StatusBadge, EmptyState } from "./dashboard";
import { TutorialButton } from "@/components/key-extras";
import TextType from "@/components/text-type";

export const Route = createFileRoute("/_authenticated/keys")({
  component: KeysPage,
});

function KeysPage() {
  const { user } = Route.useRouteContext();
  const [filter, setFilter] = useState("all");

  const { data: keys = [], isLoading } = useQuery({
    queryKey: ["keys", user.id],
    queryFn: async () => (await supabase.from("keys").select("*").order("created_at", { ascending: false })).data ?? [],
  });

  const products = useMemo(() => Array.from(new Set(keys.map((k) => k.product_name))), [keys]);
  const filtered = filter === "all" ? keys : keys.filter((k) => k.product_name === filter);

  return (
    <div className="space-y-6">
      <div>
        <TextType as="h1" className="text-2xl md:text-3xl font-display font-bold" text={["Minhas Keys", "Suas licenças", "Cofre digital"]} typingSpeed={60} pauseDuration={2500} />
        <p className="text-sm text-muted-foreground mt-1">Suas credenciais e acessos digitais</p>
      </div>

      {products.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          <Chip active={filter === "all"} onClick={() => setFilter("all")}>Todos</Chip>
          {products.map((p) => (
            <Chip key={p} active={filter === p} onClick={() => setFilter(p)}>{p}</Chip>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {[1, 2].map((i) => <div key={i} className="h-56 rounded-xl bg-surface-2 animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-xl"><EmptyState text="Nenhuma key encontrada." /></div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map((k) => <KeyCard key={k.id} k={k} />)}
        </div>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors border ${
        active ? "bg-primary text-primary-foreground border-primary" : "bg-surface-2 text-muted-foreground border-border hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function KeyCard({ k }: { k: any }) {
  const [showPwd, setShowPwd] = useState(false);

  async function copy(text: string, label: string) {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} copiado!`);
  }

  return (
    <div className="glass-card rounded-xl p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="size-11 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center">
            <KeyRound className="size-5 text-primary" />
          </div>
          <div>
            <p className="font-semibold">{k.product_name}</p>
            <div className="mt-1"><StatusBadge status={k.is_active ? "completed" : "cancelled"} /></div>
          </div>
        </div>
      </div>

      {k.key_type === "credentials" ? (
        <div className="space-y-2">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Credenciais</p>
          <CredRow label="Login" value={k.login || ""} onCopy={() => copy(k.login || "", "Login")} />
          <CredRow
            label="Senha"
            value={showPwd ? k.password || "" : "••••••••••••"}
            onCopy={() => copy(k.password || "", "Senha")}
            extra={
              <button onClick={() => setShowPwd((v) => !v)} className="text-muted-foreground hover:text-foreground">
                {showPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            }
          />
          <Button
            size="sm"
            className="w-full btn-glow mt-2"
            onClick={() => copy(`Login: ${k.login}\nSenha: ${k.password}`, "Credenciais")}
          >
            <Copy className="size-3 mr-2" /> Copiar tudo
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Seu código</p>
          <div className="flex items-center gap-2 bg-background rounded-lg p-2 border border-border">
            <code className="flex-1 font-mono text-sm truncate">{k.serial_key}</code>
            <Button size="icon" variant="ghost" className="size-7" onClick={() => copy(k.serial_key || "", "Código")}>
              <Copy className="size-3" />
            </Button>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border">
        <span>Comprado em {new Date(k.created_at).toLocaleDateString("pt-BR")}</span>
        <span>{k.valid_until ? `Válido até ${new Date(k.valid_until).toLocaleDateString("pt-BR")}` : "Vitalício"}</span>
      </div>
      <TutorialButton productName={k.product_name} />
    </div>
  );
}

function CredRow({ label, value, onCopy, extra }: { label: string; value: string; onCopy: () => void; extra?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 bg-background rounded-lg p-2 border border-border">
      <span className="text-xs text-muted-foreground w-14">{label}:</span>
      <code className="flex-1 font-mono text-sm truncate">{value}</code>
      {extra}
      <Button size="icon" variant="ghost" className="size-7" onClick={onCopy}><Copy className="size-3" /></Button>
    </div>
  );
}
