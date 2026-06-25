import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Ctx = { supabase: import("@supabase/supabase-js").SupabaseClient<import("@/integrations/supabase/types").Database>; userId: string };
async function assertAdmin(ctx: Ctx) {
  const { data } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
  if (data !== true) throw new Error("Forbidden");
}

function randomCode() {
  return "RNW-" + Math.random().toString(36).slice(2, 8).toUpperCase();
}

/** Gera cupons de renovação para clientes inativos (>30 dias sem compra). Roda manualmente do admin. */
export const generateRenewalCoupons = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { discountPercent?: number; days?: number }) => d)
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const discount = data.discountPercent ?? 15;
    const days = data.days ?? 30;
    const cutoff = new Date(Date.now() - days * 86400_000).toISOString();

    // Clientes que compraram alguma vez mas não nos últimos N dias.
    const { data: orders } = await context.supabase
      .from("orders").select("user_id, created_at").eq("status", "completed");
    if (!orders?.length) return { created: 0 };

    const lastByUser = new Map<string, string>();
    orders.forEach((o) => {
      if (!o.user_id) return;
      const prev = lastByUser.get(o.user_id);
      if (!prev || o.created_at > prev) lastByUser.set(o.user_id, o.created_at);
    });
    const candidates = [...lastByUser.entries()].filter(([, last]) => last < cutoff).map(([u]) => u);
    if (!candidates.length) return { created: 0 };

    // Filtra quem já tem cupom de renovação ativo.
    const { data: existing } = await context.supabase
      .from("user_coupons").select("user_id, used_at, expires_at").in("user_id", candidates);
    const hasActive = new Set(
      (existing ?? []).filter((c) => !c.used_at && c.expires_at > new Date().toISOString()).map((c) => c.user_id),
    );
    const toCreate = candidates.filter((u) => !hasActive.has(u));

    const expires = new Date(Date.now() + 14 * 86400_000).toISOString();
    const rows = toCreate.map((user_id) => ({
      user_id,
      code: randomCode(),
      discount_percent: discount,
      reason: `Sentimos sua falta! ${discount}% de desconto na próxima compra.`,
      expires_at: expires,
    }));
    if (!rows.length) return { created: 0 };

    const { error } = await context.supabase.from("user_coupons").insert(rows);
    if (error) throw error;
    return { created: rows.length };
  });

/** Envia uma avaliação pós-compra. */
export const submitReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { orderId: string; productId: string; rating: number; comment?: string }) => d)
  .handler(async ({ data, context }) => {
    if (data.rating < 1 || data.rating > 5) throw new Error("Avaliação inválida");
    // Valida que o pedido pertence ao usuário.
    const { data: order } = await context.supabase
      .from("orders").select("id, user_id, product_id, status").eq("id", data.orderId).maybeSingle();
    if (!order || order.user_id !== context.userId) throw new Error("Pedido inválido");
    if (order.status !== "completed") throw new Error("Apenas pedidos concluídos podem ser avaliados");

    const { error } = await context.supabase.from("product_reviews").upsert({
      user_id: context.userId,
      product_id: data.productId,
      order_id: data.orderId,
      rating: data.rating,
      comment: data.comment ?? null,
    }, { onConflict: "user_id,order_id" });
    if (error) throw error;
    return { ok: true as const };
  });
