import { Link } from "@tanstack/react-router";
import { ShoppingCart, User, Search, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { readCart, cartCount } from "@/lib/cart-store";

export function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const update = () => setCount(cartCount(readCart()));
    update();
    window.addEventListener("gl1tch:cart-changed", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("gl1tch:cart-changed", update);
      window.removeEventListener("storage", update);
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center gap-4">
          <Link to="/loja" className="shrink-0">
            <BrandLogo size={34} />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium ml-6">
            <Link to="/loja" className="hover:text-primary transition-colors" activeProps={{ className: "text-primary" }}>
              Loja
            </Link>
            <Link to="/ajuda" className="hover:text-primary transition-colors">
              Ajuda
            </Link>
          </nav>

          <div className="flex-1" />

          <Link
            to="/dashboard"
            className="hidden sm:inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <User className="size-4" /> Minha conta
          </Link>

          <Link
            to="/loja/carrinho"
            className="relative inline-flex items-center justify-center size-10 rounded-lg bg-surface hover:bg-surface-2 transition-colors"
            aria-label="Carrinho"
          >
            <ShoppingCart className="size-5" />
            {count > 0 && (
              <span className="absolute -top-1 -right-1 size-5 bg-primary text-primary-foreground text-[10px] rounded-full flex items-center justify-center font-bold">
                {count > 9 ? "9+" : count}
              </span>
            )}
          </Link>

          <button
            className="md:hidden inline-flex items-center justify-center size-10 rounded-lg bg-surface hover:bg-surface-2"
            onClick={() => setOpen((o) => !o)}
            aria-label="Menu"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>

        {open && (
          <div className="md:hidden border-t border-border bg-background">
            <nav className="container mx-auto px-4 py-3 flex flex-col gap-1">
              <Link to="/loja" className="px-3 py-2 rounded-md hover:bg-surface" onClick={() => setOpen(false)}>
                Loja
              </Link>
              <Link to="/ajuda" className="px-3 py-2 rounded-md hover:bg-surface" onClick={() => setOpen(false)}>
                Central de Ajuda
              </Link>
              <Link to="/dashboard" className="px-3 py-2 rounded-md hover:bg-surface" onClick={() => setOpen(false)}>
                Minha conta
              </Link>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border bg-surface/30 mt-16">
        <div className="container mx-auto px-4 py-10 grid gap-8 md:grid-cols-4 text-sm">
          <div className="md:col-span-2">
            <BrandLogo size={36} />
            <p className="mt-3 text-muted-foreground max-w-md">
              Entrega automática de keys, contas e licenças digitais com garantia. Suporte 24/7
              direto pelo painel.
            </p>
          </div>
          <div>
            <p className="font-display font-semibold mb-3">Loja</p>
            <ul className="space-y-2 text-muted-foreground">
              <li><Link to="/loja" className="hover:text-foreground">Catálogo</Link></li>
              <li><Link to="/loja/carrinho" className="hover:text-foreground">Carrinho</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-display font-semibold mb-3">Suporte</p>
            <ul className="space-y-2 text-muted-foreground">
              <li><Link to="/ajuda" className="hover:text-foreground">Central de Ajuda</Link></li>
              <li><Link to="/dashboard" className="hover:text-foreground">Minha conta</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-border">
          <div className="container mx-auto px-4 py-5 text-xs text-muted-foreground flex flex-wrap gap-2 justify-between">
            <span>© {new Date().getFullYear()} Gl1tch Store. Todos os direitos reservados.</span>
            <span>Pagamentos processados via Mercado Pago</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function priceBRL(value: number): string {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Ícone de busca reexportado p/ uso opcional
export { Search };
