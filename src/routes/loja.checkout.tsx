import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { priceBRL } from "@/components/storefront/storefront-layout";
import { type CartItem, cartTotal, readCart } from "@/lib/cart-store";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/loja/checkout")({
  ssr: false,
  component: CheckoutPage,
});

function CheckoutPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<CartItem[]>([]);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  useEffect(() => {
    setItems(readCart());
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
      setLoadingAuth(false);
    });
  }, []);

  const total = cartTotal(items);

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold">Carrinho vazio</h1>
        <Link to="/loja" className="inline-block mt-6">
          <Button>Ir para a loja</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <Link to="/loja/carrinho" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="size-4" /> Voltar ao carrinho
      </Link>

      <h1 className="font-display text-3xl font-bold mb-6">Checkout</h1>

      <div className="grid lg:grid-cols-[1fr_360px] gap-6">
        <div className="space-y-4">
          <section className="glass-card rounded-xl p-5">
            <h2 className="font-display font-bold mb-3">Identificação</h2>
            {loadingAuth ? (
              <p className="text-sm text-muted-foreground">Carregando…</p>
            ) : userEmail ? (
              <p className="text-sm">
                Comprando como <span className="font-semibold">{userEmail}</span>
              </p>
            ) : (
              <div className="text-sm">
                <p className="text-muted-foreground mb-3">
                  Você precisa estar logado para finalizar a compra. Suas keys ficam vinculadas à sua conta.
                </p>
                <Link to="/auth">
                  <Button>Entrar ou criar conta</Button>
                </Link>
              </div>
            )}
          </section>

          <section className="glass-card rounded-xl p-5">
            <h2 className="font-display font-bold mb-3">Pagamento</h2>
            <p className="text-sm text-muted-foreground">
              Ao clicar em <strong>Pagar</strong>, você será redirecionado ao Mercado Pago para concluir
              o pagamento com Pix, cartão ou boleto. Assim que confirmado, suas keys são entregues
              automaticamente no painel.
            </p>
            <div className="mt-4 text-xs text-warning bg-warning/10 border border-warning/30 rounded-md p-3">
              ⚠️ Integração do checkout com Mercado Pago será ligada na próxima etapa. Por enquanto, o pedido fica
              registrado como <strong>pendente</strong> e o admin processa manualmente.
            </div>
          </section>
        </div>

        <aside className="glass-card rounded-xl p-5 h-fit lg:sticky lg:top-20">
          <h2 className="font-display font-bold mb-4">Pedido</h2>
          <ul className="space-y-2 text-sm mb-4">
            {items.map((it) => (
              <li key={it.product_id} className="flex justify-between gap-2">
                <span className="truncate">
                  {it.quantity}× {it.name}
                </span>
                <span className="shrink-0">{priceBRL(it.unit_price * it.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="border-t border-border pt-3 flex justify-between font-display font-bold text-lg">
            <span>Total</span>
            <span className="text-primary">{priceBRL(total)}</span>
          </div>
          <Button
            size="lg"
            className="w-full mt-5"
            disabled={!userEmail}
            onClick={() => navigate({ to: "/auth" })}
          >
            <Lock className="size-4 mr-2" />
            {userEmail ? "Pagar com Mercado Pago" : "Entrar para continuar"}
          </Button>
        </aside>
      </div>
    </div>
  );
}
