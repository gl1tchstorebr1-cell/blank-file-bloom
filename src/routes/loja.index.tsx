import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Search,
  ShoppingCart,
  ArrowRight,
  Zap,
  Users,
  Eye,
  Star,
  TrendingDown,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import DecryptedText from "@/components/decrypted-text";
import { priceBRL } from "@/components/storefront/storefront-layout";
import { addToCart } from "@/lib/cart-store";

export const Route = createFileRoute("/loja/")({
  head: () => ({
    meta: [
      { title: "Gl1tch Store — A melhor loja de produtos digitais" },
      {
        name: "description",
        content:
          "Compre keys de jogos, contas premium e licenças digitais com entrega automática, garantia e suporte 24/7.",
      },
      { property: "og:title", content: "Gl1tch Store" },
      {
        property: "og:description",
        content: "Keys, contas e licenças digitais com entrega automática.",
      },
    ],
  }),
  component: StoreHome,
});

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  short_description: string | null;
  image_url: string | null;
  original_price: number | null;
  sale_price: number;
  category_id: string | null;
  is_featured: boolean;
  is_paused: boolean | null;
  tags: string[] | null;
  delivery_type: string | null;
};
type CategoryRow = { id: string; name: string; slug: string };

function StoreHome() {
  const [search, setSearch] = useState("");

  const { data: categories = [] } = useQuery({
    queryKey: ["public-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_categories")
        .select("id, name, slug")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return (data ?? []) as CategoryRow[];
    },
  });

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["public-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(
          "id, slug, name, short_description, image_url, original_price, sale_price, category_id, is_featured, is_paused, tags, delivery_type",
        )
        .eq("is_active", true)
        .order("is_featured", { ascending: false })
        .order("total_sales", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ProductRow[];
    },
  });

  const filteredBySearch = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.short_description ?? "").toLowerCase().includes(q) ||
        (p.tags ?? []).some((t) => t.toLowerCase().includes(q)),
    );
  }, [products, search]);

  const featured = useMemo(
    () => products.filter((p) => p.is_featured && !p.is_paused).slice(0, 3),
    [products],
  );

  return (
    <div className="space-y-2 py-6">
      {/* HERO */}
      <section>
        <div className="container mx-auto px-4 py-3 flex items-center justify-center">
          <div className="flex flex-col items-start sm:items-center justify-center sm:text-center">
            <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-2 mb-3">
              <div className="relative flex items-center justify-center">
                <div className="w-2 h-2 bg-primary rounded-full" />
                <div className="w-2 h-2 bg-primary rounded-full animate-ping absolute" />
              </div>
              <span className="text-sm font-medium text-primary">Estamos online</span>
            </div>
            <h1 className="font-display text-[clamp(2rem,9vw,4.5rem)] sm:text-6xl lg:text-7xl lg:max-w-2xl font-bold mb-3 leading-[1.05]">
              <DecryptedText
                text="A Melhor Loja de Produtos Digitais"
                animateOn="view"
                sequential
                revealDirection="start"
                speed={45}
                className="text-foreground"
                encryptedClassName="text-primary/70"
              />
            </h1>
            <p className="text-muted-foreground lg:text-lg lg:max-w-lg leading-relaxed">
              A <strong>Gl1tch Store</strong> é referência em produtos digitais com os{" "}
              <span className="text-primary">melhores preços e qualidade excepcional</span>.
            </p>
            <div className="flex flex-row gap-3 mt-4">
              <a
                href="#products"
                className="group inline-flex items-center gap-2 justify-center rounded-md font-semibold bg-primary text-primary-foreground hover:bg-primary/80 h-12 px-6 transition-all active:scale-[0.975]"
              >
                Ver produtos
                <ArrowRight className="size-5 group-hover:translate-x-1 transition-transform" />
              </a>
            </div>

            {/* Busca */}
            <div className="mt-6 relative w-full max-w-xl">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Procure pelo nome do produto"
                className="w-full pl-11 pr-4 h-11 rounded-md bg-muted border-2 border-transparent focus:outline-none focus:border-primary text-sm font-medium"
              />
            </div>
          </div>
        </div>
      </section>

      {/* DESTAQUES */}
      {featured.length > 0 && !search && (
        <section className="w-full max-w-screen-2xl mx-auto px-4 sm:px-8 py-6" id="featured-products-section">
          <h2 className="font-display text-xl font-bold text-foreground mb-4">Produtos em Destaque</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
            {featured.map((p) => (
              <FeaturedCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* STATS */}
      <section className="w-full max-w-screen-2xl mx-auto px-4 sm:px-8 py-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard value="+5k" label="Vendas realizadas" icon={ShoppingCart} color="text-success" bg="bg-success/15" />
          <StatCard value="+3k" label="Clientes satisfeitos" icon={Users} color="text-primary" bg="bg-primary/15" />
          <StatCard value="+50k" label="Acessos" icon={Eye} color="text-primary" bg="bg-primary/15" />
          <StatCard value="4.9" label="Avaliações" icon={Star} color="text-warning" bg="bg-warning/15" />
        </div>
      </section>

      {/* PRODUTOS POR CATEGORIA */}
      <div id="products" className="space-y-10 pt-6">
        {search ? (
          <ProductsGrid title={`Resultados para "${search}"`} products={filteredBySearch} isLoading={isLoading} />
        ) : categories.length > 0 ? (
          categories.map((cat) => {
            const list = products.filter((p) => p.category_id === cat.id);
            if (list.length === 0) return null;
            return (
              <section key={cat.id} className="container mx-auto px-4" data-category-id={cat.id}>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-display text-2xl font-bold">{cat.name}</h2>
                  <Link
                    to="/loja"
                    className="border border-border hover:border-foreground/40 bg-white/5 hover:bg-white/10 text-sm font-semibold py-1.5 px-4 rounded-lg transition-all"
                  >
                    Ver tudo
                  </Link>
                </div>
                <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {list.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </section>
            );
          })
        ) : (
          <ProductsGrid title="Todos os produtos" products={products} isLoading={isLoading} />
        )}
      </div>
    </div>
  );
}

function ProductsGrid({
  title,
  products,
  isLoading,
}: {
  title: string;
  products: ProductRow[];
  isLoading: boolean;
}) {
  return (
    <section className="container mx-auto px-4">
      <div className="flex items-baseline justify-between mb-6">
        <h2 className="font-display text-2xl font-bold">{title}</h2>
        <span className="text-sm text-muted-foreground">{products.length} produto(s)</span>
      </div>
      {isLoading ? (
        <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[4/5] rounded-xl bg-surface animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">Nenhum produto encontrado.</div>
      ) : (
        <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </section>
  );
}

function StatCard({
  value,
  label,
  icon: Icon,
  color,
  bg,
}: {
  value: string;
  label: string;
  icon: React.ElementType;
  color: string;
  bg: string;
}) {
  return (
    <div className="bg-white/5 backdrop-blur-sm border border-white/10 hover:border-primary/40 rounded-xl p-4 flex items-center justify-between transition-all duration-300 hover:shadow-lg hover:shadow-primary/10">
      <div>
        <p className="font-display text-2xl font-bold tabular-nums">
          <CountUp value={value} />
        </p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
      <div className={`w-10 h-10 ${bg} rounded-lg flex items-center justify-center`}>
        <Icon className={`w-5 h-5 ${color}`} />
      </div>
    </div>
  );
}

function CountUp({ value, duration = 2200 }: { value: string; duration?: number }) {
  // Extrai prefixo (ex: "+"), número e sufixo (ex: "k")
  const match = value.match(/^([^\d.,-]*)([\d.,]+)(.*)$/);
  const prefix = match?.[1] ?? "";
  const numStr = match?.[2] ?? "0";
  const suffix = match?.[3] ?? "";
  const target = parseFloat(numStr.replace(",", "."));
  const decimals = numStr.includes(".") || numStr.includes(",") ? (numStr.split(/[.,]/)[1]?.length ?? 0) : 0;

  const [display, setDisplay] = useState(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isFinite(target)) {
      setDisplay(target);
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 5);
      setDisplay(target * eased);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [target, duration]);

  return (
    <>
      {prefix}
      {display.toFixed(decimals)}
      {suffix}
    </>
  );
}

function FeaturedCard({ product }: { product: ProductRow }) {
  function handleAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    addToCart(
      {
        product_id: product.id,
        slug: product.slug,
        name: product.name,
        image_url: product.image_url,
        unit_price: Number(product.sale_price),
      },
      1,
    );
    toast.success(`${product.name} adicionado ao carrinho`);
  }
  return (
    <Link
      to="/loja/produto/$slug"
      params={{ slug: product.slug }}
      className="group relative w-full h-44 md:h-40 rounded-lg overflow-hidden shadow-lg border border-border hover:border-primary transition-all duration-300 hover:scale-[1.02] block"
    >
      {product.image_url ? (
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          draggable={false}
          className="w-full h-full object-cover transition-transform duration-300 ease-in-out group-hover:scale-105 select-none"
        />
      ) : (
        <div className="w-full h-full bg-surface-2" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 p-4">
        <div className="flex justify-between items-center gap-2">
          <p className="text-white text-xl font-display font-bold bg-black/30 backdrop-blur-sm px-2 py-1 rounded">
            {priceBRL(Number(product.sale_price))}
          </p>
          <button
            onClick={handleAdd}
            aria-label="Adicionar ao carrinho"
            className="border-2 border-primary bg-primary/10 backdrop-blur-sm hover:bg-primary/25 text-primary p-2 rounded-lg shadow-lg transition-all duration-300 active:scale-95"
          >
            <ShoppingCart className="w-5 h-5" />
          </button>
        </div>
      </div>
      <div className="absolute top-2 left-2">
        <span className="inline-block px-2 py-0.5 text-[10px] font-bold rounded bg-primary text-primary-foreground">
          DESTAQUE
        </span>
      </div>
    </Link>
  );
}

function ProductCard({ product }: { product: ProductRow }) {
  const discount =
    product.original_price && product.original_price > product.sale_price
      ? Math.round(((product.original_price - product.sale_price) / product.original_price) * 100)
      : null;

  return (
    <Link
      to="/loja/produto/$slug"
      params={{ slug: product.slug }}
      className="group relative flex flex-col w-full h-full rounded-lg overflow-hidden shadow-md border border-border hover:border-primary bg-card transition-all duration-300 hover:scale-[1.02]"
    >
      <div className="relative overflow-hidden">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="w-full aspect-video object-cover transition-transform duration-300 ease-in-out group-hover:scale-105 select-none"
            draggable={false}
          />
        ) : (
          <div className="w-full aspect-video bg-surface-2 grid place-items-center text-muted-foreground text-xs">
            sem imagem
          </div>
        )}
        {product.delivery_type !== "manual" && (
          <div className="absolute top-2 left-2">
            <div className="bg-black/40 backdrop-blur-md rounded-full border border-white/20 shadow-lg overflow-hidden w-8 h-8 group-hover:w-auto group-hover:rounded-xl transition-all duration-300">
              <div className="flex items-center h-8">
                <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
                  <Zap className="w-4 h-4 text-white" />
                </div>
                <div className="text-white text-xs font-medium py-1.5 pl-1 pr-2 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-all duration-500">
                  Entrega Automática
                </div>
              </div>
            </div>
          </div>
        )}
        {product.is_paused && (
          <span className="absolute top-2 right-2 px-2 py-0.5 text-[11px] font-bold rounded bg-warning text-background">
            Indisponível
          </span>
        )}
      </div>
      <div className="flex flex-col gap-3 p-4 flex-1">
        <h4 className="text-base font-semibold leading-tight line-clamp-2">{product.name}</h4>
        <div className="flex items-center justify-between gap-3 mt-auto">
          <div>
            {product.original_price && product.original_price > product.sale_price ? (
              <div className="flex items-center gap-2">
                <del className="text-muted-foreground text-xs line-through">
                  {priceBRL(Number(product.original_price))}
                </del>
                {discount && (
                  <span className="inline-flex items-center bg-primary/10 text-primary rounded-sm px-1.5 py-0.5 text-[10px] font-medium">
                    <TrendingDown className="size-3 mr-0.5" />
                    {discount}%
                  </span>
                )}
              </div>
            ) : null}
            <p className="font-display font-bold text-lg text-primary">
              {priceBRL(Number(product.sale_price))}
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
}
