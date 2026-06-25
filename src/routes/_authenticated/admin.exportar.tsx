import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Download, FileSpreadsheet, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, AdminCard, Field, inputClass } from "@/lib/admin-ui";
import { fmtBRL, exportToCSV } from "@/lib/admin-utils";
import { exportOrdersRange, sendWeeklyReportNow, buildWeeklyReport } from "@/lib/admin-ops2.functions";

export const Route = createFileRoute("/_authenticated/admin/exportar")({
  component: ExportarPage,
});

function defaultRange() {
  const to = new Date();
  const from = new Date(to.getFullYear(), to.getMonth(), 1);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

function ExportarPage() {
  const init = defaultRange();
  const [from, setFrom] = useState(init.from);
  const [to, setTo] = useState(init.to);
  const [result, setResult] = useState<Awaited<ReturnType<typeof exportOrdersRange>> | null>(null);
  const [report, setReport] = useState<Awaited<ReturnType<typeof buildWeeklyReport>> | null>(null);
  const [loading, setLoading] = useState(false);

  const exportFn = useServerFn(exportOrdersRange);
  const sendReport = useServerFn(sendWeeklyReportNow);
  const previewReport = useServerFn(buildWeeklyReport);

  async function run() {
    setLoading(true);
    try {
      const r = await exportFn({ data: { from: `${from}T00:00:00Z`, to: `${to}T23:59:59Z` } });
      setResult(r);
      toast.success(`${r.orders.length} pedido(s) carregado(s)`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setLoading(false); }
  }

  function download() {
    if (!result) return;
    exportToCSV(result.orders as unknown as Record<string, unknown>[], `pedidos-${from}-a-${to}.csv`);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Exportação & Relatórios" subtitle="Exporte pedidos por período (para MEI/contador) e dispare o relatório semanal" />

      <AdminCard className="p-5">
        <h3 className="font-semibold mb-4 flex items-center gap-2"><FileSpreadsheet className="size-4 text-primary" /> Exportar pedidos por período</h3>
        <div className="grid sm:grid-cols-3 gap-3 mb-4">
          <Field label="De"><input type="date" className={inputClass} value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="Até"><input type="date" className={inputClass} value={to} onChange={(e) => setTo(e.target.value)} /></Field>
          <div className="flex items-end"><Button onClick={run} disabled={loading} className="w-full">{loading ? "Carregando…" : "Gerar"}</Button></div>
        </div>

        {result && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-3">
              <Stat label="Receita bruta" value={fmtBRL(result.summary.gross)} />
              <Stat label="Descontos" value={fmtBRL(result.summary.discounts)} />
              <Stat label="Vendas concluídas" value={String(result.summary.ordersCount)} />
            </div>
            <div className="border border-border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-surface-2 text-left">
                  <tr><th className="px-3 py-2 text-xs uppercase text-muted-foreground">Produto</th>
                  <th className="px-3 py-2 text-xs uppercase text-muted-foreground">Qtd</th>
                  <th className="px-3 py-2 text-xs uppercase text-muted-foreground">Receita</th></tr>
                </thead>
                <tbody>
                  {result.summary.byProduct.map((p) => (
                    <tr key={p.name} className="border-t border-border">
                      <td className="px-3 py-2">{p.name}</td>
                      <td className="px-3 py-2 font-mono">{p.qty}</td>
                      <td className="px-3 py-2 font-mono text-success">{fmtBRL(p.gross)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Button onClick={download} variant="outline"><Download className="size-4 mr-2" /> Baixar CSV completo</Button>
          </div>
        )}
      </AdminCard>

      <AdminCard className="p-5">
        <h3 className="font-semibold mb-2 flex items-center gap-2"><Send className="size-4 text-primary" /> Relatório semanal</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Visualize ou envie agora o resumo da semana (receita, top produtos, tickets) para o Discord configurado em Reposição.
        </p>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={async () => {
            try { setReport(await previewReport()); } catch (e) { toast.error((e as Error).message); }
          }}>Pré-visualizar</Button>
          <Button onClick={async () => {
            try {
              const r = await sendReport();
              if ("skipped" in r) toast.warning("Configure o webhook do Discord em /admin/reposicao.");
              else toast.success("Relatório enviado!");
            } catch (e) { toast.error((e as Error).message); }
          }}><Send className="size-4 mr-2" /> Enviar agora</Button>
        </div>

        {report && (
          <div className="mt-4 grid sm:grid-cols-3 gap-3">
            <Stat label="Receita 7d" value={fmtBRL(report.revenue)} sub={report.delta == null ? "" : `${report.delta >= 0 ? "▲" : "▼"} ${Math.abs(report.delta).toFixed(1)}% vs semana anterior`} />
            <Stat label="Pedidos" value={String(report.orders)} />
            <Stat label="Tickets" value={`${report.tickets} (${report.openTickets} abertos)`} />
          </div>
        )}
      </AdminCard>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="border border-border rounded-lg p-3 bg-surface-2/50">
      <p className="text-xs uppercase text-muted-foreground">{label}</p>
      <p className="text-lg font-semibold mt-1">{value}</p>
      {sub && <p className="text-[11px] text-muted-foreground mt-1">{sub}</p>}
    </div>
  );
}
