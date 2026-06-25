import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, Star, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { submitReview } from "@/lib/customer-ops.functions";

/** Botão que abre um modal com o tutorial markdown do produto. */
export function TutorialButton({ productName }: { productName: string }) {
  const [open, setOpen] = useState(false);

  const { data: tutorial } = useQuery({
    enabled: open,
    queryKey: ["tutorial", productName],
    queryFn: async () => {
      const { data } = await supabase
        .from("products").select("tutorial_md").eq("name", productName).maybeSingle();
      return data?.tutorial_md ?? null;
    },
  });

  return (
    <>
      <Button size="sm" variant="outline" className="w-full" onClick={() => setOpen(true)}>
        <BookOpen className="size-3 mr-1" /> Como usar
      </Button>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-card border border-border rounded-xl max-w-lg w-full max-h-[80vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-semibold">Como usar: {productName}</h3>
              <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
            </div>
            {tutorial ? (
              <div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap text-sm leading-relaxed">{tutorial}</div>
            ) : (
              <p className="text-sm text-muted-foreground">Nenhum guia disponível ainda. Em caso de dúvida, abra um chamado no suporte.</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/** Card que pergunta a avaliação do cliente para um pedido concluído. */
export function ReviewPrompt({ orderId, productId, productName, onDone }: { orderId: string; productId: string; productName: string; onDone?: () => void }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = useServerFn(submitReview);

  async function send() {
    if (!rating) return;
    setSaving(true);
    try {
      await submit({ data: { orderId, productId, rating, comment: comment || undefined } });
      toast.success("Obrigado pela avaliação!");
      onDone?.();
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setSaving(false); }
  }

  return (
    <div className="glass-card rounded-xl p-4 border-primary/30">
      <p className="text-sm font-medium mb-2">Como foi sua experiência com {productName}?</p>
      <div className="flex gap-1 mb-3">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            onClick={() => setRating(n)}
            className="transition-transform hover:scale-110"
            aria-label={`${n} estrela${n > 1 ? "s" : ""}`}
          >
            <Star className={`size-6 ${(hover || rating) >= n ? "fill-warning text-warning" : "text-muted-foreground"}`} />
          </button>
        ))}
      </div>
      {rating > 0 && (
        <>
          <textarea
            placeholder="Comentário (opcional)"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="w-full text-sm rounded-lg border border-border bg-background p-2 mb-2 min-h-[60px]"
            maxLength={500}
          />
          <Button size="sm" onClick={send} disabled={saving} className="w-full btn-glow">
            {saving ? "Enviando…" : "Enviar avaliação"}
          </Button>
        </>
      )}
    </div>
  );
}
