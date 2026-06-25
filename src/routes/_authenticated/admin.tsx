import { createFileRoute, Outlet, Link, useNavigate, useRouterState, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  LayoutDashboard, ShoppingBag, Users, Package, KeyRound, FolderTree,
  LifeBuoy, Megaphone, Ticket, Shield, Settings as SettingsIcon, FileText,
  BarChart3, Menu, X, Search, Bell, LogOut, HelpCircle, TrendingUp, ShieldAlert, Activity,
  Pause, RefreshCw, Download, Sparkles,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand-logo";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async ({ context }) => {
    const userId = (context as { user?: { id: string } }).user?.id;
    if (!userId) throw redirect({ to: "/auth" });
    const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
    if (data !== true) throw redirect({ to: "/dashboard" });
  },
  component: AdminLayout,
});

const NAV_GROUPS = [
  { title: "Visão geral", items: [
    { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  ]},
  { title: "Vendas", items: [
    { to: "/admin/pedidos", label: "Pedidos", icon: ShoppingBag },
    { to: "/admin/clientes", label: "Clientes", icon: Users },
  ]},
  { title: "Produtos", items: [
    { to: "/admin/produtos", label: "Produtos", icon: Package },
    { to: "/admin/keys", label: "Estoque de Keys", icon: KeyRound },
    { to: "/admin/categorias", label: "Categorias", icon: FolderTree },
    { to: "/admin/reposicao", label: "Reposição", icon: TrendingUp },
    { to: "/admin/ferias", label: "Modo Férias", icon: Pause },
    { to: "/admin/trocas", label: "Trocas de keys", icon: RefreshCw },
    { to: "/admin/contas", label: "Saúde das contas", icon: Activity },
  ]},
  { title: "Operações", items: [
    { to: "/admin/suporte", label: "Suporte", icon: LifeBuoy },
    { to: "/admin/anuncios", label: "Anúncios", icon: Megaphone },
    { to: "/admin/cupons", label: "Cupons", icon: Ticket },
    { to: "/admin/ajuda", label: "Central de Ajuda", icon: HelpCircle },
    { to: "/admin/blacklist", label: "Blacklist", icon: ShieldAlert },
    { to: "/admin/engajamento", label: "Engajamento", icon: Sparkles },
    { to: "/admin/referrals", label: "Indicações", icon: Users },
  ]},
  { title: "Sistema", items: [
    { to: "/admin/administradores", label: "Administradores", icon: Shield },
    { to: "/admin/configuracoes", label: "Configurações", icon: SettingsIcon },
    { to: "/admin/logs", label: "Logs do Sistema", icon: FileText },
    { to: "/admin/exportar", label: "Exportar / Relatório", icon: Download },
  ]},
] as const;

function AdminLayout() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: openTickets = 0 } = useQuery({
    queryKey: ["admin-open-tickets-count"],
    queryFn: async () => {
      const { count } = await supabase
        .from("support_tickets")
        .select("*", { count: "exact", head: true })
        .eq("status", "open");
      return count ?? 0;
    },
    refetchInterval: 60_000,
  });

  // Realtime alerts on new orders / tickets
  useEffect(() => {
    const ch = supabase
      .channel(`admin-alerts-${user.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders" }, (p) => {
        const o = p.new as { order_code: string; product_name: string };
        toast.success(`🛍️ Novo pedido ${o.order_code}`, {
          description: o.product_name,
          action: { label: "Ver", onClick: () => navigate({ to: "/admin/pedidos" }) },
        });
        qc.invalidateQueries({ queryKey: ["admin-orders"] });
        qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders" }, (p) => {
        const oldRow = p.old as { status?: string } | null;
        const n = p.new as { id: string; order_code: string; status: string };
        qc.invalidateQueries({ queryKey: ["admin-orders"] });
        qc.invalidateQueries({ queryKey: ["admin-order", n.id] });
        qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
        if (oldRow?.status && oldRow.status !== n.status) {
          toast.info(`📦 Pedido ${n.order_code} → ${n.status}`);
        }
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "support_tickets" }, (p) => {
        const t = p.new as { ticket_code: string };
        toast.error(`🎫 Novo ticket ${t.ticket_code}`, {
          action: { label: "Ver", onClick: () => navigate({ to: "/admin/suporte" }) },
        });
        qc.invalidateQueries({ queryKey: ["admin-tickets"] });
        qc.invalidateQueries({ queryKey: ["admin-open-tickets-count"] });
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "support_tickets" }, (p) => {
        const oldRow = p.old as { status?: string; priority?: string } | null;
        const n = p.new as { id: string; ticket_code: string; status: string; priority: string };
        qc.invalidateQueries({ queryKey: ["admin-tickets"] });
        qc.invalidateQueries({ queryKey: ["admin-ticket", n.id] });
        qc.invalidateQueries({ queryKey: ["admin-open-tickets-count"] });
        if (oldRow?.status && oldRow.status !== n.status) {
          toast.info(`🎫 ${n.ticket_code} → ${n.status}`);
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user.id, navigate, qc]);

  async function logout() {
    await supabase.auth.signOut();
    navigate({ to: "/auth" });
  }

  return (
    <div className="min-h-screen flex bg-background -m-4 md:-m-8">
      {/* Sidebar desktop */}
      <aside className="hidden lg:flex flex-col w-60 border-r border-border bg-sidebar fixed inset-y-0 left-0 z-30">
        <SidebarBody pathname={pathname} openTickets={openTickets} onLogout={logout} />
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <aside className="absolute inset-y-0 left-0 w-72 bg-sidebar border-r border-border flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-end p-2">
              <Button variant="ghost" size="icon" onClick={() => setOpen(false)}><X className="size-5" /></Button>
            </div>
            <SidebarBody pathname={pathname} openTickets={openTickets} onLogout={logout} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 lg:ml-60 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-20 h-16 border-b border-border bg-background/80 backdrop-blur flex items-center gap-4 px-4 md:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)}><Menu className="size-5" /></Button>
          <div className="flex-1 max-w-md relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
            <input
              placeholder="Buscar pedidos, clientes, produtos…"
              className="w-full pl-10 pr-3 h-10 bg-surface border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
            />
          </div>
          <Link to="/admin/suporte" className="relative">
            <Button variant="ghost" size="icon"><Bell className="size-5" /></Button>
            {openTickets > 0 && (
              <span className="absolute -top-1 -right-1 size-5 bg-destructive text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                {openTickets > 9 ? "9+" : openTickets}
              </span>
            )}
          </Link>
          <div className="size-9 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-primary font-semibold text-sm">
            {(user.email ?? "A").charAt(0).toUpperCase()}
          </div>
        </header>
        <main className="flex-1 p-4 md:p-8 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function SidebarBody({
  pathname, openTickets, onLogout, onNavigate,
}: { pathname: string; openTickets: number; onLogout: () => void; onNavigate?: () => void }) {
  return (
    <>
      <div className="p-5 border-b border-sidebar-border">
        <Link to="/admin/dashboard" onClick={onNavigate} className="inline-flex items-center">
          <BrandLogo size={36} showAdmin />
        </Link>
      </div>
      <nav className="flex-1 overflow-y-auto p-3 space-y-5">
        {NAV_GROUPS.map((g) => (
          <div key={g.title}>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground/70 px-3 py-1.5 font-semibold">{g.title}</p>
            <div className="space-y-0.5">
              {g.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.to || pathname.startsWith(item.to + "/");
                const showBadge = item.to === "/admin/suporte" && openTickets > 0;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={onNavigate}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all relative ${
                      active
                        ? "bg-primary/15 text-foreground font-medium"
                        : "text-muted-foreground hover:text-foreground hover:bg-sidebar-accent"
                    }`}
                  >
                    {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-primary" />}
                    <Icon className="size-4" />
                    <span className="flex-1">{item.label}</span>
                    {showBadge && <span className="text-[10px] bg-destructive text-white rounded-full px-1.5 py-0.5 font-bold">{openTickets}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="p-3 border-t border-sidebar-border space-y-1">
        <Link to="/dashboard" onClick={onNavigate} className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-sidebar-accent">
          <Users className="size-4" /> Área do cliente
        </Link>
        <button onClick={onLogout} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-destructive hover:bg-destructive/10">
          <LogOut className="size-4" /> Sair
        </button>
      </div>
    </>
  );
}
