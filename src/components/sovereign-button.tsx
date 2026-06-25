import { ArrowRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface SovereignButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  label?: string;
}

/**
 * Sovereign Button — botão premium com feixe rotativo, pontos animados
 * e seta que avança no hover. Usa tokens do design system (primary).
 */
export function SovereignButton({
  loading = false,
  label = "Entrar",
  className,
  disabled,
  ...rest
}: SovereignButtonProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cn(
        "group relative w-full h-12 rounded-xl overflow-hidden",
        "bg-black text-white font-semibold tracking-wide",
        "border border-white/10 shadow-[0_8px_30px_-8px_var(--primary)]",
        "transition-transform duration-200 active:scale-[0.98]",
        "disabled:opacity-60 disabled:cursor-not-allowed",
        className,
      )}
    >
      {/* Feixe rotativo conic */}
      <span
        aria-hidden
        className="absolute -inset-[2px] rounded-xl opacity-70 group-hover:opacity-100 transition-opacity"
        style={{
          background:
            "conic-gradient(from 0deg, transparent 0deg, var(--primary) 60deg, transparent 120deg, transparent 240deg, var(--primary-glow) 300deg, transparent 360deg)",
          animation: "sov-beam-spin 4s linear infinite",
        }}
      />
      {/* Máscara interna preta */}
      <span aria-hidden className="absolute inset-[1.5px] rounded-[10px] bg-black" />

      {/* Pontos animados */}
      <span
        aria-hidden
        className="absolute inset-[1.5px] rounded-[10px] opacity-30 group-hover:opacity-50 transition-opacity"
        style={{
          backgroundImage:
            "radial-gradient(circle, color-mix(in oklab, var(--primary) 80%, transparent) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
          animation: "sov-dots-move 6s linear infinite",
        }}
      />

      {/* Conteúdo */}
      <span className="relative z-10 flex items-center justify-center gap-2">
        {loading ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <>
            <span>{label}</span>
            <ArrowRight className="size-4 group-hover:[animation:sov-arrow_0.8s_ease-in-out_infinite]" />
          </>
        )}
      </span>

      <style>{`
        @keyframes sov-beam-spin { from { transform: rotate(0deg);} to { transform: rotate(360deg);} }
        @keyframes sov-dots-move { 0% { background-position: 0 0;} 100% { background-position: 24px 24px;} }
        @keyframes sov-arrow { 0%,100% { transform: translateX(0);} 50% { transform: translateX(6px);} }
      `}</style>
    </button>
  );
}
