import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye, EyeOff, Loader2, Lock, Mail, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { BrandLogo } from "@/components/brand-logo";
import { SovereignButton } from "@/components/sovereign-button";

export const Route = createFileRoute("/auth")({
  ssr: false,
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);

  // login state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPwd, setLoginPwd] = useState("");

  // signup state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [signEmail, setSignEmail] = useState("");
  const [signPwd, setSignPwd] = useState("");
  const [signPwd2, setSignPwd2] = useState("");
  const [agree, setAgree] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard" });
    });
  }, [navigate]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email: loginEmail, password: loginPwd });
    if (error) {
      setLoading(false);
      return toast.error(error.message);
    }
    let isAdmin = false;
    if (data.user) {
      const { data: roleRow } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id)
        .eq("role", "admin")
        .maybeSingle();
      isAdmin = !!roleRow;
    }
    setLoading(false);
    toast.success("Bem-vindo de volta!");
    navigate({ to: isAdmin ? "/admin/dashboard" : "/dashboard" });
  }


  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    const fName = firstName.trim();
    const lName = lastName.trim();
    if (!fName || !lName) return toast.error("Informe nome e sobrenome");
    if (signPwd !== signPwd2) return toast.error("As senhas não coincidem");
    if (!agree) return toast.error("Aceite os termos para continuar");
    setLoading(true);
    const fullName = `${fName} ${lName}`;
    const { data, error } = await supabase.auth.signUp({
      email: signEmail,
      password: signPwd,
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: fullName, first_name: fName, last_name: lName },
      },
    });
    if (!error && data.user) {
      await supabase.from("profiles").upsert({ id: data.user.id, full_name: fullName });
    }
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Conta criada! Verifique seu email.");
  }

  async function handleGoogle() {
    setLoading(true);
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (result.error) {
      setLoading(false);
      return toast.error("Erro ao entrar com Google");
    }
    if (result.redirected) return;
    navigate({ to: "/dashboard" });
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "var(--gradient-hero)" }}>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex justify-center">
            <BrandLogo size={88} />
          </div>
          <p className="mt-2 text-sm text-muted-foreground">Acesse sua área do cliente</p>
        </div>

        <div className="glass-card rounded-xl p-6 shadow-2xl">
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid grid-cols-2 w-full bg-surface-2">
              <TabsTrigger value="login">Entrar</TabsTrigger>
              <TabsTrigger value="signup">Criar conta</TabsTrigger>
            </TabsList>

            <TabsContent value="login" className="mt-6 space-y-4">
              <form onSubmit={handleLogin} className="space-y-4">
                <Field icon={<Mail className="size-4" />} label="Email">
                  <Input type="email" required value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="voce@email.com" className="pl-9" />
                </Field>
                <Field icon={<Lock className="size-4" />} label="Senha">
                  <Input
                    type={showPwd ? "text" : "password"}
                    required
                    value={loginPwd}
                    onChange={(e) => setLoginPwd(e.target.value)}
                    placeholder="••••••••"
                    className="pl-9 pr-9"
                  />
                  <button type="button" onClick={() => setShowPwd((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </Field>
                <SovereignButton type="submit" loading={loading} label="Entrar" />
              </form>

              <Divider />

              <Button type="button" variant="outline" onClick={handleGoogle} disabled={loading} className="w-full bg-white text-black hover:bg-white/90 hover:text-black">
                <GoogleIcon /> Continuar com Google
              </Button>
            </TabsContent>

            <TabsContent value="signup" className="mt-6 space-y-4">
              <form onSubmit={handleSignup} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <Field icon={<UserIcon className="size-4" />} label="Nome">
                    <Input required value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="João" className="pl-9" />
                  </Field>
                  <Field icon={<UserIcon className="size-4" />} label="Sobrenome">
                    <Input required value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Silva" className="pl-9" />
                  </Field>
                </div>
                <Field icon={<Mail className="size-4" />} label="Email">
                  <Input type="email" required value={signEmail} onChange={(e) => setSignEmail(e.target.value)} placeholder="voce@email.com" className="pl-9" />
                </Field>
                <Field icon={<Lock className="size-4" />} label="Senha">
                  <Input type="password" required minLength={6} value={signPwd} onChange={(e) => setSignPwd(e.target.value)} placeholder="Mínimo 6 caracteres" className="pl-9" />
                </Field>
                <Field icon={<Lock className="size-4" />} label="Confirmar senha">
                  <Input type="password" required value={signPwd2} onChange={(e) => setSignPwd2(e.target.value)} placeholder="Repita a senha" className="pl-9" />
                </Field>
                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Checkbox checked={agree} onCheckedChange={(v) => setAgree(!!v)} />
                  Li e aceito os Termos de Uso
                </label>
                <SovereignButton type="submit" loading={loading} label="Criar conta" />
              </form>
            </TabsContent>
          </Tabs>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">© Gl1tch Store — Área Exclusiva do Cliente</p>
      </div>
    </div>
  );
}

function Field({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs uppercase tracking-wider text-muted-foreground">{label}</Label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">{icon}</span>
        {children}
      </div>
    </div>
  );
}

function Divider() {
  return (
    <div className="flex items-center gap-3 my-2">
      <div className="h-px flex-1 bg-border" />
      <span className="text-xs text-muted-foreground uppercase tracking-wider">ou</span>
      <div className="h-px flex-1 bg-border" />
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="size-4 mr-2" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.99.66-2.26 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.83z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.83C6.71 7.31 9.14 5.38 12 5.38z" />
    </svg>
  );
}
