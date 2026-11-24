import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ShieldCheck, Zap, Package, Minus, Plus, ShoppingCart, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { priceBRL } from "@/components/storefront/storefront-layout";
import { addToCart } from "@/lib/cart-store";

export const Route = createFileRoute("/loja/produto/$slug")({
  component: ProductDetail,
  errorComponent: ({ error }) => (
    <div className="container mx-auto px-4 py-20 text-center text-destructive">{error instanceof Error ? error.message : String(error)}</div>
  ),
  notFoundComponent: () => (
    <div className="container mx-auto px-4 py-20 text-center">
      <h1 className="text-2xl font-display font-bold mb-2">Produto não encontrado</h1>
      <Link to="/loja" className="text-primary hover:underline">Voltar para a loja</Link>
    </div>
  ),
});

type Product = {
  id: string;
  slug: string;
  name: string;
  short_description: string | null;
  description: string | null;
  image_url: string | null;
  original_price: number | null;
  sale_price: number;
  delivery_type: string | null;
  warranty_days: number | null;
  max_devices: number | null;
  is_paused: boolean | null;
  pause_reason: string | null;
  tags: string[] | null;
};

function ProductDetail() {
  const { slug } = Route.useParams();
  const [qty, setQty] = useState(1);

  const { data: product, isLoading } = useQuery({
    queryKey: ["public-product", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(
          "id, slug, name, short_description, description, image_url, original_price, sale_price, delivery_type, warranty_days, max_devices, is_paused, pause_reason, tags",
        )
        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();
      if (error) throw error;
      if (!data) throw notFound();
      return data as Product;
    },
  });

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-10 grid md:grid-cols-2 gap-8">
        <div className="aspect-square rounded-xl bg-surface animate-pulse" />
        <div className="space-y-4">
          <div className="h-8 bg-surface animate-pulse rounded" />
          <div className="h-4 bg-surface animate-pulse rounded w-2/3" />
          <div className="h-12 bg-surface animate-pulse rounded w-1/2" />
        </div>
      </div>
    );
  }

  if (!product) return null;

  const discount =
    product.original_price && product.original_price > product.sale_price
      ? Math.round(((product.original_price - product.sale_price) / product.original_price) * 100)
      : null;

  function handleAdd() {
    if (!product) return;
    if (product.is_paused) {
      toast.error("Produto indisponível no momento");
      return;
    }
    addToCart(
      {
        product_id: product.id,
        slug: product.slug,
        name: product.name,
        image_url: product.image_url,
        unit_price: Number(product.sale_price),
      },
      qty,
    );
    toast.success(`${qty}x ${product.name} adicionado ao carrinho`);
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <Link to="/loja" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="size-4" /> Voltar para a loja
      </Link>

      <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
        <div className="aspect-square rounded-2xl overflow-hidden border border-border bg-surface-2 relative">
          {product.image_url ? (
            <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full grid place-items-center text-muted-foreground">sem imagem</div>
          )}
          {discount && (
            <span className="absolute top-3 left-3 px-3 py-1 text-sm font-bold rounded bg-accent text-accent-foreground">
              -{discount}%
            </span>
          )}
        </div>

        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold">{product.name}</h1>
          {product.short_description && (
            <p className="mt-2 text-muted-foreground">{product.short_description}</p>
          )}

          <div className="mt-6 flex items-baseline gap-3">
            {product.original_price && product.original_price > product.sale_price && (
              <span className="text-lg text-muted-foreground line-through">
                {priceBRL(Number(product.original_price))}
              </span>
            )}
            <span className="font-display font-bold text-4xl text-primary">
              {priceBRL(Number(product.sale_price))}
            </span>
          </div>

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Feature icon={Zap} title="Entrega" value={product.delivery_type === "manual" ? "Manual" : "Automática"} />
            <Feature icon={ShieldCheck} title="Garantia" value={product.warranty_days ? `${product.warranty_days} dias` : "—"} />
            <Feature icon={Package} title="Dispositivos" value={product.max_devices ? `${product.max_devices}` : "—"} />
          </div>

          {product.is_paused ? (
            <div className="mt-6 p-4 rounded-lg border border-warning/40 bg-warning/10 text-sm">
              <p className="font-semibold text-warning">Produto indisponível</p>
              <p className="text-muted-foreground mt-1">
                {product.pause_reason ?? "Estamos repondo o estoque. Volte em breve."}
              </p>
            </div>
          ) : (
            /* Ação principal: empilha em mobile, lado a lado em ≥sm. Alvos ≥44px. */
            <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="inline-flex items-center border border-border rounded-lg self-start sm:self-auto">
                <button
                  className="size-11 grid place-items-center hover:bg-surface"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Diminuir"
                >
                  <Minus className="size-4" />
                </button>
                <span className="w-12 text-center font-semibold">{qty}</span>
                <button
                  className="size-11 grid place-items-center hover:bg-surface"
                  onClick={() => setQty((q) => q + 1)}
                  aria-label="Aumentar"
                >
                  <Plus className="size-4" />
                </button>
              </div>
              <Button onClick={handleAdd} size="lg" className="w-full sm:flex-1">
                <ShoppingCart className="size-4 mr-2" /> Adicionar ao carrinho
              </Button>
            </div>
          )}

          {product.tags && product.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {product.tags.map((t) => (
                <span key={t} className="text-xs px-2 py-1 rounded bg-surface border border-border text-muted-foreground">
                  {t}
                </span>
              ))}
            </div>
          )}

          {product.description && (
            <div className="mt-10">
              <h2 className="font-display font-bold text-lg mb-3">Descrição</h2>
              <div className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed">
                {product.description}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Feature({ icon: Icon, title, value }: { icon: React.ElementType; title: string; value: string }) {
  return (
    <div className="glass-card rounded-xl p-3">
      <Icon className="size-4 text-primary mb-1" />
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{title}</p>
      <p className="text-sm font-semibold">{value}</p>
    </div>
  );
}
