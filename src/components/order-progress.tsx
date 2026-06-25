import { Check, Clock, Package, Truck } from "lucide-react";

type Step = { key: string; label: string; icon: typeof Check };

const STEPS: Step[] = [
  { key: "pending", label: "Pagamento recebido", icon: Check },
  { key: "processing", label: "Processando", icon: Clock },
  { key: "delivered", label: "Key entregue", icon: Package },
];

/**
 * Visual de progresso da entrega de um pedido.
 * Status → etapa atingida:
 *   pending → 1
 *   processing/in_review → 2
 *   completed/delivered → 3
 *   cancelled/refunded → exibe estado de erro
 */
export function OrderProgress({ status, deliveryType = "auto" }: { status: string; deliveryType?: string }) {
  const isCancelled = status === "cancelled" || status === "refunded";
  const stepIndex =
    status === "completed" || status === "delivered" ? 2
    : status === "processing" || status === "in_review" ? 1
    : 0;

  if (isCancelled) {
    return (
      <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
        Pedido {status === "refunded" ? "reembolsado" : "cancelado"}
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-surface-2/50 p-3">
      <div className="flex items-center justify-between gap-2">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          const done = i <= stepIndex;
          const current = i === stepIndex && stepIndex < 2;
          return (
            <div key={s.key} className="flex-1 flex flex-col items-center gap-1 relative">
              <div
                className={`size-7 rounded-full flex items-center justify-center border-2 transition-colors ${
                  done
                    ? "bg-success/20 border-success text-success"
                    : "bg-surface-2 border-border text-muted-foreground"
                } ${current ? "animate-pulse" : ""}`}
              >
                <Icon className="size-3.5" />
              </div>
              <span className={`text-[10px] text-center leading-tight ${done ? "text-foreground" : "text-muted-foreground"}`}>
                {s.label}
              </span>
              {i < STEPS.length - 1 && (
                <div
                  className={`absolute top-3.5 left-1/2 w-full h-0.5 ${i < stepIndex ? "bg-success" : "bg-border"}`}
                  style={{ zIndex: -1 }}
                />
              )}
            </div>
          );
        })}
      </div>
      {stepIndex < 2 && deliveryType === "manual" && (
        <p className="text-[11px] text-muted-foreground text-center mt-2 flex items-center justify-center gap-1">
          <Truck className="size-3" /> Aguardando envio pelo suporte (até 24h)
        </p>
      )}
    </div>
  );
}
