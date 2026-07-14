import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Minus, Plus, Trash2, ShoppingBag, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { priceBRL } from "@/components/storefront/storefront-layout";
import {
  type CartItem,
  cartTotal,
  readCart,
  removeFromCart,
  updateQuantity,
} from "@/lib/cart-store";

export const Route = createFileRoute("/loja/carrinho")({
  ssr: false,
  component: CartPage,
});

function CartPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    const sync = () => setItems(readCart());
    sync();
    window.addEventListener("gl1tch:cart-changed", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("gl1tch:cart-changed", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const total = cartTotal(items);

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <ShoppingBag className="size-12 mx-auto text-muted-foreground mb-4" />
        <h1 className="font-display text-2xl font-bold">Seu carrinho está vazio</h1>
        <p className="text-muted-foreground mt-2">Adicione produtos para começar uma compra.</p>
        <Link to="/loja" className="inline-block mt-6">
          <Button>Explorar a loja</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <Link to="/loja" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="size-4" /> Continuar comprando
      </Link>

      <h1 className="font-display text-3xl font-bold mb-6">Carrinho</h1>

      <div className="grid lg:grid-cols-[1fr_360px] gap-6">
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.product_id} className="glass-card rounded-xl p-3 flex gap-3">
              <div className="size-20 rounded-lg bg-surface-2 overflow-hidden shrink-0">
                {item.image_url && (
                  <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <Link
                  to="/loja/produto/$slug"
                  params={{ slug: item.slug }}
                  className="font-semibold text-sm line-clamp-2 hover:text-primary"
                >
                  {item.name}
                </Link>
                <p className="text-primary font-display font-bold mt-1">{priceBRL(item.unit_price)}</p>
                <div className="mt-2 flex items-center justify-between">
                  <div className="inline-flex items-center border border-border rounded-lg">
                    <button
                      onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                      className="size-11 grid place-items-center hover:bg-surface"
                      aria-label="Diminuir"
                    >
                      <Minus className="size-3" />
                    </button>
                    <span className="w-10 text-center text-sm font-semibold">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                      className="size-11 grid place-items-center hover:bg-surface"
                      aria-label="Aumentar"
                    >
                      <Plus className="size-3" />
                    </button>
                  </div>
                  <button
                    onClick={() => removeFromCart(item.product_id)}
                    className="text-destructive hover:text-destructive/80 inline-flex items-center gap-1 text-xs"
                  >
                    <Trash2 className="size-3" /> Remover
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="glass-card rounded-xl p-5 h-fit lg:sticky lg:top-20">
          <h2 className="font-display font-bold text-lg mb-4">Resumo</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{priceBRL(total)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Taxas</span>
              <span className="text-success">Grátis</span>
            </div>
            <div className="border-t border-border my-3" />
            <div className="flex justify-between font-display font-bold text-lg">
              <span>Total</span>
              <span className="text-primary">{priceBRL(total)}</span>
            </div>
          </div>
          <Button
            size="lg"
            className="w-full mt-5"
            onClick={() => navigate({ to: "/loja/checkout" })}
          >
            Finalizar compra
          </Button>
          <p className="text-[11px] text-muted-foreground mt-3 text-center">
            Pagamento processado com segurança via Mercado Pago.
          </p>
        </aside>
      </div>
    </div>
  );
}
