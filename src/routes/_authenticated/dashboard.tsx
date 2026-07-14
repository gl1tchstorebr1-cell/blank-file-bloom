import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { Package, KeyRound, Wallet, LifeBuoy, Copy, ArrowRight, Tag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { timeGreeting, randomWelcome, firstName } from "@/lib/greeting";
import TextType from "@/components/text-type";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
});

function Dashboard() {
  const { user } = Route.useRouteContext();

  const { data: profile } = useQuery({
    queryKey: ["profile", user.id],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
      return data;
    },
  });

  const displayName = firstName(profile?.full_name || user.email?.split("@")[0] || "Cliente");
  const greeting = timeGreeting();
  const welcome = useMemo(() => randomWelcome(displayName), [displayName]);

  const { data, isLoading } = useQuery({
    queryKey: ["dashboard", user.id],
    queryFn: async () => {
      const [orders, keys, tickets] = await Promise.all([
        supabase.from("orders").select("*").order("created_at", { ascending: false }),
        supabase.from("keys").select("*").eq("is_active", true).order("created_at", { ascending: false }),
        supabase.from("support_tickets").select("id, status").in("status", ["open", "in_review"]),
      ]);
      const total = (orders.data ?? []).reduce((s, o) => s + Number(o.amount_paid || 0), 0);
      return {
        orders: orders.data ?? [],
        keys: keys.data ?? [],
        openTickets: tickets.data?.length ?? 0,
        total,
      };
    },
  });

  const stats = [
    { label: "Pedidos realizados", value: data?.orders.length ?? 0, icon: Package },
    { label: "Keys ativas", value: data?.keys.length ?? 0, icon: KeyRound },
    { label: "Investido na loja", value: `R$ ${(data?.total ?? 0).toFixed(2)}`, icon: Wallet },
    { label: "Chamados abertos", value: data?.openTickets ?? 0, icon: LifeBuoy },
  ];

  return (
    <div className="space-y-8">
      <div>
        <TextType
          as="h1"
          className="text-2xl md:text-3xl font-display font-bold text-primary"
          text={[`${greeting}, ${displayName} 👋`]}
          loop={false}
          typingSpeed={55}
        />
        <p className="text-sm text-muted-foreground mt-1">{welcome}</p>
      </div>


      <ActiveCouponBanner userId={user.id} />

      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="glass-card rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="size-10 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center">
                  <Icon className="size-5 text-primary" />
                </div>
              </div>
              <p className="text-2xl font-bold font-display">{isLoading ? "—" : s.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
            </div>
          );
        })}
      </div>

      <section className="glass-card rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-semibold">Pedidos Recentes</h2>
          <Link to="/pedidos" className="text-xs text-primary hover:underline flex items-center gap-1">
            Ver todos <ArrowRight className="size-3" />
          </Link>
        </div>
        {data?.orders.length ? (
          <>
            {/* Mobile: cards empilháveis (tabela em telas pequenas fica ilegível) */}
            <ul className="md:hidden space-y-2">
              {data.orders.slice(0, 5).map((o) => (
                <li key={o.id} className="rounded-lg border border-border bg-surface-2/50 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{o.product_name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {new Date(o.created_at).toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                    <span className="font-mono text-success text-sm shrink-0">R$ {Number(o.amount_paid).toFixed(2)}</span>
                  </div>
                  <div className="mt-2"><StatusBadge status={o.status} /></div>
                </li>
              ))}
            </ul>
            {/* Desktop: tabela tradicional */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-xs text-muted-foreground uppercase tracking-wider">
                  <tr><th className="text-left py-2">Produto</th><th className="text-left">Data</th><th className="text-left">Status</th><th className="text-right">Valor</th></tr>
                </thead>
                <tbody>
                  {data.orders.slice(0, 5).map((o) => (
                    <tr key={o.id} className="border-t border-border">
                      <td className="py-3 font-medium">{o.product_name}</td>
                      <td className="text-muted-foreground">{new Date(o.created_at).toLocaleDateString("pt-BR")}</td>
                      <td><StatusBadge status={o.status} /></td>
                      <td className="text-right font-mono text-success">R$ {Number(o.amount_paid).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <EmptyState text="Você ainda não fez nenhum pedido." />
        )}
      </section>

      <section className="glass-card rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-semibold">Acesso rápido às Keys</h2>
          <Link to="/keys" className="text-xs text-primary hover:underline flex items-center gap-1">
            Ver todas <ArrowRight className="size-3" />
          </Link>
        </div>
        {data?.keys.length ? (
          <div className="grid md:grid-cols-3 gap-3">
            {data.keys.slice(0, 3).map((k) => (
              <div key={k.id} className="rounded-lg border border-border bg-surface-2 p-4">
                <p className="font-medium text-sm mb-2">{k.product_name}</p>
                <code className="block text-xs font-mono bg-background rounded px-2 py-1.5 truncate">
                  {k.key_type === "serial_key" ? k.serial_key : k.login}
                </code>
                <Button
                  size="sm"
                  variant="ghost"
                  className="mt-2 h-8 text-xs w-full"
                  onClick={async () => {
                    await navigator.clipboard.writeText(k.key_type === "serial_key" ? k.serial_key || "" : k.login || "");
                    toast.success("Copiado!");
                  }}
                >
                  <Copy className="size-3 mr-1" /> Copiar
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState text="Nenhuma key ativa ainda." />
        )}
      </section>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    completed: { label: "Concluído", cls: "bg-success/15 text-success border-success/30" },
    pending: { label: "Pendente", cls: "bg-warning/15 text-warning border-warning/30" },
    cancelled: { label: "Cancelado", cls: "bg-destructive/15 text-destructive border-destructive/30" },
    open: { label: "Aberto", cls: "bg-warning/15 text-warning border-warning/30" },
    in_review: { label: "Em análise", cls: "bg-primary/15 text-primary border-primary/30" },
    resolved: { label: "Resolvido", cls: "bg-success/15 text-success border-success/30" },
    closed: { label: "Fechado", cls: "bg-muted text-muted-foreground border-border" },
  };
  const s = map[status] ?? { label: status, cls: "bg-muted text-muted-foreground" };
  return <Badge variant="outline" className={`${s.cls} text-[10px] uppercase tracking-wider`}>{s.label}</Badge>;
}

export function EmptyState({ text }: { text: string }) {
  return <div className="text-center py-10 text-sm text-muted-foreground">{text}</div>;
}

function ActiveCouponBanner({ userId }: { userId: string }) {
  const { data: coupon } = useQuery({
    queryKey: ["active-coupon", userId],
    queryFn: async () => {
      const { data } = await supabase
        .from("user_coupons")
        .select("code, discount_percent, reason, expires_at")
        .is("used_at", null)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
  });
  if (!coupon) return null;
  return (
    <div className="glass-card rounded-xl p-4 border border-primary/40 bg-primary/5 flex items-center gap-3">
      <div className="size-10 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center shrink-0">
        <Tag className="size-5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium">🎁 {coupon.reason ?? `Cupom exclusivo de ${coupon.discount_percent}% para você`}</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          Código: <code className="font-mono text-primary">{coupon.code}</code> • válido até {new Date(coupon.expires_at).toLocaleDateString("pt-BR")}
        </p>
      </div>
      <Button size="sm" variant="outline" onClick={async () => {
        await navigator.clipboard.writeText(coupon.code);
        toast.success("Cupom copiado!");
      }}>
        <Copy className="size-3 mr-1" /> Copiar
      </Button>
    </div>
  );
}
