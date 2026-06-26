import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, X as XIcon, Dices, Upload, Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader, AdminCard, StatusBadge, Modal, Field, inputClass, KpiCard, Badge } from "@/lib/admin-ui";
import { generateSerialKey, parseCredentials, parseSerialLines, exportToCSV, fmtDate, logAction } from "@/lib/admin-utils";

export const Route = createFileRoute("/_authenticated/admin/keys")({
  component: KeysPage,
});

function KeysPage() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusF, setStatusF] = useState("all");
  const [productF, setProductF] = useState("all");
  const [showAdd, setShowAdd] = useState(false);
  const [showGen, setShowGen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  const { data: products = [] } = useQuery({
    queryKey: ["admin-products-min"],
    queryFn: async () => {
      const { data } = await supabase.from("products").select("id, name, image_url, delivery_type").order("name");
      return data ?? [];
    },
  });

  const { data: keys = [] } = useQuery({
    queryKey: ["admin-product-keys"],
    queryFn: async () => {
      const { data, error } = await supabase.from("product_keys").select("*").order("created_at", { ascending: false }).limit(1000);
      if (error) throw error;
      return data;
    },
  });

  const productMap = useMemo(() => Object.fromEntries(products.map((p) => [p.id, p])), [products]);
  const filtered = useMemo(() => keys.filter((k) => {
    if (statusF !== "all" && k.status !== statusF) return false;
    if (productF !== "all" && k.product_id !== productF) return false;
    if (search) {
      const hay = `${k.login ?? ""} ${k.serial_key ?? ""} ${k.link_url ?? ""}`.toLowerCase();
      if (!hay.includes(search.toLowerCase())) return false;
    }
    return true;
  }), [keys, search, statusF, productF]);

  const counts = useMemo(() => ({
    total: keys.length,
    available: keys.filter((k) => k.status === "available").length,
    delivered: keys.filter((k) => k.status === "delivered").length,
    invalid: keys.filter((k) => k.status === "invalid").length,
  }), [keys]);

  const bulkDelete = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.from("product_keys").delete().in("id", ids);
      if (error) throw error;
      await logAction({ adminId: user.id, actionType: "keys_deleted", description: `Excluiu ${ids.length} keys` });
    },
    onSuccess: () => { toast.success("Excluídas"); setSelected([]); qc.invalidateQueries({ queryKey: ["admin-product-keys"] }); },
  });

  const bulkInvalidate = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.from("product_keys").update({ status: "invalid" }).in("id", ids);
      if (error) throw error;
      await logAction({ adminId: user.id, actionType: "keys_invalidated", description: `Marcou ${ids.length} keys como inválidas` });
    },
    onSuccess: () => { toast.success("Marcadas como inválidas"); setSelected([]); qc.invalidateQueries({ queryKey: ["admin-product-keys"] }); },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Estoque de Keys" subtitle="Gerencie credenciais, seriais e links disponíveis pra entrega" actions={
        <>
          <Button variant="outline" onClick={() => setShowGen(true)}><Dices className="size-4" /> Gerar serials</Button>
          <Button onClick={() => setShowAdd(true)}><Plus className="size-4" /> Adicionar keys</Button>
        </>
      } />

      <div className="grid sm:grid-cols-4 gap-3">
        <KpiCard tone="primary" icon={<span>📦</span>} label="Total" value={counts.total} />
        <KpiCard tone="success" icon={<span>✓</span>} label="Disponíveis" value={counts.available} />
        <KpiCard tone="info" icon={<span>→</span>} label="Entregues" value={counts.delivered} />
        <KpiCard tone="destructive" icon={<span>✕</span>} label="Inválidas" value={counts.invalid} />
      </div>

      <AdminCard className="p-4 flex flex-wrap gap-3">
        <input className={`${inputClass} max-w-xs`} placeholder="Buscar conteúdo…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className={`${inputClass} max-w-[200px]`} value={productF} onChange={(e) => setProductF(e.target.value)}>
          <option value="all">Todos produtos</option>
          {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className={`${inputClass} max-w-[160px]`} value={statusF} onChange={(e) => setStatusF(e.target.value)}>
          <option value="all">Todos status</option><option value="available">Disponível</option><option value="delivered">Entregue</option><option value="invalid">Inválida</option>
        </select>
        <Button variant="outline" onClick={() => exportToCSV(filtered.map((k) => ({
          produto: productMap[k.product_id]?.name ?? k.product_id, tipo: k.key_type,
          login: k.login, password: k.password, serial: k.serial_key, link: k.link_url, status: k.status,
        })), "keys")}><Download className="size-4" /> Exportar</Button>
      </AdminCard>

      {selected.length > 0 && (
        <AdminCard className="p-3 flex items-center gap-3 border-primary/40">
          <span className="text-sm">{selected.length} selecionada(s)</span>
          <Button size="sm" variant="outline" onClick={() => bulkInvalidate.mutate(selected)}>Marcar inválidas</Button>
          <Button size="sm" variant="outline" onClick={() => { if (confirm("Excluir selecionadas?")) bulkDelete.mutate(selected); }}><Trash2 className="size-4" /> Excluir</Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected([])}>Limpar</Button>
        </AdminCard>
      )}

      <AdminCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-left">
              <tr>
                <Th><input type="checkbox" checked={selected.length === filtered.length && filtered.length > 0} onChange={(e) => setSelected(e.target.checked ? filtered.map((k) => k.id) : [])} /></Th>
                <Th>Produto</Th><Th hide>Tipo</Th><Th hide>Conteúdo</Th><Th>Status</Th><Th hide>Criada em</Th><Th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((k) => (
                <tr key={k.id} className="border-t border-border hover:bg-surface-2/50">
                  <Td><input type="checkbox" checked={selected.includes(k.id)} onChange={(e) => setSelected(e.target.checked ? [...selected, k.id] : selected.filter((id) => id !== k.id))} /></Td>
                  <Td className="text-xs">{productMap[k.product_id]?.name ?? "—"}</Td>
                  <Td hide><Badge tone="primary">{k.key_type}</Badge></Td>
                  <Td hide className="font-mono text-xs text-muted-foreground truncate max-w-[260px]">
                    {k.serial_key || (k.login ? `${k.login} / ••••••` : k.link_url) || "—"}
                  </Td>
                  <Td><StatusBadge status={k.status} /></Td>
                  <Td hide className="text-xs text-muted-foreground">{fmtDate(k.created_at)}</Td>
                  <Td><Button size="icon" variant="ghost" onClick={() => { if (confirm("Excluir?")) bulkDelete.mutate([k.id]); }}><Trash2 className="size-4 text-destructive" /></Button></Td>
                </tr>
              ))}
              {!filtered.length && <tr><td colSpan={7} className="text-center py-12 text-sm text-muted-foreground">Nenhuma key</td></tr>}
            </tbody>
          </table>
        </div>
      </AdminCard>

      {showAdd && <AddKeysModal products={products} adminId={user.id} onClose={() => setShowAdd(false)} onSaved={() => { setShowAdd(false); qc.invalidateQueries({ queryKey: ["admin-product-keys"] }); }} />}
      {showGen && <GenerateModal products={products} adminId={user.id} onClose={() => setShowGen(false)} onSaved={() => { setShowGen(false); qc.invalidateQueries({ queryKey: ["admin-product-keys"] }); }} />}
    </div>
  );
}

