import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

/** Cron endpoint: envia relatório semanal pelo Discord. Chamado via pg_cron com header apikey. */
export const Route = createFileRoute("/api/public/hooks/weekly-report")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = request.headers.get("apikey");
        if (!apiKey || apiKey !== process.env.SUPABASE_PUBLISHABLE_KEY) {
          return new Response("Unauthorized", { status: 401 });
        }
        const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
          auth: { persistSession: false, autoRefreshToken: false },
        });

        const now = Date.now();
        const weekAgo = new Date(now - 7 * 86400_000).toISOString();
        const twoWeeks = new Date(now - 14 * 86400_000).toISOString();
        const [{ data: thisWeek }, { data: lastWeek }, { data: tickets }, { data: settings }] = await Promise.all([
          supabase.from("orders").select("amount_paid, product_name, status").gte("created_at", weekAgo),
          supabase.from("orders").select("amount_paid, status").gte("created_at", twoWeeks).lt("created_at", weekAgo),
          supabase.from("support_tickets").select("id, status").gte("created_at", weekAgo),
          supabase.from("settings").select("value").eq("key", "alerts").maybeSingle(),
        ]);

        const cfg = (settings?.value ?? {}) as { discord_webhook_url?: string; enabled?: boolean };
        if (!cfg.enabled || !cfg.discord_webhook_url) {
          return Response.json({ skipped: true });
        }

        const revenue = (thisWeek ?? []).filter((o) => o.status === "completed").reduce((s, o) => s + Number(o.amount_paid), 0);
        const prevRevenue = (lastWeek ?? []).filter((o) => o.status === "completed").reduce((s, o) => s + Number(o.amount_paid), 0);
        const delta = prevRevenue > 0 ? ((revenue - prevRevenue) / prevRevenue) * 100 : null;
        const salesByProduct = new Map<string, number>();
        (thisWeek ?? []).filter((o) => o.status === "completed").forEach((o) => {
          salesByProduct.set(o.product_name, (salesByProduct.get(o.product_name) ?? 0) + 1);
        });
        const top = [...salesByProduct.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
        const deltaTxt = delta == null ? "—" : `${delta >= 0 ? "▲" : "▼"} ${Math.abs(delta).toFixed(1)}%`;

        await fetch(cfg.discord_webhook_url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: "📊 **Relatório semanal Gl1tch**",
            embeds: [{
              color: 0x6366f1,
              fields: [
                { name: "💰 Receita", value: `R$ ${revenue.toFixed(2)} (${deltaTxt})`, inline: true },
                { name: "🛍️ Pedidos", value: String((thisWeek ?? []).filter((o) => o.status === "completed").length), inline: true },
                { name: "🎫 Tickets", value: `${tickets?.length ?? 0} (${(tickets ?? []).filter((t) => t.status === "open").length} abertos)`, inline: true },
                ...(top.length ? [{ name: "🏆 Top produtos", value: top.map(([n, c], i) => `${i + 1}. ${n} — ${c}`).join("\n") }] : []),
              ],
              timestamp: new Date().toISOString(),
            }],
          }),
        });
        return Response.json({ sent: true, revenue, orders: (thisWeek ?? []).length });
      },
    },
  },
});
