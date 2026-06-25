import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search, Sparkles, ShieldCheck, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { priceBRL } from "@/components/storefront/storefront-layout";

export const Route = createFileRoute("/loja/")({
  head: () => ({
    meta: [
      { title: "Gl1tch Store — Keys, contas e licenças digitais com entrega automática" },
      {
        name: "description",
        content:
          "Compre keys de jogos, contas premium e licenças com entrega instantânea, garantia e suporte 24/7 na Gl1tch Store.",
      },
      { property: "og:title", content: "Gl1tch Store" },
      { property: "og:description", content: "Keys, contas e licenças digitais com entrega automática." },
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
};
type CategoryRow = { id: string; name: string; slug: string };

function StoreHome() {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);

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
          "id, slug, name, short_description, image_url, original_price, sale_price, category_id, is_featured, is_paused, tags",
        )
        .eq("is_active", true)
        .order("is_featured", { ascending: false })
        .order("total_sales", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ProductRow[];
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryId && p.category_id !== categoryId) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.short_description ?? "").toLowerCase().includes(q) ||
        (p.tags ?? []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [products, search, categoryId]);

  const featured = filtered.filter((p) => p.is_featured).slice(0, 3);

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-border">
        <div
          className="absolute inset-0 opacity-30 pointer-events-none"
          style={{
            background:
              "radial-gradient(800px 400px at 20% 0%, var(--color-primary) 0%, transparent 60%), radial-gradient(600px 300px at 80% 20%, var(--color-accent) 0%, transparent 60%)",
          }}
        />
        <div className="container mx-auto px-4 py-16 md:py-24 relative">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold border border-primary/20">
              <Sparkles className="size-3" /> Entrega automática 24/7
            </span>
            <h1 className="mt-4 font-display text-4xl md:text-6xl font-bold leading-tight">
              Keys e contas digitais <span className="text-primary">na hora</span>.
            </h1>
            <p className="mt-4 text-lg text-muted-foreground max-w-2xl">
              A maior variedade de licenças, contas premium e keys de jogos com entrega instantânea,
              garantia e suporte humano via painel.
            </p>

            <div className="mt-8 relative max-w-xl">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar produto, jogo ou serviço…"
                className="w-full pl-11 pr-4 h-12 rounded-xl bg-surface border border-border focus:outline-none focus:border-primary text-sm"
              />
            </div>

            <div className="mt-8 grid grid-cols-3 gap-4 max-w-xl">
              {[
                { icon: Zap, label: "Entrega imediata" },
                { icon: ShieldCheck, label: "Garantia inclusa" },
                { icon: Sparkles, label: "Suporte 24/7" },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="glass-card rounded-xl p-3 flex flex-col items-center text-center gap-1">
                  <Icon className="size-4 text-primary" />
                  <span className="text-xs text-muted-foreground">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIAS */}
      <section className="container mx-auto px-4 py-8 border-b border-border">
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
          <CategoryChip active={categoryId === null} onClick={() => setCategoryId(null)} label="Todos" />
          {categories.map((c) => (
            <CategoryChip
              key={c.id}
              active={categoryId === c.id}
              onClick={() => setCategoryId(c.id)}
              label={c.name}
            />
          ))}
        </div>
      </section>

      {/* DESTAQUES */}
      {featured.length > 0 && !search && categoryId === null && (
        <section className="container mx-auto px-4 py-10">
          <h2 className="font-display text-2xl font-bold mb-6 flex items-center gap-2">
            <Sparkles className="size-5 text-primary" /> Destaques
          </h2>
          <div className="grid md:grid-cols-3 gap-4">
            {featured.map((p) => (
              <FeaturedCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* GRID DE PRODUTOS */}
      <section className="container mx-auto px-4 py-10">
        <div className="flex items-baseline justify-between mb-6">
          <h2 className="font-display text-2xl font-bold">
            {search ? `Resultados para "${search}"` : "Todos os produtos"}
          </h2>
          <span className="text-sm text-muted-foreground">{filtered.length} produto(s)</span>
        </div>

        {isLoading ? (
          <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[4/5] rounded-xl bg-surface animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            Nenhum produto encontrado.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function CategoryChip({
  active,
  label,
  onClick,
}: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 px-4 h-9 rounded-full text-sm font-medium border transition-colors ${
        active
          ? "bg-primary text-primary-foreground border-primary"
          : "bg-surface border-border hover:border-primary/40 text-muted-foreground hover:text-foreground"
      }`}
    >
      {label}
    </button>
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
      className="group glass-card rounded-xl overflow-hidden hover:border-primary/40 transition-colors flex flex-col"
    >
      <div className="aspect-[4/3] bg-surface-2 relative overflow-hidden">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full grid place-items-center text-muted-foreground text-xs">
            sem imagem
          </div>
        )}
        {discount && (
          <span className="absolute top-2 left-2 px-2 py-0.5 text-[11px] font-bold rounded bg-accent text-accent-foreground">
            -{discount}%
          </span>
        )}
        {product.is_paused && (
          <span className="absolute top-2 right-2 px-2 py-0.5 text-[11px] font-bold rounded bg-warning text-background">
            Indisponível
          </span>
        )}
      </div>
      <div className="p-3 flex-1 flex flex-col">
        <h3 className="font-display font-semibold text-sm line-clamp-2 group-hover:text-primary transition-colors">
          {product.name}
        </h3>
        {product.short_description && (
          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{product.short_description}</p>
        )}
        <div className="mt-auto pt-3 flex items-baseline gap-2">
          {product.original_price && product.original_price > product.sale_price && (
            <span className="text-xs text-muted-foreground line-through">
              {priceBRL(Number(product.original_price))}
            </span>
          )}
          <span className="font-display font-bold text-lg text-primary">
            {priceBRL(Number(product.sale_price))}
          </span>
        </div>
      </div>
    </Link>
  );
}

function FeaturedCard({ product }: { product: ProductRow }) {
  return (
    <Link
      to="/loja/produto/$slug"
      params={{ slug: product.slug }}
      className="group relative aspect-[16/10] rounded-2xl overflow-hidden border border-border hover:border-primary/60 transition-colors"
    >
      {product.image_url ? (
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
      ) : (
        <div className="absolute inset-0 bg-surface-2" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-5">
        <span className="inline-block px-2 py-0.5 text-[10px] font-bold rounded bg-primary text-primary-foreground mb-2">
          DESTAQUE
        </span>
        <h3 className="font-display font-bold text-lg">{product.name}</h3>
        <p className="text-primary font-bold mt-1">{priceBRL(Number(product.sale_price))}</p>
      </div>
    </Link>
  );
}
