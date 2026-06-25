import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, type ReactNode } from "react";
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

      <div className="mt-8 text-foreground/90 leading-relaxed">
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

// Inline formatting: **bold**, `code`
function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((seg, j) => {
    if (seg.startsWith("**") && seg.endsWith("**"))
      return <strong key={j} className="text-foreground font-semibold">{seg.slice(2, -2)}</strong>;
    if (seg.startsWith("`") && seg.endsWith("`"))
      return <code key={j} className="px-1.5 py-0.5 rounded bg-surface-2 border border-border font-mono text-[0.85em] text-primary">{seg.slice(1, -1)}</code>;
    return <span key={j}>{seg}</span>;
  });
}

// Markdown-ish renderer: # ## ###, - lists, 1. lists, > quotes, ---, **bold**, `code`
function renderMarkdown(content: string) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const out: React.ReactNode[] = [];
  let i = 0;
  let key = 0;
  const k = () => `b-${key++}`;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) { i++; continue; }

    if (trimmed === "---") {
      out.push(<hr key={k()} className="my-8 border-border" />);
      i++; continue;
    }

    if (trimmed.startsWith("### ")) {
      out.push(<h3 key={k()} className="font-display text-lg md:text-xl font-bold mt-8 mb-3 text-foreground">{renderInline(trimmed.slice(4))}</h3>);
      i++; continue;
    }
    if (trimmed.startsWith("## ")) {
      out.push(<h2 key={k()} className="font-display text-xl md:text-2xl font-extrabold mt-10 mb-4 text-foreground border-b border-border pb-2">{renderInline(trimmed.slice(3))}</h2>);
      i++; continue;
    }
    if (trimmed.startsWith("# ")) {
      out.push(<h2 key={k()} className="font-display text-2xl md:text-3xl font-extrabold mt-10 mb-4 text-primary">{renderInline(trimmed.slice(2))}</h2>);
      i++; continue;
    }

    if (trimmed.startsWith("> ")) {
      const buf: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        buf.push(lines[i].trim().slice(2));
        i++;
      }
      out.push(
        <blockquote key={k()} className="my-5 border-l-4 border-primary/60 bg-primary/5 rounded-r-lg px-4 py-3 text-foreground/90">
          {buf.map((b, j) => <p key={j} className={j > 0 ? "mt-2" : ""}>{renderInline(b)}</p>)}
        </blockquote>,
      );
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i++;
      }
      out.push(
        <ul key={k()} className="my-4 space-y-2 pl-1">
          {items.map((it, j) => (
            <li key={j} className="flex gap-3">
              <span className="mt-2 size-1.5 rounded-full bg-primary shrink-0" />
              <span className="flex-1">{renderInline(it)}</span>
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      out.push(
        <ol key={k()} className="my-4 space-y-2 list-decimal pl-6 marker:text-primary marker:font-bold">
          {items.map((it, j) => <li key={j} className="pl-1">{renderInline(it)}</li>)}
        </ol>,
      );
      continue;
    }

    // Paragraph (join consecutive non-empty, non-special lines)
    const buf: string[] = [line];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,3}\s|[-*]\s|\d+\.\s|>\s|---)/.test(lines[i].trim())
    ) {
      buf.push(lines[i]);
      i++;
    }
    out.push(<p key={k()} className="mb-4 leading-7">{renderInline(buf.join(" "))}</p>);
  }

  return out;
}
