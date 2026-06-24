import { supabase } from "@/integrations/supabase/client";

export function generateSerialKey(
  format: "standard" | "uuid" | "gl1tch" | "custom",
  opts?: { prefix?: string; segmentLength?: number; chars?: string },
): string {
  const chars = opts?.chars ?? "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const seg = (len: number) =>
    Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  switch (format) {
    case "standard": return `${seg(4)}-${seg(4)}-${seg(4)}-${seg(4)}`;
    case "uuid":     return `${seg(8)}-${seg(4)}-${seg(4)}-${seg(4)}`;
    case "gl1tch":   return `GL1-${seg(10)}`;
    case "custom":   return `${opts?.prefix ?? "KEY"}-${seg(opts?.segmentLength ?? 8)}`;
  }
}

export function parseCredentials(text: string) {
  return text.split("\n").map((l) => l.trim()).filter((l) => l && l.includes(":")).map((l) => {
    const i = l.indexOf(":");
    return { login: l.slice(0, i).trim(), password: l.slice(i + 1).trim() };
  });
}

export function parseSerialLines(text: string) {
  return text.split("\n").map((l) => l.trim()).filter((l) => l.length >= 4);
}

export function exportToCSV(data: Record<string, unknown>[], filename: string) {
  if (!data.length) return;
  const headers = Object.keys(data[0]);
  const escape = (v: unknown) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.join(","), ...data.map((row) => headers.map((h) => escape(row[h])).join(","))].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}_${new Date().toISOString().split("T")[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function logAction(params: {
  adminId: string;
  actionType: string;
  description: string;
  targetType?: string;
  targetId?: string;
  meta?: Record<string, unknown>;
}) {
  await supabase.from("system_logs").insert({
    admin_id: params.adminId,
    action_type: params.actionType,
    description: params.description,
    target_type: params.targetType ?? null,
    target_id: params.targetId ?? null,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    meta: (params.meta ?? null) as any,
  });
}

export const fmtBRL = (n: number | string | null | undefined) =>
  Number(n ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const fmtDate = (d: string | Date | null | undefined) =>
  d ? new Date(d).toLocaleDateString("pt-BR") : "—";

export const fmtDateTime = (d: string | Date | null | undefined) =>
  d ? new Date(d).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";

export function slugify(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}
