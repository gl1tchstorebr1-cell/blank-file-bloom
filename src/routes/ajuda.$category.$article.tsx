import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { ArrowLeft, Calendar, Eye, MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import TextType from "@/components/text-type";

export const Route = createFileRoute("/ajuda/$category/$article")({
  ssr: false,
  component: ArticlePage,
  notFoundComponent: () => (
    <div className="max-w-3xl mx-auto px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Artigo não encontrado</h1>
      <Link to="/ajuda" className="text-primary text-sm mt-4 inline-block">← Voltar à central</Link>
    </div>
  ),
});

function ArticlePage() {
  const { category, article } = Route.useParams();

  const { data, isLoading } = useQuery({
    queryKey: ["help-article", category, article],
    queryFn: async () => {
      const { data: cat } = await supabase
        .from("help_categories")
        .select("id, slug, name")
        .eq("slug", category)
        .maybeSingle();
      if (!cat) return null;
      const { data: art, error } = await supabase
        .from("help_articles")
        .select("id, slug, title, excerpt, content, views, updated_at")
        .eq("category_id", cat.id)
        .eq("slug", article)
        .eq("is_published", true)
        .maybeSingle();
      if (error) throw error;
      if (!art) return null;
      return { cat, art };
    },
  });

  // Increment view count (best-effort, fire-and-forget)
  useEffect(() => {
    if (!data?.art?.id) return;
    supabase
      .from("help_articles")
      .update({ views: (data.art.views ?? 0) + 1 })
      .eq("id", data.art.id)
      .then(() => {});
  }, [data?.art?.id]);

  if (isLoading) {
    return <div className="max-w-3xl mx-auto px-4 py-20 text-muted-foreground text-sm">Carregando…</div>;
  }
  if (!data) throw notFound();

  const { cat, art } = data;

  return (
    <article className="max-w-3xl mx-auto px-4 md:px-6 py-10 md:py-14">
      <nav className="text-sm text-muted-foreground flex items-center gap-2 mb-6 flex-wrap">
        <Link to="/ajuda" className="hover:text-foreground">Central</Link>
        <span>/</span>
        <Link to="/ajuda/$category" params={{ category: cat.slug }} className="hover:text-foreground">{cat.name}</Link>
      </nav>

      <TextType as="h1" className="font-display text-3xl md:text-4xl font-extrabold tracking-tight" text={[art.title]} loop={false} typingSpeed={50} />
      {art.excerpt && <p className="mt-3 text-lg text-muted-foreground">{art.excerpt}</p>}

      <div className="mt-5 flex items-center gap-4 text-xs text-muted-foreground border-b border-border pb-6">
        <span className="inline-flex items-center gap-1.5"><Calendar className="size-3.5" /> Atualizado em {new Date(art.updated_at).toLocaleDateString("pt-BR")}</span>
        <span className="inline-flex items-center gap-1.5"><Eye className="size-3.5" /> {art.views} visualizações</span>
      </div>

      <div className="prose-help mt-8 leading-relaxed text-foreground/90 whitespace-pre-wrap">
        {renderMarkdown(art.content)}
      </div>

      <div className="mt-12 rounded-2xl border border-primary/30 bg-primary/5 p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between">
        <div>
          <h3 className="font-display font-bold">Esse artigo resolveu sua dúvida?</h3>
          <p className="text-sm text-muted-foreground mt-1">Se não, abra um chamado e nosso time te ajuda em minutos.</p>
        </div>
        <Link to="/suporte" className="btn-glow inline-flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm shrink-0">
          <MessageCircle className="size-4" /> Abrir chamado
        </Link>
      </div>

      <div className="mt-8">
        <Link to="/ajuda/$category" params={{ category: cat.slug }} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Voltar para {cat.name}
        </Link>
      </div>
    </article>
  );
}

// Very small markdown-ish renderer: bold **text** + paragraphs
function renderMarkdown(content: string) {
  const parts = content.split(/\n\n+/);
  return parts.map((p, i) => (
    <p key={i} className="mb-4">
      {p.split(/(\*\*[^*]+\*\*)/g).map((seg, j) =>
        seg.startsWith("**") && seg.endsWith("**") ? (
          <strong key={j} className="text-foreground font-semibold">{seg.slice(2, -2)}</strong>
        ) : (
          <span key={j}>{seg}</span>
        ),
      )}
    </p>
  ));
}
