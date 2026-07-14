import { createFileRoute, Outlet, redirect, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Home, Package, KeyRound, LifeBuoy, Settings, LogOut, Menu, X, HelpCircle, Clock } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand-logo";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/auth" });
    return { user: data.session.user };
  },
  component: AuthLayout,
});

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: Home },
  { to: "/pedidos", label: "Meus Pedidos", icon: Package },
  { to: "/keys", label: "Minhas Keys", icon: KeyRound },
  { to: "/timeline", label: "Linha do Tempo", icon: Clock },
  { to: "/suporte", label: "Suporte", icon: LifeBuoy },
  { to: "/ajuda", label: "Central de Ajuda", icon: HelpCircle },
  { to: "/configuracoes", label: "Configurações", icon: Settings },
] as const;

function AuthLayout() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState<string>("");

  const qc = useQueryClient();

  useEffect(() => {
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle().then(({ data }) => {
      setFullName(data?.full_name || user.email?.split("@")[0] || "Cliente");
    });
  }, [user]);

  useEffect(() => {
    const channel = supabase
      .channel(`global-ticket-msgs-${user.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "ticket_messages", filter: "sender=eq.support" },
        (payload) => {
          const msg = payload.new as { ticket_id: string; content: string };
          toast.success("Nova resposta do suporte", {
            description: msg.content.length > 80 ? `${msg.content.slice(0, 80)}…` : msg.content,
            action: {
              label: "Ver",
              onClick: () => navigate({ to: "/suporte" }),
            },
          });
          qc.invalidateQueries({ queryKey: ["ticket-msgs", msg.ticket_id] });
          qc.invalidateQueries({ queryKey: ["tickets", user.id] });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user.id, qc, navigate]);

  async function logout() {
    await supabase.auth.signOut();
    navigate({ to: "/auth" });
  }

  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar desktop */}
      <aside className="hidden md:flex flex-col w-60 border-r border-border bg-sidebar fixed inset-y-0 left-0 z-30">
        <SidebarContent user={user} fullName={fullName} pathname={pathname} onLogout={logout} />
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="md:hidden fixed inset-0 z-40 bg-black/60" onClick={() => setOpen(false)}>
          <aside className="absolute inset-y-0 left-0 w-64 bg-sidebar border-r border-border" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-end p-2">
              <Button variant="ghost" size="icon" onClick={() => setOpen(false)}><X className="size-5" /></Button>
            </div>
            <SidebarContent user={user} fullName={fullName} pathname={pathname} onLogout={logout} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 md:ml-60 pb-20 md:pb-0">
        <header className="md:hidden sticky top-0 z-20 flex items-center justify-between p-4 border-b border-border bg-background/80 backdrop-blur">
          <Button variant="ghost" size="icon" onClick={() => setOpen(true)}><Menu className="size-5" /></Button>
          <BrandLogo size={32} />
          <div className="w-9" />
        </header>
        <main className="p-4 md:p-8 max-w-7xl mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom nav — 4 principais + "Mais" abre o drawer.
          Mantém alvo de toque ≥ 44px e rótulos legíveis em telas ≥ 320px. */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-sidebar border-t border-border grid grid-cols-5 pb-[env(safe-area-inset-bottom)]">
        {NAV.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const active = pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`relative flex flex-col items-center justify-center min-h-11 py-2 text-[11px] leading-none ${active ? "text-primary" : "text-muted-foreground"}`}
            >
              <Icon className="size-5 mb-1 shrink-0" />
              <span className="truncate max-w-full px-1">{item.label.split(" ")[0]}</span>
              {active && <span className="absolute top-1 right-1/2 translate-x-1/2 size-1 rounded-full bg-primary" />}
            </Link>
          );
        })}
        <button
          onClick={() => setOpen(true)}
          className="flex flex-col items-center justify-center min-h-11 py-2 text-[11px] leading-none text-muted-foreground"
          aria-label="Mais opções"
        >
          <Menu className="size-5 mb-1 shrink-0" />
          <span>Mais</span>
        </button>
      </nav>

    </div>
  );
}

function SidebarContent({
  user,
  fullName,
  pathname,
  onLogout,
  onNavigate,
}: {
  user: { id: string; email?: string };
  fullName: string;
  pathname: string;
  onLogout: () => void;
  onNavigate?: () => void;
}) {
  return (
    <>
      <div className="p-6 border-b border-sidebar-border">
        <BrandLogo size={44} />
      </div>
      <div className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-primary font-semibold">
            {fullName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate">{fullName}</p>
            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
          </div>
        </div>
      </div>
      <div className="flex-1 p-3 space-y-1">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground px-3 py-2">Menu</p>
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                active
                  ? "bg-primary/15 text-primary border border-primary/20"
                  : "text-muted-foreground hover:text-foreground hover:bg-sidebar-accent"
              }`}
            >
              <Icon className="size-4" />
              {item.label}
            </Link>
          );
        })}
      </div>
      <div className="p-3 border-t border-sidebar-border">
        <button onClick={onLogout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-destructive hover:bg-destructive/10 transition-colors">
          <LogOut className="size-4" /> Sair
        </button>
      </div>
    </>
  );
}
