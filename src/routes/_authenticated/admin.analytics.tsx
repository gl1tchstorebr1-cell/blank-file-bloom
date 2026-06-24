import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Download } from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, BarChart, Bar, Legend,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader, AdminCard, KpiCard } from "@/lib/admin-ui";
import { fmtBRL, exportToCSV } from "@/lib/admin-utils";

export const Route = createFileRoute("/_authenticated/admin/analytics")({
  component: AnalyticsPage,
});

type Period = "7d" | "30d" | "90d" | "12m";
const DAYS: Record<Period, number> = { "7d": 7, "30d": 30, "90d": 90, "12m": 365 };
const COLORS = ["#10b981", "#f59e0b", "#ef4444", "#3b82f6", "#8b5cf6"];

function AnalyticsPage() {
  const [period, setPeriod] = useState<Period>("30d");

  const { data } = useQuery({
    queryKey: ["admin-analytics", period],
    queryFn: async () => {
      const days = DAYS[period];
      const since = new Date(Date.now() - days * 86400_000).toISOString();
      const [orders, customers, products] = await Promise.all([
        supabase.from("orders").select("amount_paid, created_at, status, product_id, product_name").gte("created_at", since),
        supabase.from("profiles").select("id, created_at").gte("created_at", since),
        supabase.from("products").select("id, name, total_sales, sale_price"),
      ]);

      const completed = (orders.data ?? []).filter((o) => o.status === "completed");
      const totalRevenue = completed.reduce((s, o) => s + Number(o.amount_paid), 0);
      const avgTicket = completed.length ? totalRevenue / completed.length : 0;
      const conversionRate = (orders.data?.length ?? 0) > 0 ? (completed.length / (orders.data?.length ?? 1)) * 100 : 0;

      const dayBuckets = new Map<string, { revenue: number; customers: number }>();
      for (let i = 0; i < days; i++) {
        const d = new Date(Date.now() - (days - 1 - i) * 86400_000).toISOString().slice(0, 10);
        dayBuckets.set(d, { revenue: 0, customers: 0 });
      }
      completed.forEach((o) => { const b = dayBuckets.get((o.created_at as string).slice(0, 10)); if (b) b.revenue += Number(o.amount_paid); });
      (customers.data ?? []).forEach((c) => { const b = dayBuckets.get((c.created_at as string).slice(0, 10)); if (b) b.customers += 1; });

      const series = [...dayBuckets.entries()].map(([d, v]) => ({
        date: new Date(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }),
        revenue: v.revenue, customers: v.customers,
      }));

      const statusCounts = new Map<string, number>();
      (orders.data ?? []).forEach((o) => statusCounts.set(o.status, (statusCounts.get(o.status) ?? 0) + 1));
      const statusData = [...statusCounts.entries()].map(([name, value]) => ({ name, value }));

      const productSales = new Map<string, { name: string; sales: number; revenue: number }>();
      completed.forEach((o) => {
        const key = o.product_id ?? o.product_name;
        const cur = productSales.get(key) ?? { name: o.product_name, sales: 0, revenue: 0 };
        cur.sales++; cur.revenue += Number(o.amount_paid);
        productSales.set(key, cur);
      });
      const topProducts = [...productSales.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 10);

      return {
        totalRevenue, ordersCount: completed.length, avgTicket, conversionRate,
        series, statusData, topProducts, allProducts: products.data ?? [],
      };
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Analytics" subtitle="Relatórios e métricas da loja"
        actions={
          <div className="flex items-center gap-2">
            <div className="flex gap-1 bg-surface-2 rounded-lg p-1">
              {(["7d", "30d", "90d", "12m"] as Period[]).map((p) => (
                <button key={p} onClick={() => setPeriod(p)} className={`px-3 py-1 text-xs rounded ${period === p ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{p}</button>
              ))}
            </div>
          </div>
        } />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard tone="success" icon="💰" label="Receita total" value={fmtBRL(data?.totalRevenue ?? 0)} />
        <KpiCard tone="primary" icon="📦" label="Pedidos" value={data?.ordersCount ?? 0} />
        <KpiCard tone="info" icon="💎" label="Ticket médio" value={fmtBRL(data?.avgTicket ?? 0)} />
        <KpiCard tone="warning" icon="📈" label="Taxa de conversão" value={`${(data?.conversionRate ?? 0).toFixed(1)}%`} />
      </div>

      <AdminCard className="p-5">
        <h2 className="font-display font-bold mb-4">Receita ao longo do tempo</h2>
        <div style={{ width: "100%", height: 280 }}>
          <ResponsiveContainer>
            <AreaChart data={data?.series ?? []}>
              <defs><linearGradient id="ar1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.4} /><stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid stroke="#222" vertical={false} />
              <XAxis dataKey="date" stroke="#888" fontSize={11} />
              <YAxis stroke="#888" fontSize={11} />
              <Tooltip contentStyle={{ background: "#1a1a1a", border: "1px solid #2a2a2a", borderRadius: 8 }} />
              <Area type="monotone" dataKey="revenue" stroke="#8b5cf6" fill="url(#ar1)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </AdminCard>

      <div className="grid lg:grid-cols-2 gap-6">
        <AdminCard className="p-5">
          <h2 className="font-display font-bold mb-4">Pedidos por status</h2>
          <div style={{ width: "100%", height: 280 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={data?.statusData ?? []} dataKey="value" nameKey="name" innerRadius={60} outerRadius={100}>
                  {(data?.statusData ?? []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "#1a1a1a", border: "1px solid #2a2a2a" }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </AdminCard>

        <AdminCard className="p-5">
          <h2 className="font-display font-bold mb-4">Novos clientes por dia</h2>
          <div style={{ width: "100%", height: 280 }}>
            <ResponsiveContainer>
              <BarChart data={data?.series ?? []}>
                <CartesianGrid stroke="#222" vertical={false} />
                <XAxis dataKey="date" stroke="#888" fontSize={11} />
                <YAxis stroke="#888" fontSize={11} />
                <Tooltip contentStyle={{ background: "#1a1a1a", border: "1px solid #2a2a2a" }} />
                <Bar dataKey="customers" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </AdminCard>
      </div>

      <AdminCard className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold">Top 10 produtos</h2>
          <Button variant="outline" size="sm" onClick={() => exportToCSV(data?.topProducts ?? [], "top-produtos")}><Download className="size-4" /> CSV</Button>
        </div>
        <div style={{ width: "100%", height: Math.max(220, (data?.topProducts.length ?? 0) * 36) }}>
          <ResponsiveContainer>
            <BarChart data={data?.topProducts ?? []} layout="vertical" margin={{ left: 80 }}>
              <CartesianGrid stroke="#222" horizontal={false} />
              <XAxis type="number" stroke="#888" fontSize={11} />
              <YAxis type="category" dataKey="name" stroke="#888" fontSize={11} width={120} />
              <Tooltip contentStyle={{ background: "#1a1a1a", border: "1px solid #2a2a2a" }} formatter={(v: number, k: string) => k === "revenue" ? fmtBRL(v) : v} />
              <Bar dataKey="revenue" fill="#8b5cf6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </AdminCard>
    </div>
  );
}
