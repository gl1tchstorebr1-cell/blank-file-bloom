import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import TextType from "@/components/text-type";

export const Route = createFileRoute("/_authenticated/configuracoes")({
  component: ConfigPage,
});

function ConfigPage() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [notif, setNotif] = useState({ key: true, updates: true, support: true });

  const { data: profile } = useQuery({
    queryKey: ["profile", user.id],
    queryFn: async () => (await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle()).data,
  });

  useEffect(() => { if (profile) setName(profile.full_name || ""); }, [profile]);

  const saveProfile = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("profiles").update({ full_name: name }).eq("id", user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Perfil atualizado!");
      qc.invalidateQueries({ queryKey: ["profile", user.id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const changePwd = useMutation({
    mutationFn: async () => {
      if (newPwd.length < 6) throw new Error("Senha deve ter no mínimo 6 caracteres");
      if (newPwd !== confirmPwd) throw new Error("As senhas não coincidem");
      const { error } = await supabase.auth.updateUser({ password: newPwd });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Senha alterada!"); setNewPwd(""); setConfirmPwd(""); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div>
        <TextType as="h1" className="text-2xl md:text-3xl font-display font-bold" text={["Configurações", "Sua conta", "Preferências"]} typingSpeed={60} pauseDuration={2500} />
        <p className="text-sm text-muted-foreground mt-1">Gerencie sua conta e preferências</p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList className="bg-surface-2">
          <TabsTrigger value="profile">Perfil</TabsTrigger>
          <TabsTrigger value="security">Segurança</TabsTrigger>
          <TabsTrigger value="notif">Notificações</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-4">
          <div className="glass-card rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-4">
              <div className="size-16 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-primary text-xl font-bold">
                {(name || user.email || "?").charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-medium">{name || "Sem nome"}</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Nome completo</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={user.email || ""} disabled />
              <p className="text-xs text-muted-foreground">Para alterar o email, entre em contato com o suporte.</p>
            </div>
            <Button onClick={() => saveProfile.mutate()} disabled={saveProfile.isPending} className="btn-glow">
              {saveProfile.isPending ? <Loader2 className="size-4 animate-spin mr-2" /> : <Save className="size-4 mr-2" />}
              Salvar alterações
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="security" className="mt-4">
          <div className="glass-card rounded-xl p-6 space-y-4">
            <h3 className="font-semibold">Alterar senha</h3>
            <div className="space-y-2">
              <Label>Nova senha</Label>
              <Input type="password" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Confirmar nova senha</Label>
              <Input type="password" value={confirmPwd} onChange={(e) => setConfirmPwd(e.target.value)} />
            </div>
            <Button onClick={() => changePwd.mutate()} disabled={changePwd.isPending} className="btn-glow">
              {changePwd.isPending ? <Loader2 className="size-4 animate-spin mr-2" /> : null}
              Atualizar senha
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="notif" className="mt-4">
          <div className="glass-card rounded-xl p-6 space-y-4">
            <ToggleRow label="Receber email ao resgatar key" checked={notif.key} onChange={(v) => setNotif({ ...notif, key: v })} />
            <ToggleRow label="Receber email de atualizações" checked={notif.updates} onChange={(v) => setNotif({ ...notif, updates: v })} />
            <ToggleRow label="Notificações de suporte" checked={notif.support} onChange={(v) => setNotif({ ...notif, support: v })} />
            <p className="text-xs text-muted-foreground pt-2">Preferências salvas localmente.</p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border last:border-0">
      <span className="text-sm">{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
