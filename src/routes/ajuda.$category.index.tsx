import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, FileText, ArrowLeft, Rocket, CreditCard, Key, Shield, LifeBuoy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import TextType from "@/components/text-type";

export const Route = createFileRoute("/ajuda/$category/")({
  ssr: false,
  component: CategoryPage,
  notFoundComponent: () => (
    <div className="max-w-3xl mx-auto px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Categoria não encontrada</h1>
      <Link to="/ajuda" className="text-primary text-sm mt-4 inline-block">← Voltar à central</Link>
    </div>
  ),
});

const ICONS: Record<string, typeof Rocket> = { Rocket, CreditCard, Key, Shield, LifeBuoy };

function CategoryPage() {
  const { category } = Route.useParams();

  const { data, isLoading } = useQuery({
    queryKey: ["help-cat", category],
    queryFn: async () => {
      const { data: cat, error: catErr } = await supabase
        .from("help_categories")
        .select("id, slug, name, description, icon")
        .eq("slug", category)
        .eq("is_published", true)
        .maybeSingle();
      if (catErr) throw catErr;
      if (!cat) return null;
      const { data: arts, error: artErr } = await supabase
        .from("help_articles")
        .select("id, slug, title, excerpt, views")
        .eq("category_id", cat.id)
        .eq("is_published", true)
        .order("sort_order");
      if (artErr) throw artErr;
      return { cat, articles: arts ?? [] };
    },
  });

  if (isLoading) {
    return <div className="max-w-3xl mx-auto px-4 py-20 text-muted-foreground text-sm">Carregando…</div>;
  }
  if (!data) throw notFound();

  const Icon = ICONS[data.cat.icon ?? ""] ?? FileText;

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 py-10 md:py-14">
      <Link to="/ajuda" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="size-4" /> Todas as categorias
      </Link>

      <div className="flex items-start gap-4 mb-8">
        <div className="size-12 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center text-primary shrink-0">
          <Icon className="size-6" />
        </div>
        <div>
          <TextType as="h1" className="font-display text-2xl md:text-3xl font-extrabold" text={[data.cat.name]} loop={false} typingSpeed={55} />
          {data.cat.description && <p className="text-muted-foreground mt-1">{data.cat.description}</p>}
        </div>
      </div>

      {data.articles.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          Nenhum artigo nesta categoria ainda.
        </div>
      ) : (
        <div className="rounded-xl bg-surface border border-border overflow-hidden">
          {data.articles.map((a) => (
            <Link
              key={a.id}
              to="/ajuda/$category/$article"
              params={{ category: data.cat.slug, article: a.slug }}
              className="flex items-start gap-4 px-5 py-4 hover:bg-surface-2 border-b border-border last:border-0 group"
            >
              <FileText className="size-4 text-primary mt-1 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-medium group-hover:text-primary transition-colors">{a.title}</p>
                {a.excerpt && <p className="text-sm text-muted-foreground mt-0.5">{a.excerpt}</p>}
              </div>
              <ChevronRight className="size-4 text-muted-foreground self-center group-hover:text-primary transition-colors" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
