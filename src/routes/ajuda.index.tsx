import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search, Rocket, CreditCard, Key, Shield, LifeBuoy, FileText, ChevronRight, MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import TextType from "@/components/text-type";

export const Route = createFileRoute("/ajuda/")({
  head: () => ({
    meta: [
      { title: "Central de Ajuda — Gl1tch Store" },
      { name: "description", content: "Tire dúvidas sobre pedidos, keys, pagamentos e suporte da Gl1tch Store." },
    ],
  }),
  component: HelpHome,
});

const ICONS: Record<string, typeof Rocket> = { Rocket, CreditCard, Key, Shield, LifeBuoy };

function HelpHome() {
  const [q, setQ] = useState("");

  const { data: categories } = useQuery({
    queryKey: ["help-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("help_categories")
        .select("id, slug, name, description, icon, sort_order")
        .eq("is_published", true)
        .order("sort_order");
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: articles } = useQuery({
    queryKey: ["help-articles-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("help_articles")
        .select("id, slug, title, excerpt, category_id, views")
        .eq("is_published", true)
        .order("views", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const catBySlug = useMemo(() => {
    const m = new Map<string, { slug: string; name: string }>();
    (categories ?? []).forEach((c) => m.set(c.id, { slug: c.slug, name: c.name }));
    return m;
  }, [categories]);

  const filtered = useMemo(() => {
    if (!q.trim()) return [];
    const needle = q.toLowerCase();
    return (articles ?? [])
      .filter((a) => a.title.toLowerCase().includes(needle) || (a.excerpt ?? "").toLowerCase().includes(needle))
      .slice(0, 8);
  }, [q, articles]);

  const popular = (articles ?? []).slice(0, 5);

  return (
    <div>
      {/* Hero */}
      <section
        className="border-b border-border"
        style={{ background: "var(--gradient-hero)" }}
      >
        <div className="max-w-3xl mx-auto px-4 md:px-6 py-14 md:py-20 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs mb-5">
            <span className="size-1.5 rounded-full bg-primary animate-pulse" /> Online · resposta em minutos
          </div>
          <TextType
            as="h1"
            className="font-display text-3xl md:text-5xl font-extrabold tracking-tight text-primary"
            text={["Como podemos ajudar?", "Qual sua dúvida?", "Estamos aqui pra você", "Vamos resolver isso juntos"]}
            typingSpeed={65}
            pauseDuration={2500}
          />
          <p className="mt-3 text-muted-foreground md:text-lg">
            Pesquise nos artigos ou navegue por categoria.
          </p>

          <div className="mt-8 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-muted-foreground" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar artigos…  ex: como recebo minha key"
              className="w-full h-14 pl-12 pr-4 rounded-xl bg-surface border border-border focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 text-base"
            />

            {filtered.length > 0 && (
              <div className="absolute z-10 mt-2 w-full rounded-xl bg-surface border border-border overflow-hidden text-left shadow-2xl">
                {filtered.map((a) => {
                  const c = catBySlug.get(a.category_id);
                  if (!c) return null;
                  return (
                    <Link
                      key={a.id}
                      to="/ajuda/$category/$article"
                      params={{ category: c.slug, article: a.slug }}
                      className="flex items-start gap-3 px-4 py-3 hover:bg-surface-2 border-b border-border last:border-0"
                    >
                      <FileText className="size-4 text-primary mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{a.title}</p>
                        {a.excerpt && <p className="text-xs text-muted-foreground truncate">{a.excerpt}</p>}
                      </div>
                      <ChevronRight className="size-4 text-muted-foreground self-center" />
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-5xl mx-auto px-4 md:px-6 py-12 md:py-16">
        <h2 className="font-display text-xl md:text-2xl font-bold mb-6">Categorias</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(categories ?? []).map((cat) => {
            const Icon = ICONS[cat.icon ?? ""] ?? FileText;
            const count = (articles ?? []).filter((a) => a.category_id === cat.id).length;
            return (
              <Link
                key={cat.id}
                to="/ajuda/$category"
                params={{ category: cat.slug }}
                className="group rounded-xl bg-surface border border-border p-5 hover:border-primary/50 hover:bg-surface-2 transition-all"
              >
                <div className="size-10 rounded-lg bg-primary/15 border border-primary/25 flex items-center justify-center text-primary mb-4 group-hover:scale-110 transition-transform">
                  <Icon className="size-5" />
                </div>
                <h3 className="font-semibold mb-1">{cat.name}</h3>
                {cat.description && <p className="text-sm text-muted-foreground line-clamp-2">{cat.description}</p>}
                <p className="text-xs text-muted-foreground/70 mt-3">{count} {count === 1 ? "artigo" : "artigos"}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Popular */}
      {popular.length > 0 && (
        <section className="max-w-5xl mx-auto px-4 md:px-6 pb-12 md:pb-16">
          <h2 className="font-display text-xl md:text-2xl font-bold mb-6">Mais acessados</h2>
          <div className="rounded-xl bg-surface border border-border overflow-hidden">
            {popular.map((a) => {
              const c = catBySlug.get(a.category_id);
              if (!c) return null;
              return (
                <Link
                  key={a.id}
                  to="/ajuda/$category/$article"
                  params={{ category: c.slug, article: a.slug }}
                  className="flex items-center gap-4 px-5 py-4 hover:bg-surface-2 border-b border-border last:border-0 group"
                >
                  <FileText className="size-4 text-primary shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium group-hover:text-primary transition-colors">{a.title}</p>
                    <p className="text-xs text-muted-foreground">{c.name}</p>
                  </div>
                  <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="max-w-5xl mx-auto px-4 md:px-6 pb-16">
        <div className="rounded-2xl border border-primary/30 bg-primary/5 p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center gap-4 justify-between">
          <div>
            <h3 className="font-display text-lg md:text-xl font-bold">Não encontrou o que precisava?</h3>
            <p className="text-sm text-muted-foreground mt-1">Abra um chamado e fale direto com nosso time.</p>
          </div>
          <Link
            to="/suporte"
            className="btn-glow inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium text-sm"
          >
            <MessageCircle className="size-4" /> Abrir chamado
          </Link>
        </div>
      </section>
    </div>
  );
}
