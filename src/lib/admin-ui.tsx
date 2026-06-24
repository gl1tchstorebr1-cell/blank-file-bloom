import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AdminCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl bg-surface border border-border ${className}`}>{children}</div>;
}

export function KpiCard({
  icon, label, value, sub, tone = "primary",
}: {
  icon: ReactNode; label: string; value: ReactNode; sub?: ReactNode;
  tone?: "primary" | "success" | "warning" | "destructive" | "info";
}) {
  const tones: Record<string, string> = {
    primary: "bg-primary/15 text-primary border-primary/25",
    success: "bg-success/15 text-success border-success/25",
    warning: "bg-warning/15 text-warning border-warning/25",
    destructive: "bg-destructive/15 text-destructive border-destructive/25",
    info: "bg-blue-500/15 text-blue-400 border-blue-500/25",
  };
  return (
    <AdminCard className="p-5">
      <div className={`size-10 rounded-lg border flex items-center justify-center ${tones[tone]} mb-3`}>{icon}</div>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">{label}</p>
      <p className="font-mono text-3xl font-bold mt-1">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </AdminCard>
  );
}

export function Badge({ tone = "muted", children }: { tone?: "success" | "warning" | "destructive" | "primary" | "info" | "muted"; children: ReactNode }) {
  const tones: Record<string, string> = {
    success: "bg-success/15 text-success border-success/25",
    warning: "bg-warning/15 text-warning border-warning/25",
    destructive: "bg-destructive/15 text-destructive border-destructive/25",
    primary: "bg-primary/15 text-primary border-primary/30",
    info: "bg-blue-500/15 text-blue-400 border-blue-500/25",
    muted: "bg-muted text-muted-foreground border-border",
  };
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded border ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { tone: "success" | "warning" | "destructive" | "info" | "muted" | "primary"; label: string }> = {
    pending: { tone: "warning", label: "Pendente" },
    completed: { tone: "success", label: "Concluído" },
    cancelled: { tone: "destructive", label: "Cancelado" },
    refunded: { tone: "info", label: "Reembolsado" },
    open: { tone: "warning", label: "Aberto" },
    in_review: { tone: "info", label: "Em análise" },
    resolved: { tone: "success", label: "Resolvido" },
    closed: { tone: "muted", label: "Fechado" },
    available: { tone: "success", label: "Disponível" },
    delivered: { tone: "info", label: "Entregue" },
    invalid: { tone: "destructive", label: "Inválida" },
    reserved: { tone: "muted", label: "Reservada" },
  };
  const m = map[status] ?? { tone: "muted" as const, label: status };
  return <Badge tone={m.tone}>{m.label}</Badge>;
}

export function PageHeader({
  title, subtitle, actions,
}: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className="flex items-end justify-between flex-wrap gap-4 mb-6">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex gap-2 flex-wrap">{actions}</div>}
    </header>
  );
}

export function Modal({ title, children, onClose, size = "md" }: { title: string; children: ReactNode; onClose: () => void; size?: "sm" | "md" | "lg" | "xl" }) {
  const sizes = { sm: "max-w-sm", md: "max-w-xl", lg: "max-w-2xl", xl: "max-w-4xl" };
  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div
        className={`bg-surface border border-border rounded-2xl w-full ${sizes[size]} max-h-[90vh] overflow-y-auto`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-surface z-10">
          <h3 className="font-display font-bold">{title}</h3>
          <Button size="icon" variant="ghost" onClick={onClose}><X className="size-4" /></Button>
        </div>
        <div className="p-5 space-y-4">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="text-xs text-muted-foreground mb-1.5 block font-medium">{label}</span>
      {children}
      {hint && <span className="text-[10px] text-muted-foreground/70 mt-1 block">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "w-full bg-input border border-border rounded-md px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 transition-shadow";

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-border p-12 text-center">
      {icon && <div className="inline-flex size-12 rounded-xl bg-surface-2 items-center justify-center text-muted-foreground mb-4">{icon}</div>}
      <h3 className="font-display font-bold">{title}</h3>
      {description && <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
