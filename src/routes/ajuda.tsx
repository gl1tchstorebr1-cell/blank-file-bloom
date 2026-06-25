import { createFileRoute, Outlet, Link } from "@tanstack/react-router";
import { LifeBuoy, ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";

export const Route = createFileRoute("/ajuda")({
  ssr: false,
  component: HelpLayout,
});

function HelpLayout() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
        <div className="max-w-5xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <Link to="/ajuda" className="flex items-center gap-2 font-display text-xl font-extrabold">
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary/15 border border-primary/30 text-primary">
              <LifeBuoy className="size-4" />
            </span>
            GL<span className="text-primary">1</span>TCH
            <span className="text-muted-foreground font-normal text-sm hidden sm:inline">/ Central de Ajuda</span>
          </Link>
          <Link
            to="/dashboard"
            className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="size-4" /> Área do cliente
          </Link>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
        © Gl1tch Store — Central de Ajuda
      </footer>
    </div>
  );
}