function Th({ children, hide }: { children?: React.ReactNode; hide?: boolean }) { return <th className={`px-4 py-3 text-[10px] uppercase tracking-wider font-semibold text-muted-foreground ${hide ? "hidden md:table-cell" : ""}`}>{children}</th>; }
function Td({ children, className = "", hide }: { children?: React.ReactNode; className?: string; hide?: boolean }) { return <td className={`px-4 py-3 ${hide ? "hidden md:table-cell" : ""} ${className}`}>{children}</td>; }

function AddKeysModal({ products, adminId, onClose, onSaved }: { products: { id: string; name: string; delivery_type: string }[]; adminId: string; onClose: () => void; onSaved: () => void }) {
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const product = products.find((p) => p.id === productId);
  const [keyType, setKeyType] = useState(product?.delivery_type ?? "credentials");
  const [bulk, setBulk] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [saving, setSaving] = useState(false);

  const preview = useMemo(() => {
    if (keyType === "credentials" || keyType === "full_access") return parseCredentials(bulk).slice(0, 5);
    if (keyType === "serial_key") return parseSerialLines(bulk).slice(0, 5).map((s) => ({ serial: s }));
    return [];
  }, [bulk, keyType]);

  async function save() {
    if (!productId) return;
    setSaving(true);
    try {
      let rows: Record<string, unknown>[] = [];
      if (keyType === "credentials" || keyType === "full_access") {
        rows = parseCredentials(bulk).map((c) => ({ product_id: productId, key_type: keyType, login: c.login, password: c.password }));
      } else if (keyType === "serial_key") {
        rows = parseSerialLines(bulk).map((s) => ({ product_id: productId, key_type: "serial_key", serial_key: s }));
      } else if (keyType === "link") {
        rows = [{ product_id: productId, key_type: "link", link_url: linkUrl }];
      }
      if (!rows.length) { toast.error("Nada pra adicionar"); setSaving(false); return; }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await supabase.from("product_keys").insert(rows as any);
      if (error) throw error;
      await logAction({ adminId, actionType: "keys_added", description: `Adicionou ${rows.length} keys`, targetType: "product", targetId: productId, meta: { count: rows.length, type: keyType } });
      toast.success(`${rows.length} keys adicionadas`);
      onSaved();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Adicionar keys ao estoque" onClose={onClose} size="lg">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Produto">
          <select className={inputClass} value={productId} onChange={(e) => { setProductId(e.target.value); const p = products.find((p) => p.id === e.target.value); if (p) setKeyType(p.delivery_type); }}>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        <Field label="Tipo de key">
          <select className={inputClass} value={keyType} onChange={(e) => setKeyType(e.target.value)}>
            <option value="credentials">Credenciais (login:senha)</option>
            <option value="full_access">Full access</option>
            <option value="serial_key">Serial / código</option>
            <option value="link">Link</option>
          </select>
        </Field>
      </div>

      {keyType === "link" ? (
        <Field label="URL do link"><input className={inputClass} value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://…" /></Field>
      ) : (
        <Field label={keyType === "serial_key" ? "Cole os seriais (1 por linha)" : "Cole credenciais (formato login:senha, 1 por linha)"}>
          <textarea className={`${inputClass} font-mono text-xs min-h-[200px]`} value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder={keyType === "serial_key" ? "XXXX-XXXX-XXXX-XXXX\nYYYY-YYYY-YYYY-YYYY" : "user@email.com:senha123\nuser2@email.com:senha456"} />
        </Field>
      )}

      {preview.length > 0 && (
        <div className="text-xs">
          <p className="text-muted-foreground mb-2">Preview ({preview.length} detectada{preview.length === 1 ? "" : "s"}):</p>
          <ul className="space-y-1 font-mono text-muted-foreground">
            {preview.map((p, i) => <li key={i}>• {JSON.stringify(p)}</li>)}
          </ul>
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button onClick={save} disabled={saving || !productId}><Upload className="size-4" /> {saving ? "Salvando…" : "Salvar"}</Button>
      </div>
    </Modal>
  );
}

function GenerateModal({ products, adminId, onClose, onSaved }: { products: { id: string; name: string }[]; adminId: string; onClose: () => void; onSaved: () => void }) {
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [qty, setQty] = useState(10);
  const [format, setFormat] = useState<"standard" | "uuid" | "gl1tch" | "custom">("standard");
  const [prefix, setPrefix] = useState("KEY");
  const previews = useMemo(() => Array.from({ length: 3 }, () => generateSerialKey(format, { prefix })), [format, prefix]);

  async function save() {
    if (!productId || qty < 1) return;
    const rows = Array.from({ length: qty }, () => ({ product_id: productId, key_type: "serial_key", serial_key: generateSerialKey(format, { prefix }) }));
    const { error } = await supabase.from("product_keys").insert(rows);
    if (error) { toast.error(error.message); return; }
    await logAction({ adminId, actionType: "keys_generated", description: `Gerou ${qty} seriais`, targetType: "product", targetId: productId });
    toast.success(`${qty} keys geradas`);
    onSaved();
  }

  return (
    <Modal title="Gerar serial keys" onClose={onClose}>
      <Field label="Produto">
        <select className={inputClass} value={productId} onChange={(e) => setProductId(e.target.value)}>
          {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Quantidade"><input type="number" min="1" max="1000" className={inputClass} value={qty} onChange={(e) => setQty(Number(e.target.value))} /></Field>
        <Field label="Formato">
          <select className={inputClass} value={format} onChange={(e) => setFormat(e.target.value as typeof format)}>
            <option value="standard">XXXX-XXXX-XXXX-XXXX</option>
            <option value="uuid">XXXXXXXX-XXXX-XXXX-XXXX</option>
            <option value="gl1tch">GL1-XXXXXXXXXX</option>
            <option value="custom">Personalizado</option>
          </select>
        </Field>
      </div>
      {format === "custom" && <Field label="Prefixo"><input className={inputClass} value={prefix} onChange={(e) => setPrefix(e.target.value)} /></Field>}
      <div className="text-xs">
        <p className="text-muted-foreground mb-1">Preview:</p>
        <ul className="space-y-1 font-mono">{previews.map((p, i) => <li key={i} className="text-primary">• {p}</li>)}</ul>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onClose}><XIcon className="size-4" /> Cancelar</Button>
        <Button onClick={save}><Dices className="size-4" /> Gerar e adicionar</Button>
      </div>
    </Modal>
  );
}
