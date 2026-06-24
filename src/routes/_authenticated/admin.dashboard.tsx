import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DollarSign, ShoppingBag, Users, Ticket, AlertTriangle, TrendingUp, ChevronRight } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { KpiCard, AdminCard, StatusBadge } from "@/lib/admin-ui";
import { fmtBRL } from "@/lib/admin-utils";

export const Route = createFileRoute("/_authenticated/admin/dashboard")({
  component: DashboardPage,
});

type Period = "7d" | "30d" | "90d" | "12m";
const DAYS: Record<Period, number> = { "7d": 7, "30d": 30, "90d": 90, "12m": 365 };

function DashboardPage() {
  const [period, setPeriod] = useState<Period>("30d");

  const { data } = useQuery({
    queryKey: ["admin-dashboard", period],
    queryFn: async () => {
      const sinceDays = DAYS[period];
      const since = new Date(Date.now() - sinceDays * 86400_000).toISOString();
      const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
      const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);

      const [revMonth, ordersToday, newCustomers, openTickets, ordersRange, recentOrders, lowStock] = await Promise.all([
        supabase.from("orders").select("amount_paid").eq("status", "completed").gte("created_at", monthStart.toISOString()),
        supabase.from("orders").select("id", { count: "exact", head: true }).gte("created_at", todayStart.toISOString()),
        supabase.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", todayStart.toISOString()),
        supabase.from("support_tickets").select("id, priority").eq("status", "open"),
        supabase.from("orders").select("amount_paid, created_at, status").gte("created_at", since).order("created_at"),
        supabase.from("orders").select("id, order_code, product_name, amount_paid, status, created_at, user_id").order("created_at", { ascending: false }).limit(8),
        supabase.from("products").select("id, name, image_url"),
      ]);

      const revenueMonth = (revMonth.data ?? []).reduce((s, o) => s + Number(o.amount_paid), 0);
      const urgent = (openTickets.data ?? []).filter((t) => t.priority === "urgent").length;

      // Build per-day series
      const buckets = new Map<string, { revenue: number; orders: number }>();
      for (let i = 0; i < sinceDays; i++) {
        const d = new Date(Date.now() - (sinceDays - 1 - i) * 86400_000);
        buckets.set(d.toISOString().slice(0, 10), { revenue: 0, orders: 0 });
      }
      (ordersRange.data ?? []).forEach((o) => {
        const k = (o.created_at as string).slice(0, 10);
        const b = buckets.get(k);
        if (b) { b.orders++; if (o.status === "completed") b.revenue += Number(o.amount_paid); }
      });
      const chart = [...buckets.entries()].map(([date, v]) => ({
        date: new Date(date).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }),
        revenue: v.revenue,
        orders: v.orders,
      }));

      // Top products by total_sales (already aggregated)
      const { data: top } = await supabase
        .from("products").select("id, name, image_url, total_sales, sale_price").order("total_sales", { ascending: false }).limit(5);

      return {
        revenueMonth,
        ordersToday: ordersToday.count ?? 0,
        newCustomers: newCustomers.count ?? 0,
        openTickets: (openTickets.data ?? []).length,
        urgent,
        chart,
        recentOrders: recentOrders.data ?? [],
        topProducts: top ?? [],
        lowStock: lowStock.data ?? [],
      };
    },
  });

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-2xl md:text-3xl font-extrabold">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Visão geral da loja</p>
      </header>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard tone="success" icon={<DollarSign className="size-5" />} label="Receita do mês" value={fmtBRL(data?.revenueMonth ?? 0)} sub={<span className="inline-flex items-center gap-1 text-success"><TrendingUp className="size-3" /> mês atual</span>} />
        <KpiCard tone="primary" icon={<ShoppingBag className="size-5" />} label="Pedidos hoje" value={data?.ordersToday ?? 0} sub="últimas 24h" />
        <KpiCard tone="info" icon={<Users className="size-5" />} label="Novos clientes" value={data?.newCustomers ?? 0} sub="hoje" />
        <KpiCard tone="destructive" icon={<Ticket className="size-5" />} label="Tickets abertos" value={data?.openTickets ?? 0} sub={data?.urgent ? <span className="text-destructive font-medium">{data.urgent} urgentes</span> : "todos sob controle"} />
      </div>

      {/* Revenue chart */}
      <AdminCard className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display font-bold">Receita ao longo do tempo</h2>
            <p className="text-xs text-muted-foreground">Pedidos concluídos · {period}</p>
          </div>
          <div className="flex gap-1 bg-surface-2 rounded-lg p-1">
            {(["7d", "30d", "90d", "12m"] as Period[]).map((p) => (
              <button key={p} onClick={() => setPeriod(p)} className={`px-3 py-1 text-xs rounded-md ${period === p ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>{p}</button>
            ))}
          </div>
        </div>
        <div style={{ width: "100%", height: 280 }}>
          <ResponsiveContainer>
            <AreaChart data={data?.chart ?? []}>
              <defs>
                <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(263 70% 60%)" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="hsl(263 70% 60%)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="hsl(0 0% 16%)" vertical={false} />
              <XAxis dataKey="date" stroke="hsl(240 4% 60%)" fontSize={11} />
              <YAxis stroke="hsl(240 4% 60%)" fontSize={11} />
              <Tooltip contentStyle={{ background: "#1a1a1a", border: "1px solid #2a2a2a", borderRadius: 8 }} />
              <Area type="monotone" dataKey="revenue" stroke="hsl(263 70% 60%)" fill="url(#g1)" strokeWidth={2} name="Receita (R$)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </AdminCard>

      {/* Bottom grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        <AdminCard className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold">Pedidos recentes</h2>
            <Link to="/admin/pedidos" className="text-xs text-primary hover:underline inline-flex items-center gap-1">Ver todos <ChevronRight className="size-3" /></Link>
          </div>
          <div className="space-y-2">
            {(data?.recentOrders ?? []).map((o) => (
              <Link key={o.id} to="/admin/pedidos" className="flex items-center gap-3 p-2 rounded hover:bg-surface-2">
                <span className="font-mono text-xs text-primary w-20 truncate">{o.order_code}</span>
                <span className="text-sm flex-1 truncate">{o.product_name}</span>
                <span className="font-mono text-sm text-success">{fmtBRL(o.amount_paid)}</span>
                <StatusBadge status={o.status} />
              </Link>
            ))}
            {!data?.recentOrders.length && <p className="text-sm text-muted-foreground text-center py-6">Sem pedidos ainda.</p>}
          </div>
        </AdminCard>

        <AdminCard className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold">Produtos mais vendidos</h2>
            <Link to="/admin/produtos" className="text-xs text-primary hover:underline inline-flex items-center gap-1">Ver todos <ChevronRight className="size-3" /></Link>
          </div>
          <div className="space-y-3">
            {(data?.topProducts ?? []).map((p, i) => {
              const max = data?.topProducts[0]?.total_sales || 1;
              const pct = Math.max(5, (p.total_sales / max) * 100);
              return (
                <div key={p.id} className="space-y-1">
                  <div className="flex items-center gap-3">
                    <span className="size-6 rounded bg-primary/15 text-primary text-xs font-bold flex items-center justify-center">{i + 1}</span>
                    <span className="text-sm flex-1 truncate">{p.name}</span>
                    <span className="font-mono text-xs text-muted-foreground">{p.total_sales} vendas</span>
                  </div>
                  <div className="h-1.5 bg-surface-2 rounded-full overflow-hidden ml-9">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
            {!data?.topProducts.length && <p className="text-sm text-muted-foreground text-center py-6">Sem produtos cadastrados.</p>}
          </div>
        </AdminCard>
      </div>

      {/* Alerts */}
      {data && data.urgent > 0 && (
        <AdminCard className="p-4 border-destructive/40 bg-destructive/5 flex items-center gap-3">
          <AlertTriangle className="size-5 text-destructive" />
          <p className="text-sm flex-1"><strong>{data.urgent} tickets urgentes</strong> aguardando resposta.</p>
          <Link to="/admin/suporte" className="text-sm text-destructive font-medium hover:underline">Atender →</Link>
        </AdminCard>
      )}
    </div>
  );
}
