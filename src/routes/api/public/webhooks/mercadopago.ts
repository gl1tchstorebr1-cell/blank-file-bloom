import { createFileRoute } from "@tanstack/react-router";

/**
 * Webhook do Mercado Pago — entrega automática de keys.
 * Configurar em MP → Notificações → URL:
 *   https://<projeto>/api/public/webhooks/mercadopago
 *
 * Quando o pagamento for aprovado, busca o pedido pelo `external_reference`
 * (que deve ser o `order_code`), reserva uma key disponível e marca o pedido
 * como completed.
 */
export const Route = createFileRoute("/api/public/webhooks/mercadopago")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json().catch(() => ({})) as {
            type?: string; action?: string; data?: { id?: string };
          };
          const paymentId = body.data?.id;
          const isPayment = body.type === "payment" || body.action?.startsWith("payment.");
          if (!isPayment || !paymentId) {
            return Response.json({ ok: true, ignored: true });
          }

          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

          // Lê access token e webhook secret
          const { data: cfgRow } = await supabaseAdmin
            .from("settings").select("value").eq("key", "mercadopago").maybeSingle();
          const cfg = (cfgRow?.value ?? {}) as { access_token?: string; webhook_secret?: string };
          if (!cfg.access_token) {
            console.error("[mp-webhook] access_token não configurado");
            return new Response("Not configured", { status: 503 });
          }

          // Valida assinatura simples (se configurada)
          if (cfg.webhook_secret) {
            const got = request.headers.get("x-webhook-secret");
            if (got !== cfg.webhook_secret) {
              return new Response("Invalid signature", { status: 401 });
            }
          }

          // Busca o pagamento na API do MP
          const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
            headers: { Authorization: `Bearer ${cfg.access_token}` },
          });
          if (!mpRes.ok) {
            console.error("[mp-webhook] MP API", mpRes.status);
            return new Response("MP fetch failed", { status: 502 });
          }
          const payment = await mpRes.json() as {
            status?: string; external_reference?: string;
            transaction_amount?: number; payment_method_id?: string;
          };
          if (payment.status !== "approved") {
            return Response.json({ ok: true, status: payment.status });
          }

          const orderCode = payment.external_reference;
          if (!orderCode) return new Response("Missing external_reference", { status: 400 });

          // Pedido
          const { data: order } = await supabaseAdmin
            .from("orders").select("*").eq("order_code", orderCode).maybeSingle();
          if (!order) return new Response("Order not found", { status: 404 });
          if (order.status === "completed") {
            return Response.json({ ok: true, already: true });
          }

          // Reserva uma key disponível atomicamente
          let keyId: string | null = order.key_id;
          if (!keyId && order.product_id) {
            const { data: key } = await supabaseAdmin
              .from("product_keys").select("id")
              .eq("product_id", order.product_id).eq("status", "available")
              .limit(1).maybeSingle();
            if (!key) {
              await supabaseAdmin.from("orders").update({
                internal_notes: `[${new Date().toISOString()}] Sem estoque ao receber pagamento ${paymentId}`,
              }).eq("id", order.id);
              return Response.json({ ok: true, error: "out_of_stock" });
            }
            const { error: upKeyErr } = await supabaseAdmin
              .from("product_keys").update({
                status: "delivered",
                order_id: order.id,
                delivered_to: order.user_id,
                delivered_at: new Date().toISOString(),
              }).eq("id", key.id).eq("status", "available");
            if (upKeyErr) throw upKeyErr;
            keyId = key.id;
          }

          await supabaseAdmin.from("orders").update({
            status: "completed",
            key_id: keyId,
            payment_id: String(paymentId),
            payment_method: payment.payment_method_id ?? order.payment_method,
          }).eq("id", order.id);

          await supabaseAdmin.from("system_logs").insert({
            action_type: "auto_delivery",
            description: `Entrega automática via MP — pedido ${orderCode}`,
            target_type: "order", target_id: order.id,
            meta: { payment_id: paymentId, amount: payment.transaction_amount },
          });

          return Response.json({ ok: true, delivered: !!keyId });
        } catch (e) {
          console.error("[mp-webhook] error", e);
          return new Response("Server error", { status: 500 });
        }
      },
      GET: async () => Response.json({ ok: true, hint: "POST only" }),
    },
  },
});
