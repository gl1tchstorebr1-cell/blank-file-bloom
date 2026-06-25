import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Ctx = { supabase: import("@supabase/supabase-js").SupabaseClient<import("@/integrations/supabase/types").Database>; userId: string };
async function assertAdmin(ctx: Ctx) {
  const { data } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
  if (data !== true) throw new Error("Forbidden");
}

/** Gera dados de relatório semanal (receita, top produtos, tickets, estoque crítico). */
export const buildWeeklyReport = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const now = Date.now();
    const weekAgo = new Date(now - 7 * 86400_000).toISOString();
    const twoWeeks = new Date(now - 14 * 86400_000).toISOString();

    const [{ data: thisWeek }, { data: lastWeek }, { data: tickets }] = await Promise.all([
      context.supabase.from("orders").select("amount_paid, product_name, status").gte("created_at", weekAgo),
      context.supabase.from("orders").select("amount_paid, status").gte("created_at", twoWeeks).lt("created_at", weekAgo),
      context.supabase.from("support_tickets").select("id, status").gte("created_at", weekAgo),
    ]);

    const revenue = (thisWeek ?? []).filter((o) => o.status === "completed").reduce((s, o) => s + Number(o.amount_paid), 0);
    const prevRevenue = (lastWeek ?? []).filter((o) => o.status === "completed").reduce((s, o) => s + Number(o.amount_paid), 0);
    const salesByProduct = new Map<string, number>();
    (thisWeek ?? []).filter((o) => o.status === "completed").forEach((o) => {
      salesByProduct.set(o.product_name, (salesByProduct.get(o.product_name) ?? 0) + 1);
    });
    const topProducts = [...salesByProduct.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

    return {
      revenue,
      prevRevenue,
      delta: prevRevenue > 0 ? ((revenue - prevRevenue) / prevRevenue) * 100 : null,
      orders: (thisWeek ?? []).filter((o) => o.status === "completed").length,
      topProducts,
      tickets: tickets?.length ?? 0,
      openTickets: (tickets ?? []).filter((t) => t.status === "open").length,
    };
  });

/** Envia relatório semanal via Discord. */
export const sendWeeklyReportNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data: row } = await context.supabase.from("settings").select("value").eq("key", "alerts").maybeSingle();
    const cfg = (row?.value ?? {}) as { discord_webhook_url?: string; enabled?: boolean };
    if (!cfg.enabled || !cfg.discord_webhook_url) return { skipped: true as const };

    const r = await buildWeeklyReport();
    const deltaTxt = r.delta == null ? "—" : `${r.delta >= 0 ? "▲" : "▼"} ${Math.abs(r.delta).toFixed(1)}%`;
    const fields = [
      { name: "💰 Receita", value: `R$ ${r.revenue.toFixed(2)} (${deltaTxt})`, inline: true },
      { name: "🛍️ Pedidos", value: String(r.orders), inline: true },
      { name: "🎫 Tickets", value: `${r.tickets} (${r.openTickets} abertos)`, inline: true },
      ...(r.topProducts.length
        ? [{ name: "🏆 Top produtos", value: r.topProducts.map(([n, c], i) => `${i + 1}. ${n} — ${c}`).join("\n") }]
        : []),
    ];
    const res = await fetch(cfg.discord_webhook_url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: "📊 **Relatório semanal Gl1tch**",
        embeds: [{ color: 0x6366f1, fields, timestamp: new Date().toISOString() }],
      }),
    });
    if (!res.ok) throw new Error(`Discord ${res.status}`);
    return { sent: true as const, ...r };
  });

/** Registra a troca de uma key defeituosa por uma nova. */
export const registerKeyReplacement = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { originalKeyId: string; newKeyId: string; orderId?: string; productId?: string; reason: string }) => d)
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("key_replacements").insert({
      original_key_id: data.originalKeyId,
      new_key_id: data.newKeyId,
      order_id: data.orderId ?? null,
      product_id: data.productId ?? null,
      reason: data.reason,
      replaced_by: context.userId,
    });
    if (error) throw error;
    await context.supabase.from("product_keys").update({ status: "invalid" }).eq("id", data.originalKeyId);
    return { ok: true as const };
  });

/** Define tag rápida no perfil do cliente. */
export const setCustomerTag = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { userId: string; tag: "vip" | "problematico" | "reincidente" | "confiavel" | null }) => d)
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("profiles").update({ customer_tag: data.tag }).eq("id", data.userId);
    if (error) throw error;
    return { ok: true as const };
  });

/** Exporta pedidos como CSV em um período. */
export const exportOrdersRange = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { from: string; to: string }) => d)
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: orders, error } = await context.supabase
      .from("orders")
      .select("order_code, product_name, amount_paid, discount_amount, status, payment_method, created_at, customer_email")
      .gte("created_at", data.from)
      .lte("created_at", data.to)
      .order("created_at", { ascending: true });
    if (error) throw error;

    const completed = (orders ?? []).filter((o) => o.status === "completed");
    const byProduct = new Map<string, { qty: number; gross: number }>();
    let gross = 0, discounts = 0;
    for (const o of completed) {
      gross += Number(o.amount_paid);
      discounts += Number(o.discount_amount ?? 0);
      const entry = byProduct.get(o.product_name) ?? { qty: 0, gross: 0 };
      entry.qty += 1;
      entry.gross += Number(o.amount_paid);
      byProduct.set(o.product_name, entry);
    }

    return {
      orders: orders ?? [],
      summary: {
        gross,
        discounts,
        ordersCount: completed.length,
        byProduct: [...byProduct.entries()].map(([name, v]) => ({ name, ...v })),
      },
    };
  });
