import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Users, Gift, TrendingUp } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/referrals")({
  component: AdminReferralsPage,
});

type ReferralRow = {
  id: string;
  referrer_id: string;
  referred_id: string;
  status: string;
  reward_points: number;
  created_at: string;
  converted_at: string | null;
};

function AdminReferralsPage() {
  const { data: referrals = [], isLoading } = useQuery({
    queryKey: ["admin-referrals"],
    queryFn: async () => {
      const { data, error } = await (supabase as unknown as {
        from: (t: string) => {
          select: (s: string) => {
            order: (c: string, o: { ascending: boolean }) => Promise<{ data: ReferralRow[] | null; error: Error | null }>;
          };
        };
      })
        .from("referrals")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const total = referrals.length;
  const converted = referrals.filter((r) => r.status !== "pending").length;
  const points = referrals.reduce((acc, r) => acc + (r.reward_points || 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-display font-bold">Indicações</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Programa de referência: quem indica ganha pontos quando o indicado compra.
        </p>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        <Stat icon={Users} label="Indicações totais" value={total} />
        <Stat icon={TrendingUp} label="Convertidas" value={converted} />
        <Stat icon={Gift} label="Pontos distribuídos" value={points} />
      </div>

      <section className="glass-card rounded-xl overflow-hidden">
        <div className="p-4 border-b border-border">
          <h2 className="font-display font-semibold">Histórico</h2>
        </div>
        {isLoading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">Carregando…</div>
        ) : referrals.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">Nenhuma indicação registrada.</div>
        ) : (
          <div className="divide-y divide-border">
            {referrals.map((r) => (
              <div key={r.id} className="p-4 flex items-center justify-between text-sm">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-muted-foreground truncate">
                    {r.referrer_id.slice(0, 8)} → {r.referred_id.slice(0, 8)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {new Date(r.created_at).toLocaleDateString("pt-BR")}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs px-2 py-1 rounded-md bg-surface-2 capitalize">{r.status}</span>
                  <span className="text-xs font-medium">{r.reward_points} pts</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: number }) {
  return (
    <div className="glass-card rounded-xl p-4 flex items-center gap-3">
      <div className="size-10 rounded-lg bg-primary/10 grid place-items-center text-primary">
        <Icon className="size-5" />
      </div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-xl font-display font-bold">{value}</p>
      </div>
    </div>
  );
}
