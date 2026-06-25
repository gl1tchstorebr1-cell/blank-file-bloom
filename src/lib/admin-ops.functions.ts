import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Envia mensagem ao webhook do Discord configurado nas settings. */
export const sendDiscordAlert = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { content: string; embeds?: unknown[] }) => d)
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId, _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");

    const { data: row } = await context.supabase.from("settings").select("value").eq("key", "alerts").maybeSingle();
    const cfg = (row?.value ?? {}) as { discord_webhook_url?: string; enabled?: boolean };
    if (!cfg.enabled || !cfg.discord_webhook_url) return { skipped: true as const };

    const res = await fetch(cfg.discord_webhook_url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: data.content, embeds: data.embeds }),
    });
    if (!res.ok) throw new Error(`Discord webhook ${res.status}`);
    return { sent: true as const };
  });

/** Varre estoque, envia alerta no Discord para produtos abaixo do threshold. */
export const checkLowStockAlerts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId, _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");

    const { data: row } = await context.supabase.from("settings").select("value").eq("key", "alerts").maybeSingle();
    const cfg = (row?.value ?? {}) as { discord_webhook_url?: string; low_stock_threshold?: number; enabled?: boolean };
    const threshold = cfg.low_stock_threshold ?? 5;

    const { data: products } = await context.supabase
      .from("products").select("id, name, is_unlimited, is_active").eq("is_active", true);
    if (!products) return { critical: [], notified: false };

    const critical: { name: string; stock: number }[] = [];
    for (const p of products) {
      if (p.is_unlimited) continue;
      const { count } = await context.supabase
        .from("product_keys").select("*", { count: "exact", head: true })
        .eq("product_id", p.id).eq("status", "available");
      const stock = count ?? 0;
      if (stock <= threshold) critical.push({ name: p.name, stock });
    }

    if (critical.length && cfg.enabled && cfg.discord_webhook_url) {
      await fetch(cfg.discord_webhook_url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: `🚨 **Estoque crítico** (≤ ${threshold} keys)`,
          embeds: [{
            color: 0xef4444,
            fields: critical.slice(0, 25).map((c) => ({
              name: c.name, value: `${c.stock} key(s) restante(s)`, inline: true,
            })),
            timestamp: new Date().toISOString(),
          }],
        }),
      });
      return { critical, notified: true };
    }
    return { critical, notified: false };
  });

/** Velocidade de vendas por produto nos últimos 14 dias + dias restantes de estoque. */
export const getSalesVelocity = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId, _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");

    const since = new Date(Date.now() - 14 * 86400_000).toISOString();
    const { data: orders } = await context.supabase
      .from("orders").select("product_id, created_at")
      .eq("status", "completed").gte("created_at", since).not("product_id", "is", null);

    const counts = new Map<string, number>();
    (orders ?? []).forEach((o) => {
      if (o.product_id) counts.set(o.product_id, (counts.get(o.product_id) ?? 0) + 1);
    });

    const { data: products } = await context.supabase
      .from("products").select("id, name, is_unlimited, is_active").eq("is_active", true);

    const result = [];
    for (const p of products ?? []) {
      if (p.is_unlimited) continue;
      const sold = counts.get(p.id) ?? 0;
      const perDay = sold / 14;
      const { count } = await context.supabase
        .from("product_keys").select("*", { count: "exact", head: true })
        .eq("product_id", p.id).eq("status", "available");
      const stock = count ?? 0;
      const daysLeft = perDay > 0 ? Math.floor(stock / perDay) : null;
      result.push({ id: p.id, name: p.name, sold14d: sold, perDay: +perDay.toFixed(2), stock, daysLeft });
    }
    return result.sort((a, b) => {
      const da = a.daysLeft ?? 999999, db = b.daysLeft ?? 999999;
      return da - db;
    });
  });

/** Verifica se um email ou CPF está na blacklist. */
export const isBlacklisted = createServerFn({ method: "POST" })
  .inputValidator((d: { email?: string; cpf?: string }) => d)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let q = supabaseAdmin.from("customer_blacklist").select("id, reason, severity");
    if (data.email && data.cpf) {
      q = q.or(`email.eq.${data.email.toLowerCase()},cpf.eq.${data.cpf}`);
    } else if (data.email) {
      q = q.ilike("email", data.email);
    } else if (data.cpf) {
      q = q.eq("cpf", data.cpf);
    } else {
      return { blocked: false as const };
    }
    const { data: rows } = await q.limit(1);
    const hit = rows?.[0];
    if (!hit) return { blocked: false as const };
    return { blocked: hit.severity === "block", warn: hit.severity === "warn", reason: hit.reason };
  });
