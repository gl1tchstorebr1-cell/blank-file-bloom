import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { Package, KeyRound, LifeBuoy, MessageSquare, Tag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import TextType from "@/components/text-type";

export const Route = createFileRoute("/_authenticated/timeline")({
  component: TimelinePage,
});

type Event = {
  id: string;
  type: "order" | "key" | "ticket" | "ticket_msg" | "coupon";
  date: string;
  title: string;
  description?: string;
  icon: typeof Package;
  tone: string;
};

function TimelinePage() {
  const { user } = Route.useRouteContext();

  const { data: events = [], isLoading } = useQuery({
    queryKey: ["timeline", user.id],
    queryFn: async () => {
      const [orders, keys, tickets, coupons] = await Promise.all([
        supabase.from("orders").select("id, order_code, product_name, status, created_at, amount_paid"),
        supabase.from("keys").select("id, product_name, created_at, key_type"),
        supabase.from("support_tickets").select("id, ticket_code, issue_type, status, created_at"),
        supabase.from("user_coupons").select("id, code, discount_percent, created_at, used_at, reason"),
      ]);

      const e: Event[] = [];
      (orders.data ?? []).forEach((o) => e.push({
        id: `o-${o.id}`, type: "order", date: o.created_at,
        title: `Pedido #${o.order_code} — ${o.product_name}`,
        description: `R$ ${Number(o.amount_paid).toFixed(2)} • ${o.status}`,
        icon: Package, tone: "primary",
      }));
      (keys.data ?? []).forEach((k) => e.push({
        id: `k-${k.id}`, type: "key", date: k.created_at,
        title: `Key recebida — ${k.product_name}`,
        description: k.key_type === "credentials" ? "Credenciais entregues" : "Código entregue",
        icon: KeyRound, tone: "success",
      }));
      (tickets.data ?? []).forEach((t) => e.push({
        id: `t-${t.id}`, type: "ticket", date: t.created_at,
        title: `Ticket #${t.ticket_code} — ${t.issue_type}`,
        description: `Status: ${t.status}`,
        icon: LifeBuoy, tone: "warning",
      }));
      (coupons.data ?? []).forEach((c) => e.push({
        id: `c-${c.id}`, type: "coupon", date: c.created_at,
        title: `Cupom exclusivo: ${c.code} (${c.discount_percent}% off)`,
        description: c.used_at ? "Já utilizado" : c.reason ?? "Disponível",
        icon: Tag, tone: "info",
      }));

      return e.sort((a, b) => b.date.localeCompare(a.date));
    },
  });

  const grouped = useMemo(() => {
    const g = new Map<string, Event[]>();
    events.forEach((ev) => {
      const day = new Date(ev.date).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
      if (!g.has(day)) g.set(day, []);
      g.get(day)!.push(ev);
    });
    return [...g.entries()];
  }, [events]);

  return (
    <div className="space-y-6">
      <div>
        <TextType as="h1" className="text-2xl md:text-3xl font-display font-bold" text={["Linha do Tempo", "Sua jornada", "Tudo em um lugar"]} typingSpeed={60} pauseDuration={2500} />
        <p className="text-sm text-muted-foreground mt-1">Pedidos, keys, tickets e cupons em ordem cronológica</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-20 rounded-xl bg-surface-2 animate-pulse" />)}</div>
      ) : !events.length ? (
        <div className="glass-card rounded-xl p-10 text-center text-sm text-muted-foreground">Nenhuma atividade ainda.</div>
      ) : (
        <div className="space-y-6">
          {grouped.map(([day, list]) => (
            <div key={day}>
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2 font-semibold">{day}</p>
              <div className="space-y-2">
                {list.map((ev) => {
                  const Icon = ev.icon;
                  const toneCls: Record<string, string> = {
                    primary: "bg-primary/15 text-primary border-primary/30",
                    success: "bg-success/15 text-success border-success/30",
                    warning: "bg-warning/15 text-warning border-warning/30",
                    info: "bg-blue-500/15 text-blue-400 border-blue-500/30",
                  };
                  return (
                    <div key={ev.id} className="glass-card rounded-xl p-4 flex gap-3 items-start">
                      <div className={`size-9 rounded-lg border flex items-center justify-center shrink-0 ${toneCls[ev.tone]}`}>
                        <Icon className="size-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{ev.title}</p>
                        {ev.description && <p className="text-xs text-muted-foreground mt-0.5">{ev.description}</p>}
                      </div>
                      <span className="text-[11px] text-muted-foreground">
                        {new Date(ev.date).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
